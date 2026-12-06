import { useEffect, useState } from 'react';
import { CalendarClock, FileText, Plus, Upload } from 'lucide-react';
import api, { resolveAssetUrl } from '../api/axios';
import { AREAS, DAYS_OF_WEEK, SERVICE_CATEGORIES } from '../constants/sahulat';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function ProviderOnboardingPage() {
  const { setProviderProfile, refreshProfile } = useAuth();
  const [profile, setProfile] = useState(null);
  const [cnicNumber, setCnicNumber] = useState('');
  const [selectedCategories, setSelectedCategories] = useState(['Appliance & AC']);
  const [selectedAreas, setSelectedAreas] = useState(['Gulshan-e-Iqbal']);
  const [experienceYears, setExperienceYears] = useState(2);
  const [bio, setBio] = useState('');
  const [files, setFiles] = useState([]);
  const [slots, setSlots] = useState([]);

  const [newService, setNewService] = useState({
    title: '',
    category: 'Appliance & AC',
    description: '',
    basePrice: 2500,
    durationMinutes: 60,
    area: 'Gulshan-e-Iqbal',
  });

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get('/providers/me')
      .then(({ data }) => {
        if (data.profile) {
          setProfile(data.profile);
          setCnicNumber(data.profile.cnicNumber || '');
          setSelectedCategories(data.profile.serviceCategories || []);
          setSelectedAreas(data.profile.serviceAreas || []);
          setExperienceYears(data.profile.experienceYears || 1);
          setBio(data.profile.bio || '');
          setSlots(data.profile.availabilitySlots || []);
          if (data.profile.serviceCategories?.length) {
            setNewService((s) => ({ ...s, category: data.profile.serviceCategories[0] }));
          }
        }
      })
      .catch(() => {});
  }, []);

  const toggleItem = (list, setList, value) => {
    setList(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const handleOnboardingSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('cnicNumber', cnicNumber);
      formData.append('serviceCategories', JSON.stringify(selectedCategories));
      formData.append('serviceAreas', JSON.stringify(selectedAreas));
      formData.append('experienceYears', String(experienceYears));
      formData.append('bio', bio);
      for (const file of files) {
        formData.append('documents', file);
      }

      const { data } = await api.post('/providers/apply', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setProfile(data.profile);
      setProviderProfile(data.profile);
      setSlots(data.profile.availabilitySlots || []);
      setFiles([]);
      setMessage(data.message);
      refreshProfile();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveSlots = async () => {
    setError('');
    setMessage('');
    try {
      const { data } = await api.put('/providers/availability', { availabilitySlots: slots });
      setSlots(data.availabilitySlots);
      setMessage('Availability calendar updated.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update availability.');
    }
  };

  const handleCreateService = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api.post('/services', newService);
      setMessage(`Service "${newService.title}" published to catalog!`);
      setNewService((s) => ({ ...s, title: '', description: '' }));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to publish service.');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Provider Verification & Setup</h1>
          <p className="text-sm text-slate-600">
            Upload CNIC/license documents (Multer), manage availability slots, and list services.
          </p>
        </div>
        {profile && <StatusBadge status={profile.verificationStatus} />}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}

      <form
        onSubmit={handleOnboardingSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
      >
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <Upload className="h-5 w-5 text-teal-700" />
          Verification Profile & Documents
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              CNIC Number
            </label>
            <input
              required
              value={cnicNumber}
              onChange={(e) => setCnicNumber(e.target.value)}
              placeholder="42101-1234567-1"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Experience (Years)
            </label>
            <input
              type="number"
              min={0}
              max={50}
              value={experienceYears}
              onChange={(e) => setExperienceYears(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600">
            Service Categories
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            {SERVICE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => toggleItem(selectedCategories, setSelectedCategories, cat)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  selectedCategories.includes(cat)
                    ? 'border-teal-600 bg-teal-50 text-teal-800'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600">
            Service Areas
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            {AREAS.map((area) => (
              <button
                key={area}
                type="button"
                onClick={() => toggleItem(selectedAreas, setSelectedAreas, area)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  selectedAreas.includes(area)
                    ? 'border-teal-600 bg-teal-50 text-teal-800'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                {area}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600">Bio</label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Describe your tools, certification, and specialties..."
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600">
            Upload CNIC / Certificate (JPEG, PNG, PDF — Max 5 files)
          </label>
          <input
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.webp,.pdf"
            onChange={(e) => setFiles(Array.from(e.target.files || []))}
            className="mt-1.5 block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-teal-50 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-teal-800 hover:file:bg-teal-100"
          />
        </div>

        {profile?.documents?.length > 0 && (
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">Submitted Documents</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {profile.documents.map((doc) => (
                <a
                  key={doc._id || doc.fileUrl}
                  href={resolveAssetUrl(doc.fileUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-teal-700 hover:underline"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {doc.originalName} ({doc.storageProvider})
                </a>
              ))}
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {submitting ? 'Uploading...' : 'Submit for Admin Verification'}
        </button>
      </form>

      {profile && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <CalendarClock className="h-5 w-5 text-teal-700" />
              Weekly Availability Calendar (Slot Conflict Prevention)
            </h2>
            <button
              type="button"
              onClick={() =>
                setSlots((prev) => [...prev, { dayOfWeek: 1, startTime: '09:00', endTime: '18:00' }])
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Day Slot
            </button>
          </div>

          <div className="mt-4 space-y-2">
            {slots.map((slot, idx) => (
              <div key={idx} className="flex flex-wrap items-center gap-2">
                <select
                  value={slot.dayOfWeek}
                  onChange={(e) =>
                    setSlots((prev) =>
                      prev.map((s, i) =>
                        i === idx ? { ...s, dayOfWeek: Number(e.target.value) } : s
                      )
                    )
                  }
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                >
                  {DAYS_OF_WEEK.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
                <input
                  type="time"
                  value={slot.startTime}
                  onChange={(e) =>
                    setSlots((prev) =>
                      prev.map((s, i) => (i === idx ? { ...s, startTime: e.target.value } : s))
                    )
                  }
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
                <span className="text-xs text-slate-400">to</span>
                <input
                  type="time"
                  value={slot.endTime}
                  onChange={(e) =>
                    setSlots((prev) =>
                      prev.map((s, i) => (i === idx ? { ...s, endTime: e.target.value } : s))
                    )
                  }
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setSlots((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-xs text-rose-600 hover:underline"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSaveSlots}
            className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Save Availability Calendar
          </button>
        </div>
      )}

      {profile?.verificationStatus === 'Verified' && (
        <form
          onSubmit={handleCreateService}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
        >
          <h2 className="text-lg font-bold text-slate-900">Publish New Service Listing</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              required
              value={newService.title}
              onChange={(e) => setNewService((s) => ({ ...s, title: e.target.value }))}
              placeholder="Service Title (e.g. Inverter AC PCB Repair)"
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={newService.category}
              onChange={(e) => setNewService((s) => ({ ...s, category: e.target.value }))}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              {profile.serviceCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={100}
              required
              value={newService.basePrice}
              onChange={(e) => setNewService((s) => ({ ...s, basePrice: Number(e.target.value) }))}
              placeholder="Price in PKR"
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={newService.area}
              onChange={(e) => setNewService((s) => ({ ...s, area: e.target.value }))}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              {AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
          <textarea
            required
            rows={2}
            value={newService.description}
            onChange={(e) => setNewService((s) => ({ ...s, description: e.target.value }))}
            placeholder="What is included in this service?"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Publish Service
          </button>
        </form>
      )}
    </div>
  );
}
