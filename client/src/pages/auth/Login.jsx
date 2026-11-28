import { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { googleLogin, login as loginApi } from '../../apis/authApi';
import { getRoleHomePath, useAuth } from '../../context/AuthContext';
import theme from '../../theme/theme';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return (
      <Navigate
        to={user.isProfileComplete === false ? '/complete-profile' : getRoleHomePath(user.role)}
        replace
      />
    );
  }

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await loginApi(form);
      login(data);
      const target =
        data.user.isProfileComplete === false ? '/complete-profile' : getRoleHomePath(data.user.role);
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setError('');
    try {
      const data = await googleLogin(credentialResponse.credential);
      login(data);
      const target =
        data.user.isProfileComplete === false ? '/complete-profile' : getRoleHomePath(data.user.role);
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Google Sign-In failed.');
    }
  };

  return (
    <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md items-center px-4 py-10">
      <div className={`${theme.components.card} w-full p-6 sm:p-8`}>
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-slate-900">Sign in to GymPro</h1>
          <p className="mt-1 text-sm text-slate-500">Welcome back! Enter your details below.</p>
        </div>

        {error && (
          <div className={`mb-4 rounded-lg px-3.5 py-2.5 text-sm ${theme.colors.status.danger}`}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              className={theme.components.input}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              value={form.password}
              onChange={handleChange}
              placeholder="Enter your password"
              className={theme.components.input}
            />
          </div>

          <button type="submit" disabled={submitting} className={`${theme.components.buttonPrimary} w-full`}>
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="text-xs font-medium uppercase text-slate-400">or</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <div className="flex justify-center">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => setError('Google Sign-In was cancelled or failed.')}
            width="320"
          />
        </div>

        <p className="mt-6 text-center text-sm text-slate-600">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-medium text-indigo-600 hover:text-indigo-700">
            Create one
          </Link>
        </p>
      </div>
    </main>
  );
}
