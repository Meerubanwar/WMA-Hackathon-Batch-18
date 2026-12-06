import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowUpRight, CheckCircle, ShieldAlert } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import StatusBadge from '../components/StatusBadge';
import VerifiedBadge from '../components/VerifiedBadge';

const NEXT_STEPS = {
  Requested: ['Accepted', 'Cancelled'],
  Accepted: ['On the way', 'Cancelled'],
  'On the way': ['In Progress'],
  'In Progress': ['Completed'],
};

export default function ProviderDashboard() {
  const { user, providerProfile, refreshProfile } = useAuth();
  const { socket } = useSocket();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadJobs = useCallback(async () => {
    try {
      const { data } = await api.get('/bookings');
      setBookings(data.bookings || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  useEffect(() => {
    if (!socket) return undefined;
    const onNew = ({ booking }) => {
      setBookings((prev) => [booking, ...prev.filter((b) => b._id !== booking._id)]);
    };
    const onUpdated = ({ booking }) => {
      setBookings((prev) => prev.map((b) => (b._id === booking._id ? booking : b)));
    };
    const onVerify = () => {
      refreshProfile();
    };
    socket.on('booking:new', onNew);
    socket.on('booking:updated', onUpdated);
    socket.on('provider:verification', onVerify);
    return () => {
      socket.off('booking:new', onNew);
      socket.off('booking:updated', onUpdated);
      socket.off('provider:verification', onVerify);
    };
  }, [socket, refreshProfile]);

  const handleTransition = async (bookingId, nextStatus) => {
    setError('');
    try {
      const { data } = await api.patch(`/bookings/${bookingId}/status`, { status: nextStatus });
      setBookings((prev) => prev.map((b) => (b._id === bookingId ? data.booking : b)));
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed.');
    }
  };

  const isVerified = providerProfile?.verificationStatus === 'Verified';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">Provider Workspace</h1>
            <VerifiedBadge
              verified={isVerified}
              ratingAvg={providerProfile?.ratingAvg}
              ratingCount={providerProfile?.ratingCount}
            />
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {user?.name} · Simulated Earnings Balance: PKR{' '}
            {Number(user?.walletBalance || 0).toLocaleString()}
          </p>
        </div>

        <Link
          to="/provider/onboarding"
          className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-100"
        >
          Manage Documents, Services & Slots
        </Link>
      </div>

      {!providerProfile && (
        <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <div className="flex items-center gap-3 text-amber-900">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <div>
              <p className="font-bold">Verification Required</p>
              <p className="text-xs">
                Upload your CNIC and trade certificate so an Admin can verify your account.
              </p>
            </div>
          </div>
          <Link
            to="/provider/onboarding"
            className="shrink-0 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
          >
            Apply Now
          </Link>
        </div>
      )}

      {providerProfile && !isVerified && (
        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-900">
          <ShieldAlert className="h-5 w-5 shrink-0" />
          <div>
            <p className="font-bold">
              Verification Status: {providerProfile.verificationStatus}
            </p>
            <p className="text-xs">
              {providerProfile.verificationStatus === 'Rejected'
                ? `Reason: ${providerProfile.rejectionReason || 'Documents unclear.'} Please re-upload.`
                : 'Your application is waiting for Admin approval. You can receive jobs once verified.'}
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Assigned Jobs (Live Socket.IO)</h2>
        {loading ? (
          <p className="mt-4 text-sm text-slate-500">Loading jobs...</p>
        ) : bookings.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            No jobs assigned yet. New customer requests appear here in real time.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {bookings.map((b) => {
              const actions = isVerified ? NEXT_STEPS[b.status] || [] : [];
              return (
                <div
                  key={b._id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 lg:flex-row lg:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-teal-800">
                        {b.trackingNumber}
                      </span>
                      <StatusBadge status={b.status} />
                      <StatusBadge status={b.paymentStatus} />
                    </div>
                    <h3 className="mt-1 font-bold text-slate-900">
                      {b.service?.title || b.category}
                    </h3>
                    <p className="text-xs text-slate-600">
                      Customer: {b.customer?.name} ({b.customer?.phone}) · {b.area}
                    </p>
                    <p className="text-xs text-slate-500">
                      Address: {b.address} · Scheduled: {new Date(b.scheduledAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mr-2 text-sm font-bold text-slate-900">
                      PKR {Number(b.amount).toLocaleString()}
                    </span>
                    {actions.map((step) => (
                      <button
                        key={step}
                        type="button"
                        onClick={() => handleTransition(b._id, step)}
                        className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          step === 'Cancelled'
                            ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                            : 'bg-teal-700 text-white hover:bg-teal-800'
                        }`}
                      >
                        <CheckCircle className="h-3.5 w-3.5" />
                        {step}
                      </button>
                    ))}
                    <Link
                      to={`/bookings/${b._id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Timeline
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
