import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, PlusCircle, Receipt, Wallet } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import StatusBadge from '../components/StatusBadge';

export default function CustomerDashboard() {
  const { user, updateWalletBalance } = useAuth();
  const { socket } = useSocket();
  const [bookings, setBookings] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [topupLoading, setTopupLoading] = useState(false);
  const [message, setMessage] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [bRes, wRes] = await Promise.all([api.get('/bookings'), api.get('/wallet')]);
      setBookings(bRes.data.bookings || []);
      setTransactions(wRes.data.transactions || []);
      updateWalletBalance(wRes.data.walletBalance);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [updateWalletBalance]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!socket) return undefined;
    const handleUpdated = ({ booking }) => {
      setBookings((prev) => prev.map((b) => (b._id === booking._id ? booking : b)));
    };
    socket.on('booking:updated', handleUpdated);
    return () => socket.off('booking:updated', handleUpdated);
  }, [socket]);

  const handleTopup = async (amount) => {
    setTopupLoading(true);
    setMessage('');
    try {
      const { data } = await api.post('/wallet/topup', { amount });
      updateWalletBalance(data.walletBalance);
      setTransactions((prev) => [data.transaction, ...prev]);
      setMessage(data.message);
    } catch (err) {
      setMessage(err.response?.data?.message || 'Top-up failed.');
    } finally {
      setTopupLoading(false);
    }
  };

  const filteredBookings = statusFilter
    ? bookings.filter((b) => b.status === statusFilter)
    : bookings;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome, {user?.name}</h1>
          <p className="text-sm text-slate-600">
            Track live bookings, manage your Sahulat Wallet, and view payment receipts.
          </p>
        </div>
        <Link
          to="/services"
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
        >
          <PlusCircle className="h-4 w-4" />
          Book a Service
        </Link>
      </div>

      {message && (
        <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm text-teal-800">
          {message}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Sahulat Wallet (Simulated)
            </span>
            <Wallet className="h-5 w-5 text-teal-700" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            PKR {Number(user?.walletBalance || 0).toLocaleString()}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {[2000, 5000].map((amt) => (
              <button
                key={amt}
                type="button"
                disabled={topupLoading}
                onClick={() => handleTopup(amt)}
                className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
              >
                + PKR {amt.toLocaleString()} Top-up
              </button>
            ))}
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4">
            <h3 className="text-xs font-semibold uppercase text-slate-500">Recent Wallet Ledger</h3>
            <div className="mt-2 space-y-2 max-h-56 overflow-y-auto">
              {transactions.length === 0 ? (
                <p className="text-xs text-slate-400">No wallet transactions yet.</p>
              ) : (
                transactions.slice(0, 6).map((tx) => (
                  <div
                    key={tx._id}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-800">{tx.description || tx.type}</p>
                      <p className="text-[11px] text-slate-400">
                        {tx.receiptNumber || new Date(tx.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span
                      className={`font-bold ${
                        tx.type === 'Debit' ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {tx.type === 'Debit' ? '-' : '+'}PKR {Number(tx.amount).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">My Bookings</h2>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium"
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
          </div>

          {loading ? (
            <p className="mt-6 text-sm text-slate-500">Loading bookings...</p>
          ) : filteredBookings.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">No bookings found.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {filteredBookings.map((b) => (
                <div
                  key={b._id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 hover:border-teal-300 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-teal-800">
                        {b.trackingNumber}
                      </span>
                      <StatusBadge status={b.status} />
                      <StatusBadge status={b.paymentStatus} />
                    </div>
                    <h3 className="mt-1 font-semibold text-slate-900">
                      {b.service?.title || b.category}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Provider: {b.provider?.name} · {b.area} ·{' '}
                      {new Date(b.scheduledAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mr-2 text-sm font-bold text-slate-900">
                      PKR {Number(b.amount).toLocaleString()}
                    </span>
                    {b.paymentStatus === 'Paid' && (
                      <Link
                        to={`/bookings/${b._id}/receipt`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Receipt className="h-3.5 w-3.5" />
                        Receipt
                      </Link>
                    )}
                    <Link
                      to={`/bookings/${b._id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                    >
                      {b.paymentStatus === 'Unpaid' && b.status !== 'Cancelled'
                        ? 'Track / Pay'
                        : 'Details'}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
