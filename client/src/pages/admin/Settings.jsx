import { useEffect, useState } from 'react';
import { MapPin, Save, Settings as SettingsIcon } from 'lucide-react';
import { getSettings, updateSettings } from '../../apis/settingApi';
import theme from '../../theme/theme';

const INITIAL_SETTINGS = {
  referralRewardAmount: 100,
  adminUpiId: '',
  adminUpiName: 'Gym Management',
  gymLat: 0,
  gymLng: 0,
  geoRadiusMeters: 100,
  qrMode: 'static',
  gymName: 'GymPro Fitness',
  gymTagline: 'Train Smarter. Feel Stronger. Every Day.',
  gymAbout: '',
  gymAddress: '',
  gymTimings: '',
  gymPhone: '',
  gymEmail: '',
  gymFacilities: '',
  gymGallery: '',
};

export default function Settings() {
  const [form, setForm] = useState(INITIAL_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    getSettings()
      .then((data) => {
        if (data?.settings) {
          setForm({ ...INITIAL_SETTINGS, ...data.settings });
        }
      })
      .catch((err) => {
        setFeedback({
          type: 'error',
          message: err.response?.data?.message || 'Failed to load settings.',
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setFeedback({
        type: 'error',
        message: 'Geolocation is not supported by your browser.',
      });
      return;
    }

    setLocating(true);
    setFeedback({ type: '', message: '' });

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm((prev) => ({
          ...prev,
          gymLat: Number(position.coords.latitude.toFixed(6)),
          gymLng: Number(position.coords.longitude.toFixed(6)),
        }));
        setLocating(false);
        setFeedback({
          type: 'success',
          message: 'Current location coordinates captured.',
        });
      },
      (err) => {
        setLocating(false);
        setFeedback({
          type: 'error',
          message: err.message || 'Unable to retrieve your current location.',
        });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', message: '' });

    try {
      const payload = {
        referralRewardAmount: Number(form.referralRewardAmount),
        adminUpiId: String(form.adminUpiId).trim(),
        adminUpiName: String(form.adminUpiName).trim(),
        gymLat: Number(form.gymLat),
        gymLng: Number(form.gymLng),
        geoRadiusMeters: Number(form.geoRadiusMeters),
        qrMode: form.qrMode,
        gymName: String(form.gymName || '').trim(),
        gymTagline: String(form.gymTagline || '').trim(),
        gymAbout: String(form.gymAbout || '').trim(),
        gymAddress: String(form.gymAddress || '').trim(),
        gymTimings: String(form.gymTimings || '').trim(),
        gymPhone: String(form.gymPhone || '').trim(),
        gymEmail: String(form.gymEmail || '').trim(),
        gymFacilities: String(form.gymFacilities || '').trim(),
        gymGallery: String(form.gymGallery || '').trim(),
      };

      const res = await updateSettings(payload);
      if (res?.settings) {
        setForm({ ...INITIAL_SETTINGS, ...res.settings });
      }
      setFeedback({
        type: 'success',
        message: res.message || 'Settings saved successfully.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to save settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <SettingsIcon className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">System Settings</h1>
          <p className="text-sm text-slate-500">
            Configure referral rewards, UPI payments, geofencing, and door QR mode.
          </p>
        </div>
      </div>

      {feedback.message ? (
        <div
          className={`rounded-lg px-4 py-3 text-sm ${
            feedback.type === 'error' ? theme.colors.status.danger : theme.colors.status.success
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      {loading ? (
        <div className={`${theme.components.card} p-8 text-center text-sm text-slate-500`}>
          Loading settings...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className={`${theme.components.card} space-y-6 p-6`}>
          <section className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Referrals & Payments</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Referral Reward (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={form.referralRewardAmount}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, referralRewardAmount: e.target.value }))
                  }
                  className={theme.components.input}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Admin UPI ID</label>
                <input
                  type="text"
                  value={form.adminUpiId}
                  onChange={(e) => setForm((prev) => ({ ...prev, adminUpiId: e.target.value }))}
                  placeholder="gym@upi"
                  className={theme.components.input}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  UPI Payee Name
                </label>
                <input
                  type="text"
                  value={form.adminUpiName}
                  onChange={(e) => setForm((prev) => ({ ...prev, adminUpiName: e.target.value }))}
                  placeholder="Gym Management"
                  className={theme.components.input}
                />
              </div>
            </div>
          </section>

          <hr className="border-slate-200" />

          <section className="space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Gym Geofence & Attendance
              </h2>
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={locating}
                className={theme.components.buttonSecondary}
              >
                <MapPin className="h-4 w-4 text-indigo-600" />
                {locating ? 'Getting Location...' : 'Use My Current Location'}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Gym Latitude
                </label>
                <input
                  type="number"
                  step="any"
                  value={form.gymLat}
                  onChange={(e) => setForm((prev) => ({ ...prev, gymLat: e.target.value }))}
                  className={theme.components.input}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Gym Longitude
                </label>
                <input
                  type="number"
                  step="any"
                  value={form.gymLng}
                  onChange={(e) => setForm((prev) => ({ ...prev, gymLng: e.target.value }))}
                  className={theme.components.input}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Geofence Radius (meters)
                </label>
                <input
                  type="number"
                  min={1}
                  step="1"
                  value={form.geoRadiusMeters}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, geoRadiusMeters: e.target.value }))
                  }
                  className={theme.components.input}
                  required
                />
              </div>
            </div>
          </section>

          <hr className="border-slate-200" />

          <section className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900">Door QR Mode</h2>
            <div className="max-w-xs">
              <select
                value={form.qrMode}
                onChange={(e) => setForm((prev) => ({ ...prev, qrMode: e.target.value }))}
                className={theme.components.input}
              >
                <option value="static">Static QR</option>
                <option value="rotating">Rotating QR</option>
              </select>
            </div>
          </section>

          <hr className="border-slate-200" />

          <section className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Public Gym Page Details</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Gym Name</label>
                <input
                  type="text"
                  value={form.gymName}
                  onChange={(e) => setForm((prev) => ({ ...prev, gymName: e.target.value }))}
                  className={theme.components.input}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Tagline</label>
                <input
                  type="text"
                  value={form.gymTagline}
                  onChange={(e) => setForm((prev) => ({ ...prev, gymTagline: e.target.value }))}
                  className={theme.components.input}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Contact Phone</label>
                <input
                  type="text"
                  value={form.gymPhone}
                  onChange={(e) => setForm((prev) => ({ ...prev, gymPhone: e.target.value }))}
                  className={theme.components.input}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Contact Email</label>
                <input
                  type="email"
                  value={form.gymEmail}
                  onChange={(e) => setForm((prev) => ({ ...prev, gymEmail: e.target.value }))}
                  className={theme.components.input}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Address</label>
                <input
                  type="text"
                  value={form.gymAddress}
                  onChange={(e) => setForm((prev) => ({ ...prev, gymAddress: e.target.value }))}
                  className={theme.components.input}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Timings</label>
                <input
                  type="text"
                  value={form.gymTimings}
                  onChange={(e) => setForm((prev) => ({ ...prev, gymTimings: e.target.value }))}
                  className={theme.components.input}
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">About Gym</label>
              <textarea
                rows={3}
                value={form.gymAbout}
                onChange={(e) => setForm((prev) => ({ ...prev, gymAbout: e.target.value }))}
                className={theme.components.input}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Facilities (comma-separated)
              </label>
              <input
                type="text"
                value={form.gymFacilities}
                onChange={(e) => setForm((prev) => ({ ...prev, gymFacilities: e.target.value }))}
                placeholder="Strength Zone, Cardio, Sauna, Personal Training"
                className={theme.components.input}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Gallery Image URLs (comma-separated)
              </label>
              <input
                type="text"
                value={form.gymGallery}
                onChange={(e) => setForm((prev) => ({ ...prev, gymGallery: e.target.value }))}
                placeholder="https://..., https://..."
                className={theme.components.input}
              />
            </div>
          </section>

          <div className="flex justify-end pt-2">
            <button type="submit" disabled={saving} className={theme.components.buttonPrimary}>
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
