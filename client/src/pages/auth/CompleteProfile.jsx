import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { completeProfile } from '../../apis/authApi';
import { getRoleHomePath, useAuth } from '../../context/AuthContext';
import theme from '../../theme/theme';

export default function CompleteProfile() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [phone, setPhone] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = { phone };
      if (referralCode.trim()) {
        payload.referralCode = referralCode.trim();
      }
      const data = await completeProfile(payload);
      login(data);
      navigate(getRoleHomePath(data.user.role), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not complete profile.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md items-center px-4 py-10">
      <div className={`${theme.components.card} w-full p-6 sm:p-8`}>
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Complete Your Profile</h1>
          <p className="mt-1 text-sm text-slate-500">
            Hi {user?.name}, add your phone number to finish setting up your account.
          </p>
        </div>

        {error && (
          <div className={`mb-4 rounded-lg px-3.5 py-2.5 text-sm ${theme.colors.status.danger}`}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="phone">
              Phone Number
            </label>
            <input
              id="phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210"
              className={theme.components.input}
            />
          </div>

          {!user?.referredBy && (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="referralCode">
                Referral Code <span className="text-slate-400">(Optional)</span>
              </label>
              <input
                id="referralCode"
                type="text"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value)}
                placeholder="e.g. GYMABC123"
                className={`${theme.components.input} uppercase`}
              />
            </div>
          )}

          <button type="submit" disabled={submitting} className={`${theme.components.buttonPrimary} w-full`}>
            {submitting ? 'Saving...' : 'Save & Continue'}
          </button>
        </form>
      </div>
    </main>
  );
}
