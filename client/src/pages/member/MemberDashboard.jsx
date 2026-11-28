import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Dumbbell,
  Gift,
  Package,
  QrCode,
  RefreshCw,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { getMemberAnalytics } from '../../apis/analyticsApi';
import { useAuth } from '../../context/AuthContext';
import theme from '../../theme/theme';

const formatCurrency = (val) =>
  `₹${Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatDate = (val) => {
  if (!val) return '—';
  const d = new Date(val);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const QUICK_ACTIONS = [
  {
    title: 'Packages',
    description: 'Browse & renew gym memberships',
    to: '/member/packages',
    icon: Package,
  },
  {
    title: 'Check-In',
    description: 'Scan door QR to mark attendance',
    to: '/checkin',
    icon: QrCode,
  },
  {
    title: 'Classes',
    description: 'Book group workouts & sessions',
    to: '/member/classes',
    icon: Calendar,
  },
  {
    title: 'My Plans',
    description: 'View workout & diet plans',
    to: '/member/plans',
    icon: ClipboardList,
  },
  {
    title: 'Wallet',
    description: 'Balance & transaction history',
    to: '/member/wallet',
    icon: Wallet,
  },
  {
    title: 'Referrals',
    description: 'Invite friends & earn credits',
    to: '/referrals',
    icon: Gift,
  },
];

export default function MemberDashboard() {
  const { user, wallet } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getMemberAnalytics();
      setAnalytics(res?.analytics || res?.data || res || {});
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load member analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const subscription = analytics?.activeSubscription || analytics?.subscription || null;
  const packageName =
    subscription?.packageName || subscription?.packageId?.name || subscription?.name || null;
  const endDate = subscription?.endDate || null;

  const computedDaysLeft = (() => {
    if (typeof subscription?.daysLeft === 'number') return subscription.daysLeft;
    if (!endDate) return null;
    return Math.ceil((new Date(endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  })();

  const isExpired =
    !subscription ||
    subscription?.status === 'expired' ||
    (computedDaysLeft !== null && computedDaysLeft <= 0);
  const isExpiringSoon = !isExpired && computedDaysLeft !== null && computedDaysLeft <= 7;

  const walletBalance = analytics?.walletBalance ?? wallet?.balance ?? 0;
  const referralCount = analytics?.referralCount ?? analytics?.referralsCount ?? 0;
  const monthlyCheckIns =
    analytics?.monthlyCheckIns ?? analytics?.thisMonthCheckIns ?? analytics?.checkInsThisMonth ?? 0;

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className={`${theme.components.card} p-6`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Dumbbell className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Member Dashboard</h1>
              <p className="text-sm text-slate-500">Welcome back, {user?.name}.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadAnalytics}
            disabled={loading}
            className={theme.components.buttonSecondary}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className={`rounded-xl px-4 py-3 text-sm ${theme.colors.status.danger}`}>
          {error}
        </div>
      )}

      {/* Renewal Alert Banner */}
      {!loading && (isExpired || isExpiringSoon) && (
        <div
          className={`flex flex-col gap-3 rounded-xl px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${
            isExpired ? theme.colors.status.danger : theme.colors.status.warning
          }`}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">
                {subscription
                  ? isExpired
                    ? 'Your membership has expired'
                    : `Your membership expires in ${computedDaysLeft} day${computedDaysLeft === 1 ? '' : 's'}`
                  : 'No active membership'}
              </p>
              <p className="text-sm opacity-90">
                {subscription
                  ? `${packageName || 'Current plan'} ended on ${formatDate(endDate)}. Renew now to keep uninterrupted gym access.`
                  : 'Choose a gym package to unlock check-ins and class bookings.'}
              </p>
            </div>
          </div>
          <Link to="/member/packages" className={`${theme.components.buttonPrimary} shrink-0`}>
            {subscription ? 'Renew Membership' : 'Browse Packages'}
          </Link>
        </div>
      )}

      {/* Active Subscription Status Card */}
      <div className={`${theme.components.card} p-6`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Active Subscription
            </p>
            {loading ? (
              <div className="mt-2 h-6 w-48 animate-pulse rounded bg-slate-200" />
            ) : subscription && !isExpired ? (
              <>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold text-slate-900">
                    {packageName || 'Active Plan'}
                  </h2>
                  <span
                    className={`${theme.components.badge} ${
                      isExpiringSoon ? theme.colors.status.warning : theme.colors.status.success
                    }`}
                  >
                    <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                    {computedDaysLeft !== null ? `${computedDaysLeft} days left` : 'Active'}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  Valid until <span className="font-medium text-slate-700">{formatDate(endDate)}</span>
                </p>
              </>
            ) : (
              <div className="mt-1">
                <h2 className="text-xl font-bold text-slate-900">
                  {subscription ? `${packageName || 'Plan'} (Expired)` : 'No Active Plan'}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {endDate ? `Ended on ${formatDate(endDate)}` : 'Purchase a package to get started.'}
                </p>
              </div>
            )}
          </div>
          <Link to="/member/packages" className={theme.components.buttonSecondary}>
            View Packages
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Key Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          to="/member/wallet"
          className={`${theme.components.card} block p-5 transition hover:border-indigo-300`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Wallet Balance
            </p>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{formatCurrency(walletBalance)}</p>
          <p className="mt-1 text-xs text-slate-500">View transactions &rarr;</p>
        </Link>

        <Link
          to="/referrals"
          className={`${theme.components.card} block p-5 transition hover:border-indigo-300`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Referral Count
            </p>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Gift className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{referralCount}</p>
          <p className="mt-1 text-xs text-slate-500">
            Code: <span className="font-semibold text-indigo-600">{user?.referralCode || '---'}</span>
          </p>
        </Link>

        <Link
          to="/checkin"
          className={`${theme.components.card} block p-5 transition hover:border-indigo-300`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              This Month&apos;s Check-Ins
            </p>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
              <UserCheck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{monthlyCheckIns}</p>
          <p className="mt-1 text-xs text-slate-500">Scan door QR &rarr;</p>
        </Link>
      </div>

      {/* Quick Actions */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
          Quick Actions
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.to}
                to={action.to}
                className={`${theme.components.card} group flex items-center justify-between p-4 transition hover:border-indigo-300`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-600 group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">{action.title}</p>
                    <p className="text-xs text-slate-500">{action.description}</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600" />
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
