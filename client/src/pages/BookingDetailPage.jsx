import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle, CreditCard, Receipt, Star } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import StatusBadge from '../components/StatusBadge';
import StatusTimeline from '../components/StatusTimeline';
import VerifiedBadge from '../components/VerifiedBadge';

const PROVIDER_NEXT_STEPS = {
  Requested: ['Accepted', 'Cancelled'],
  Accepted: ['On the way', 'Cancelled'],
  'On the way': ['In Progress'],
  'In Progress': ['Completed'],
};

export default function BookingDetailPage() {
  const { id } = useParams();
  const { user, updateWalletBalance } = useAuth();
  const { socket } = useSocket();
  const [booking, setBooking] = useState(null);
  const [providerProfile, setProviderProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [paying, setPaying] = useState(false);

  // Stable idempotency key per booking checkout visit to safely absorb double-clicks / retries
  const idempotencyKey = useMemo(
    () => `pay-${id}-${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`,
    [id]
  );

  // Review state (Stretch Goal)
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const loadBooking = useCallback(async () => {
    try {
      const { data } = await api.get(`/bookings/${id}`);
      setBooking(data.booking);
      setProviderProfile(data.providerProfile);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Unable to load booking.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  useEffect(() => {
    if (!socket) return undefined;
    const handleUpdated = ({ booking: updated }) => {
      if (updated._id === id) {
        setBooking(updated);
      }
    };
    socket.on('booking:updated', handleUpdated);
    return () => socket.off('booking:updated', handleUpdated);
  }, [socket, id]);

  const handleStatusChange = async (nextStatus) => {
    setActionError('');
    setActionSuccess('');
    try {
      const { data } = await api.patch(`/bookings/${id}/status`, {
        status: nextStatus,
        note: statusNote,
      });
      setBooking(data.booking);
      setStatusNote('');
      setActionSuccess(`Status updated to ${nextStatus}.`);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to update status.');
    }
  };

  const handlePayWallet = async () => {
    setActionError('');
    setActionSuccess('');
    setPaying(true);
    try {
      const { data } = await api.post(
        `/wallet/pay/${id}`,
        {},
        { headers: { 'Idempotency-Key': idempotencyKey } }
      );
      setBooking(data.booking);
      updateWalletBalance(data.walletBalance);
      setActionSuccess(
        data.idempotentReplay
          ? `Idempotent replay: already paid (Receipt ${data.transaction.receiptNumber}).`
          : `Paid PKR ${Number(data.transaction.amount).toLocaleString()} (Receipt ${data.transaction.receiptNumber}).`
      );
    } catch (err) {
      setActionError(err.response?.data?.message || 'Payment failed.');
    } finally {
      setPaying(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setActionError('');
    setActionSuccess('');
    try {
      await api.post('/reviews', { bookingId: id, rating, comment });
      setActionSuccess('Thank you! Your review has been published.');
      loadBooking();
    } catch (err) {
      setActionError(err.response?.data?.message || 'Could not submit review.');
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-sm text-slate-500">Loading booking details...</div>;
  }

  if (!booking) {
    return (
      <div className="mx-auto max-w-2xl p-8 text-center">
        <p className="text-rose-600">{actionError || 'Booking not found.'}</p>
      </div>
    );
  }

  const nextProviderActions =
    user?.role === 'Provider' ? PROVIDER_NEXT_STEPS[booking.status] || [] : [];
  const customerCanCancel =
    user?.role === 'Customer' && ['Requested', 'Accepted'].includes(booking.status);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono text-sm font-bold text-teal-800">{booking.trackingNumber}</span>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            {booking.service?.title || booking.category}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={booking.status} />
          <StatusBadge status={booking.paymentStatus} />
        </div>
      </div>

      {actionError && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {actionError}
        </div>
      )}
      {actionSuccess && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {actionSuccess}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Service & Parties</h2>
            <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs uppercase text-slate-400">Customer</p>
                <p className="font-semibold text-slate-900">{booking.customer?.name}</p>
                <p className="text-xs text-slate-500">{booking.customer?.phone}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-400">Provider</p>
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-slate-900">{booking.provider?.name}</p>
                  <VerifiedBadge
                    verified={providerProfile?.verificationStatus === 'Verified'}
                    ratingAvg={providerProfile?.ratingAvg}
                    ratingCount={providerProfile?.ratingCount}
                  />
                </div>
                <p className="text-xs text-slate-500">{booking.provider?.phone}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-400">Location</p>
                <p className="font-medium text-slate-800">{booking.area}</p>
                <p className="text-xs text-slate-600">{booking.address}</p>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-400">Scheduled & Amount</p>
                <p className="font-medium text-slate-800">
                  {new Date(booking.scheduledAt).toLocaleString()}
                </p>
                <p className="text-sm font-bold text-teal-800">
                  PKR {Number(booking.amount).toLocaleString()}
                </p>
              </div>
            </div>
            {booking.notes && (
              <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                <span className="font-semibold">Customer Notes:</span> {booking.notes}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Immutable Booking Status History
              </h2>
              <span className="text-xs text-slate-400">Append-only audit trail</span>
            </div>
            <div className="mt-5">
              <StatusTimeline history={booking.statusHistory || []} />
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Actions</h2>

            {user?.role === 'Customer' && (
              <div className="mt-4 space-y-3">
                {booking.paymentStatus === 'Unpaid' && booking.status !== 'Cancelled' && (
                  <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4">
                    <p className="text-xs font-semibold text-teal-900">
                      Pay with Sahulat Wallet
                    </p>
                    <p className="mt-1 text-[11px] text-teal-700">
                      Protected by Idempotency-Key: <code className="break-all">{idempotencyKey}</code>
                    </p>
                    <button
                      type="button"
                      disabled={paying}
                      onClick={handlePayWallet}
                      className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
                    >
                      <CreditCard className="h-4 w-4" />
                      {paying ? 'Processing...' : `Pay PKR ${Number(booking.amount).toLocaleString()}`}
                    </button>
                  </div>
                )}

                {booking.paymentStatus === 'Paid' && (
                  <Link
                    to={`/bookings/${booking._id}/receipt`}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-teal-300 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-900 hover:bg-teal-100"
                  >
                    <Receipt className="h-4 w-4" />
                    View Official Receipt & QR
                  </Link>
                )}

                {customerCanCancel && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange('Cancelled')}
                    className="w-full rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    Cancel Booking
                  </button>
                )}
              </div>
            )}

            {user?.role === 'Provider' && (
              <div className="mt-4 space-y-3">
                {nextProviderActions.length > 0 ? (
                  <>
                    <input
                      type="text"
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="Optional status update note..."
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                    {nextProviderActions.map((nextStatus) => (
                      <button
                        key={nextStatus}
                        type="button"
                        onClick={() => handleStatusChange(nextStatus)}
                        className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${
                          nextStatus === 'Cancelled'
                            ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                            : 'bg-teal-700 text-white hover:bg-teal-800'
                        }`}
                      >
                        <CheckCircle className="h-4 w-4" />
                        Mark as {nextStatus}
                      </button>
                    ))}
                  </>
                ) : (
                  <p className="text-xs text-slate-500">
                    Booking is in terminal status ({booking.status}).
                  </p>
                )}
                {booking.paymentStatus === 'Paid' && (
                  <Link
                    to={`/bookings/${booking._id}/receipt`}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Receipt className="h-4 w-4" />
                    View Receipt
                  </Link>
                )}
              </div>
            )}

            {user?.role === 'Admin' && booking.paymentStatus === 'Paid' && (
              <Link
                to={`/bookings/${booking._id}/receipt`}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Receipt className="h-4 w-4" />
                View Receipt
              </Link>
            )}
          </div>

          {user?.role === 'Customer' && booking.status === 'Completed' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
                <Star className="h-4 w-4 text-amber-500" />
                Service Review
              </h3>
              {booking.review ? (
                <div className="mt-3 rounded-xl bg-amber-50/70 p-3 text-sm">
                  <p className="font-bold text-amber-800">Rated ★ {booking.review.rating} / 5</p>
                  <p className="mt-1 text-xs text-slate-700">{booking.review.comment}</p>
                </div>
              ) : (
                <form onSubmit={handleReviewSubmit} className="mt-3 space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Rating</label>
                    <select
                      value={rating}
                      onChange={(e) => setRating(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    >
                      {[5, 4, 3, 2, 1].map((r) => (
                        <option key={r} value={r}>
                          {r} Star{r > 1 ? 's' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">Comment</label>
                    <textarea
                      rows={2}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="How was the service?"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-amber-500 py-2 text-xs font-bold text-white hover:bg-amber-600"
                  >
                    Submit Review
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
