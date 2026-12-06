import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, MapPin, Search } from 'lucide-react';
import api from '../api/axios';
import { AREAS, SERVICE_CATEGORIES } from '../constants/sahulat';
import { useAuth } from '../context/AuthContext';
import VerifiedBadge from '../components/VerifiedBadge';

export default function ServicesCatalogPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('');
  const [area, setArea] = useState('');
  const [search, setSearch] = useState('');

  const [selectedService, setSelectedService] = useState(null);
  const [bookingForm, setBookingForm] = useState({
    area: user?.area || 'Gulshan-e-Iqbal',
    address: '',
    scheduledAt: '',
    notes: '',
  });
  const [bookingError, setBookingError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/services', { params: { category, area, search } })
      .then(({ data }) => {
        if (active) setServices(data.services || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, area, search]);

  const openBookModal = (svc) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    tomorrow.setHours(11, 0, 0, 0);
    const localIso = new Date(tomorrow.getTime() - tomorrow.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);

    setBookingError('');
    setBookingForm({
      area: svc.area || user.area || 'Gulshan-e-Iqbal',
      address: '',
      scheduledAt: localIso,
      notes: '',
    });
    setSelectedService(svc);
  };

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    setBookingError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/bookings', {
        serviceId: selectedService._id,
        area: bookingForm.area,
        address: bookingForm.address,
        scheduledAt: new Date(bookingForm.scheduledAt).toISOString(),
        notes: bookingForm.notes,
      });
      setSelectedService(null);
      navigate(`/bookings/${data.booking._id}`);
    } catch (err) {
      setBookingError(err.response?.data?.message || 'Could not create booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Verified Everyday Services</h1>
          <p className="mt-1 text-sm text-slate-600">
            Every provider listed here is Admin-verified with real-time booking tracking.
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search AC, nurse, plumbing..."
            className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-teal-600 focus:outline-none"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
        >
          <option value="">All Categories</option>
          {SERVICE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={area}
          onChange={(e) => setArea(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
        >
          <option value="">All Areas</option>
          {AREAS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="mt-10 text-center text-sm text-slate-500">Loading services...</div>
      ) : services.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No verified services match your current filters.
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((svc) => (
            <div
              key={svc._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-teal-300 transition"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                    {svc.category}
                  </span>
                  <VerifiedBadge
                    verified={svc.providerProfile?.isVerified}
                    ratingAvg={svc.providerProfile?.ratingAvg}
                    ratingCount={svc.providerProfile?.ratingCount}
                  />
                </div>

                <h2 className="mt-3 text-lg font-bold text-slate-900">{svc.title}</h2>
                <p className="mt-1.5 text-sm text-slate-600">{svc.description}</p>

                <div className="mt-4 space-y-1.5 text-xs text-slate-500">
                  <p className="font-medium text-slate-700">
                    Provider: {svc.provider?.name} ({svc.providerProfile?.experienceYears || 1} yrs exp)
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-teal-600" />
                    {svc.area}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-teal-600" />
                    Approx. {svc.durationMinutes} mins
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                <div>
                  <span className="text-xs text-slate-500">Fixed Rate</span>
                  <p className="text-lg font-extrabold text-slate-900">
                    PKR {Number(svc.basePrice).toLocaleString()}
                  </p>
                </div>
                {(!user || user.role === 'Customer') && (
                  <button
                    type="button"
                    onClick={() => openBookModal(svc)}
                    className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                  >
                    Book Now
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedService && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Book: {selectedService.title}</h3>
                <p className="text-xs text-slate-500">
                  Provider: {selectedService.provider?.name} · PKR{' '}
                  {Number(selectedService.basePrice).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedService(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            {bookingError && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {bookingError}
              </div>
            )}

            <form onSubmit={handleBookSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600">Area</label>
                <select
                  value={bookingForm.area}
                  onChange={(e) => setBookingForm((f) => ({ ...f, area: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  {AREAS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600">
                  Street Address
                </label>
                <input
                  required
                  value={bookingForm.address}
                  onChange={(e) => setBookingForm((f) => ({ ...f, address: e.target.value }))}
                  placeholder="House 14-A, Street 5, Block 13-D"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold uppercase text-slate-600">
                  <Calendar className="h-3.5 w-3.5" />
                  Preferred Date & Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={bookingForm.scheduledAt}
                  onChange={(e) => setBookingForm((f) => ({ ...f, scheduledAt: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Slot availability and provider calendar conflicts are checked automatically.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={bookingForm.notes}
                  onChange={(e) => setBookingForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Gate instructions or appliance model..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedService(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
                >
                  {submitting ? 'Confirming...' : 'Confirm Booking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
