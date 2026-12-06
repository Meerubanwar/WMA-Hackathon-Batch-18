import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/axios';
import StatusBadge from '../components/StatusBadge';
import StatusTimeline from '../components/StatusTimeline';

export default function PublicTrackingPage() {
  const { trackingNumber } = useParams();
  const [tracking, setTracking] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/bookings/track/${trackingNumber}`)
      .then(({ data }) => setTracking(data.tracking))
      .catch((err) => setError(err.response?.data?.message || 'Tracking number not found.'))
      .finally(() => setLoading(false));
  }, [trackingNumber]);

  if (loading) {
    return <div className="p-10 text-center text-sm text-slate-500">Checking live tracking...</div>;
  }

  if (error || !tracking) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <p className="text-sm font-semibold text-rose-600">{error}</p>
          <Link to="/" className="mt-4 inline-block text-sm font-semibold text-teal-700 underline">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
              Public Limited Tracking View
            </p>
            <h1 className="mt-1 font-mono text-2xl font-extrabold text-slate-900">
              {tracking.trackingNumber}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={tracking.status} />
            <StatusBadge status={tracking.paymentStatus} />
          </div>
        </div>

        <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs text-slate-400">Service</p>
            <p className="font-semibold text-slate-900">{tracking.serviceTitle}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Provider</p>
            <p className="font-semibold text-slate-900">{tracking.providerName}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Area</p>
            <p className="font-medium text-slate-800">{tracking.area}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Scheduled</p>
            <p className="font-medium text-slate-800">
              {new Date(tracking.scheduledAt).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-slate-100 pt-5">
          <h2 className="mb-4 text-sm font-bold text-slate-900">Status Progress</h2>
          <StatusTimeline
            history={(tracking.timeline || []).map((t) => ({
              ...t,
              changedByRole: t.role,
            }))}
          />
        </div>
      </div>
    </div>
  );
}
