import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  CreditCard,
  Gift,
  IndianRupee,
  Package,
  QrCode,
  RefreshCw,
  Settings,
  Shield,
  Tag,
  UserCheck,
  Users,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { getAdminAnalytics } from '../../apis/analyticsApi';
import DataTable from '../../components/DataTable';
import { useAuth } from '../../context/AuthContext';
import theme from '../../theme/theme';
import { formatISTDate } from '../../utils/formatDate';

const formatCurrency = (val) => `₹${Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const getDaysLeft = (row) => {
  if (typeof row?.daysLeft === 'number') return row.daysLeft;
  if (!row?.endDate) return null;
  const diff = Math.ceil((new Date(row.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  return diff;
};

const QUICK_ACTIONS = [
  {
    title: 'Verify Payments',
    description: 'Approve UPI proofs & walk-in checkouts',
    to: '/admin/payments',
    icon: CreditCard,
  },
  {
    title: 'Packages',
    description: 'Create and manage membership tiers',
    to: '/admin/packages',
    icon: Package,
  },
  {
    title: 'Coupons',
    description: 'Configure promo codes & discounts',
    to: '/admin/coupons',
    icon: Tag,
  },
  {
    title: 'Door QR',
    description: 'Display static & rotating entry QR',
    to: '/admin/door-qr',
    icon: QrCode,
  },
  {
    title: 'Users & Staff',
    description: 'Manage members, trainers & staff',
    to: '/admin/users',
    icon: Users,
  },
  {
    title: 'Settings',
    description: 'Gym location, UPI ID & referral rules',
    to: '/admin/settings',
    icon: Settings,
  },
];

export default function AdminDashboard() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAdminAnalytics();
      setAnalytics(res?.analytics || res?.data || res || {});
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const summary = analytics?.summary || analytics || {};
  const totalRevenue = summary.totalRevenue ?? analytics?.revenue?.total ?? 0;
  const pendingVerifications = summary.pendingVerifications ?? summary.pendingPayments ?? 0;
  const activeSubscriptions = summary.activeSubscriptions ?? 0;
  const todaysCheckIns = summary.todaysCheckIns ?? summary.todayCheckIns ?? 0;
  const referralsCredited = summary.referralsCredited ?? 0;
  const trainersAndStaff =
    summary.trainersAndStaff ??
    (summary.trainersCount !== undefined || summary.staffCount !== undefined
      ? (summary.trainersCount || 0) + (summary.staffCount || 0)
      : 0);

  const expiringSoon = analytics?.expiringSoon || analytics?.expiringSubscriptions || [];
  const topCoupons = analytics?.topCoupons || [];

  const statCards = [
    {
      label: 'Total Revenue',
      value: formatCurrency(totalRevenue),
      to: '/admin/payments',
      icon: IndianRupee,
      iconBg: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Pending Verifications',
      value: pendingVerifications,
      to: '/admin/payments',
      icon: Clock,
      iconBg: pendingVerifications > 0 ? 'bg-amber-50 text-amber-600' : 'bg-slate-100 text-slate-600',
      highlight: pendingVerifications > 0 ? 'text-amber-600' : 'text-slate-900',
    },
    {
      label: 'Active Subscriptions',
      value: activeSubscriptions,
      to: '/admin/users',
      icon: CheckCircle2,
      iconBg: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: "Today's Check-Ins",
      value: todaysCheckIns,
      to: '/admin/attendance',
      icon: UserCheck,
      iconBg: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Referrals Credited',
      value: referralsCredited,
      to: '/admin/users',
      icon: Gift,
      iconBg: 'bg-purple-50 text-purple-600',
    },
    {
      label: 'Trainers & Staff',
      value: trainersAndStaff,
      to: '/admin/users',
      icon: Users,
      iconBg: 'bg-slate-100 text-slate-700',
    },
  ];

  const expiringColumns = [
    {
      header: 'Member',
      accessor: 'userId.name',
      exportValue: (row) => row.userId?.name || row.memberName || row.name || '—',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">
            {row.userId?.name || row.memberName || row.name || '—'}
          </p>
          <p className="text-xs text-slate-500">
            {row.userId?.email || row.email || row.userId?.phone || row.phone || ''}
          </p>
        </div>
      ),
    },
    {
      header: 'Package',
      accessor: 'packageId.name',
      exportValue: (row) => row.packageId?.name || row.packageName || '—',
      render: (row) => (
        <span className="font-medium text-slate-700">
          {row.packageId?.name || row.packageName || '—'}
        </span>
      ),
    },
    {
      header: 'End Date',
      accessor: 'endDate',
      exportValue: (row) => formatISTDate(row.endDate),
      render: (row) => formatISTDate(row.endDate),
    },
    {
      header: 'Days Left',
      accessor: 'daysLeft',
      exportValue: (row) => {
        const d = getDaysLeft(row);
        return d === null ? '—' : `${d} day${d === 1 ? '' : 's'}`;
      },
      render: (row) => {
        const days = getDaysLeft(row);
        if (days === null) return '—';
        const badgeClass = days <= 2 ? theme.colors.status.danger : theme.colors.status.warning;
        return (
          <span className={`${theme.components.badge} ${badgeClass}`}>
            {days <= 0 ? 'Expires today' : `${days}d left`}
          </span>
        );
      },
    },
  ];

  const couponColumns = [
    {
      header: 'Coupon Code',
      accessor: 'code',
      exportValue: (row) => row.code || row.couponCode || '—',
      render: (row) => (
        <span className="font-mono font-semibold text-indigo-600">
          {row.code || row.couponCode || '—'}
        </span>
      ),
    },
    {
      header: 'Discount',
      accessor: 'discountValue',
      exportValue: (row) => {
        if (row.discountType === 'percentage') return `${row.discountValue}%`;
        if (row.discountValue !== undefined) return formatCurrency(row.discountValue);
        return '—';
      },
      render: (row) => {
        if (row.discountType === 'percentage') return `${row.discountValue}% off`;
        if (row.discountValue !== undefined) return `${formatCurrency(row.discountValue)} off`;
        return '—';
      },
    },
    {
      header: 'Uses',
      accessor: 'usageCount',
      exportValue: (row) => row.usageCount ?? row.usedCount ?? row.count ?? 0,
      render: (row) => (
        <span className="font-semibold text-slate-900">
          {row.usageCount ?? row.usedCount ?? row.count ?? 0}
        </span>
      ),
    },
    {
      header: 'Total Discount Given',
      accessor: 'totalDiscount',
      exportValue: (row) => (row.totalDiscount !== undefined ? formatCurrency(row.totalDiscount) : '—'),
      render: (row) =>
        row.totalDiscount !== undefined ? formatCurrency(row.totalDiscount) : '—',
    },
  ];

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className={`${theme.components.card} p-6`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
              <p className="text-sm text-slate-500">Welcome back, {user?.name}. Here is your gym overview.</p>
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

      {/* Summary Stat Cards */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className={`${theme.components.card} h-28 animate-pulse p-5`}>
              <div className="h-3 w-28 rounded bg-slate-200" />
              <div className="mt-4 h-7 w-20 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {statCards.map((stat) => {
            const Icon = stat.icon;
            return (
              <Link
                key={stat.label}
                to={stat.to}
                className={`${theme.components.card} block p-5 transition hover:border-indigo-300`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    {stat.label}
                  </p>
                  <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${stat.iconBg}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <p className={`mt-2 text-2xl font-bold ${stat.highlight || 'text-slate-900'}`}>
                  {stat.value}
                </p>
              </Link>
            );
          })}
        </div>
      )}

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

      {/* Expiring Soon (Next 7 Days) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Expiring Soon (Next 7 Days)</h2>
          <span className={`${theme.components.badge} ${theme.colors.status.warning}`}>
            {expiringSoon.length} member{expiringSoon.length === 1 ? '' : 's'}
          </span>
        </div>
        <DataTable
          data={expiringSoon}
          columns={expiringColumns}
          pageSize={5}
          searchPlaceholder="Search expiring memberships..."
          exportFileName="expiring-subscriptions"
          emptyMessage="No memberships expiring in the next 7 days."
        />
      </section>

      {/* Top Coupons */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Top Coupons</h2>
          <Link to="/admin/coupons" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
            Manage Coupons &rarr;
          </Link>
        </div>
        <DataTable
          data={topCoupons}
          columns={couponColumns}
          pageSize={5}
          searchPlaceholder="Search coupons..."
          exportFileName="top-coupons"
          emptyMessage="No coupon usage recorded yet."
        />
      </section>
    </main>
  );
}
