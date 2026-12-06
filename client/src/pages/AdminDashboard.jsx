import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Download, FileText, Printer, Search, X } from 'lucide-react';
import api, { resolveAssetUrl } from '../api/axios';
import { AREAS, SERVICE_CATEGORIES } from '../constants/sahulat';
import { useSocket } from '../context/SocketContext';
import StatusBadge from '../components/StatusBadge';

export default function AdminDashboard() {
  const { socket } = useSocket();
  const [analytics, setAnalytics] = useState(null);
  const [providers, setProviders] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [filters, setFilters] = useState({ status: '', category: '', area: '', search: '' });
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  const loadAdminData = useCallback(async () => {
    try {
      const [aRes, pRes, bRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/providers'),
        api.get('/admin/bookings', { params: filters }),
      ]);
      setAnalytics(aRes.data);
      setProviders(pRes.data.providers || []);
      setBookings(bRes.data.bookings || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => loadAdminData();
    socket.on('booking:new', refresh);
    socket.on('booking:updated', refresh);
    return () => {
      socket.off('booking:new', refresh);
      socket.off('booking:updated', refresh);
    };
  }, [socket, loadAdminData]);

  const handleVerifyProvider = async (profileId, decision) => {
    let rejectionReason = '';
    if (decision === 'Rejected') {
      rejectionReason = window.prompt('Optional rejection reason:') || '';
    }
    try {
      const { data } = await api.patch(`/admin/providers/${profileId}/verify`, {
        decision,
        rejectionReason,
      });
      setFeedback(data.message);
      loadAdminData();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Verification action failed.');
    }
  };

  const handleExportCsv = async () => {
    const response = await api.get('/admin/export/csv', {
      params: {
        status: filters.status,
        category: filters.category,
        area: filters.area,
      },
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'sahulat-bookings-report.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  if (loading && !analytics) {
    return <div className="p-10 text-center text-sm text-slate-500">Loading Admin console...</div>;
  }

  const summary = analytics?.summary || {};

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Sahulat Admin Operations</h1>
          <p className="text-sm text-slate-600">
            Marketplace revenue, booking breakdowns, provider verification, and reports.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Printer className="h-4 w-4" />
            Export PDF
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm text-teal-800">
          {feedback}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Simulated Revenue (Paid)</p>
          <p className="mt-2 text-2xl font-extrabold text-teal-700">
            PKR {Number(summary.totalSimulatedRevenue || 0).toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Gross booked: PKR {Number(summary.grossBookedValue || 0).toLocaleString()}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Total Bookings</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {summary.totalBookings || 0}
          </p>
          <p className="mt-1 text-xs text-slate-400">{summary.paidBookings || 0} paid via wallet</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Pending Providers</p>
          <p className="mt-2 text-2xl font-extrabold text-amber-600">
            {summary.pendingProviders || 0}
          </p>
          <p className="mt-1 text-xs text-slate-400">Awaiting verification</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Registered Users</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{summary.totalUsers || 0}</p>
          <p className="mt-1 text-xs text-slate-400">Customers, Providers & Admins</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Bookings by Status</h2>
          <div className="mt-3 space-y-2">
            {(analytics?.byStatus || []).map((row) => (
              <div key={row.status} className="flex items-center justify-between text-xs">
                <StatusBadge status={row.status} />
                <span className="font-bold text-slate-800">{row.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Bookings & Revenue by Category</h2>
          <div className="mt-3 space-y-2">
            {(analytics?.byCategory || []).map((row) => (
              <div key={row.category} className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">{row.category}</span>
                <span className="text-slate-600">
                  {row.count} · <strong>PKR {Number(row.revenue).toLocaleString()}</strong>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Bookings & Revenue by Area</h2>
          <div className="mt-3 space-y-2">
            {(analytics?.byArea || []).map((row) => (
              <div key={row.area} className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">{row.area}</span>
                <span className="text-slate-600">
                  {row.count} · <strong>PKR {Number(row.revenue).toLocaleString()}</strong>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Provider Verification Queue</h2>
        <div className="mt-4 space-y-3">
          {providers.map((p) => (
            <div
              key={p._id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 md:flex-row md:items-center"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">{p.user?.name}</span>
                  <StatusBadge status={p.verificationStatus} />
                </div>
                <p className="text-xs text-slate-500">
                  CNIC: {p.cnicNumber} · Categories: {p.serviceCategories?.join(', ')} · Areas:{' '}
                  {p.serviceAreas?.join(', ')}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(p.documents || []).map((doc) => (
                    <a
                      key={doc._id || doc.fileUrl}
                      href={resolveAssetUrl(doc.fileUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-teal-700 hover:underline"
                    >
                      <FileText className="h-3 w-3" />
                      {doc.originalName}
                    </a>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 no-print">
                {p.verificationStatus !== 'Verified' && (
                  <button
                    type="button"
                    onClick={() => handleVerifyProvider(p._id, 'Verified')}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Verify
                  </button>
                )}
                {p.verificationStatus !== 'Rejected' && (
                  <button
                    type="button"
                    onClick={() => handleVerifyProvider(p._id, 'Rejected')}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <X className="h-3.5 w-3.5" />
                    Reject
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-bold text-slate-900">Marketplace Bookings Explorer</h2>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-4 no-print">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
              placeholder="Tracking # or address..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-xs"
            />
          </div>
          <select
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          >
            <option value="">All Statuses</option>
            {['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'].map(
              (s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              )
            )}
          </select>
          <select
            value={filters.category}
            onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          >
            <option value="">All Categories</option>
            {SERVICE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={filters.area}
            onChange={(e) => setFilters((f) => ({ ...f, area: e.target.value }))}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          >
            <option value="">All Areas</option>
            {AREAS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500 uppercase">
              <tr>
                <th className="py-2.5 pr-4">Tracking #</th>
                <th className="py-2.5 pr-4">Service</th>
                <th className="py-2.5 pr-4">Area</th>
                <th className="py-2.5 pr-4">Customer</th>
                <th className="py-2.5 pr-4">Provider</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 pr-4">Payment</th>
                <th className="py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b._id} className="hover:bg-slate-50">
                  <td className="py-3 pr-4 font-mono font-bold text-teal-800">
                    <Link to={`/bookings/${b._id}`} className="hover:underline">
                      {b.trackingNumber}
                    </Link>
                  </td>
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-slate-900">{b.service?.title}</p>
                    <p className="text-[11px] text-slate-400">{b.category}</p>
                  </td>
                  <td className="py-3 pr-4 text-slate-600">{b.area}</td>
                  <td className="py-3 pr-4 text-slate-700">{b.customer?.name}</td>
                  <td className="py-3 pr-4 text-slate-700">{b.provider?.name}</td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={b.paymentStatus} />
                  </td>
                  <td className="py-3 text-right font-bold text-slate-900">
                    PKR {Number(b.amount).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
