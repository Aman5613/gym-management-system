import { useEffect, useState } from 'react';
import { updatePassword, updateProfile } from '../../apis/authApi';
import { useAuth } from '../../context/AuthContext';
import theme from '../../theme/theme';

export default function Profile() {
  const { user, refreshUser } = useAuth();

  const [profileForm, setProfileForm] = useState({ name: '', phone: '' });
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });
  const [passwordMsg, setPasswordMsg] = useState({ type: '', text: '' });
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileForm({ name: user.name || '', phone: user.phone || '' });
    }
  }, [user]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileMsg({ type: '', text: '' });
    setSavingProfile(true);
    try {
      await updateProfile(profileForm);
      await refreshUser();
      setProfileMsg({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setProfileMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordMsg({ type: '', text: '' });
    setSavingPassword(true);
    try {
      const payload = user?.hasPassword
        ? {
            currentPassword: passwordForm.currentPassword,
            newPassword: passwordForm.newPassword,
          }
        : { newPassword: passwordForm.newPassword };

      const data = await updatePassword(payload);
      await refreshUser();
      setPasswordForm({ currentPassword: '', newPassword: '' });
      setPasswordMsg({ type: 'success', text: data.message || 'Password updated.' });
    } catch (err) {
      setPasswordMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update password.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>
        <p className="mt-1 text-sm text-slate-500">Manage your personal details and account security.</p>
      </div>

      <section className={`${theme.components.card} p-6`}>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Personal Information</h2>

        {profileMsg.text && (
          <div
            className={`mb-4 rounded-lg px-3.5 py-2.5 text-sm ${
              profileMsg.type === 'success' ? theme.colors.status.success : theme.colors.status.danger
            }`}
          >
            {profileMsg.text}
          </div>
        )}

        <form onSubmit={handleProfileSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="profile-name">
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                className={theme.components.input}
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="profile-phone">
                Phone Number
              </label>
              <input
                id="profile-phone"
                type="tel"
                value={profileForm.phone}
                onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                className={theme.components.input}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className={`${theme.components.input} cursor-not-allowed bg-slate-50 text-slate-500`}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Role</label>
              <input
                type="text"
                disabled
                value={user?.role || ''}
                className={`${theme.components.input} cursor-not-allowed bg-slate-50 capitalize text-slate-500`}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={savingProfile} className={theme.components.buttonPrimary}>
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </section>

      <section className={`${theme.components.card} p-6`}>
        <h2 className="mb-1 text-lg font-semibold text-slate-900">
          {user?.hasPassword ? 'Change Password' : 'Set Password'}
        </h2>
        <p className="mb-4 text-sm text-slate-500">
          {user?.hasPassword
            ? 'Update your current account password.'
            : 'Your account uses Google Sign-In. Set a password to also log in with email.'}
        </p>

        {passwordMsg.text && (
          <div
            className={`mb-4 rounded-lg px-3.5 py-2.5 text-sm ${
              passwordMsg.type === 'success' ? theme.colors.status.success : theme.colors.status.danger
            }`}
          >
            {passwordMsg.text}
          </div>
        )}

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          {user?.hasPassword && (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="current-password">
                Current Password
              </label>
              <input
                id="current-password"
                type="password"
                required
                value={passwordForm.currentPassword}
                onChange={(e) => setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))}
                className={theme.components.input}
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="new-password">
              New Password
            </label>
            <input
              id="new-password"
              type="password"
              required
              minLength={6}
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))}
              placeholder="Minimum 6 characters"
              className={theme.components.input}
            />
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={savingPassword} className={theme.components.buttonPrimary}>
              {savingPassword
                ? 'Updating...'
                : user?.hasPassword
                  ? 'Change Password'
                  : 'Set Password'}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
