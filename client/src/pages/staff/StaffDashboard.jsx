import {
  ArrowRight,
  Calendar,
  ClipboardList,
  CreditCard,
  QrCode,
  ScanLine,
  UserCheck,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import theme from '../../theme/theme';

const STAFF_ACTIONS = [
  {
    title: 'Members Directory',
    description: 'View member profiles and active status',
    to: '/staff/members',
    icon: Users,
  },
  {
    title: 'Payments & Walk-Ins',
    description: 'Verify UPI proofs & process walk-in payments',
    to: '/admin/payments',
    icon: CreditCard,
  },
  {
    title: 'Door QR Display',
    description: 'Show gym check-in QR codes at front desk',
    to: '/admin/door-qr',
    icon: QrCode,
  },
  {
    title: 'Attendance Logs',
    description: 'Review check-ins & mark manual attendance',
    to: '/attendance',
    icon: UserCheck,
  },
  {
    title: 'Manage Classes',
    description: 'Schedule classes & track bookings',
    to: '/manage-classes',
    icon: Calendar,
  },
  {
    title: 'Staff Check-In',
    description: 'Scan door QR for your own shift check-in',
    to: '/checkin',
    icon: ScanLine,
  },
];

export default function StaffDashboard() {
  const { user } = useAuth();

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className={`${theme.components.card} p-6`}>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <ClipboardList className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Staff Dashboard</h1>
            <p className="text-sm text-slate-500">
              Welcome back, {user?.name}. Manage front-desk operations below.
            </p>
          </div>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
          Quick Actions
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STAFF_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.to}
                to={action.to}
                className={`${theme.components.card} group flex items-center justify-between p-5 transition hover:border-indigo-300`}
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
