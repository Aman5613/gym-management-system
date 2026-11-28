import {
  Activity,
  ArrowRight,
  Calendar,
  ClipboardList,
  ScanLine,
  UserCheck,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import theme from '../../theme/theme';

const TRAINER_ACTIONS = [
  {
    title: 'My Members',
    description: 'View assigned members and their progress',
    to: '/trainer/members',
    icon: Users,
  },
  {
    title: 'Workout & Diet Plans',
    description: 'Create and assign plans to members',
    to: '/trainer/plans',
    icon: ClipboardList,
  },
  {
    title: 'Attendance Logs',
    description: 'Check member attendance & mark manually',
    to: '/attendance',
    icon: UserCheck,
  },
  {
    title: 'Manage Classes',
    description: 'View & manage training sessions',
    to: '/manage-classes',
    icon: Calendar,
  },
  {
    title: 'Trainer Check-In',
    description: 'Scan door QR to log your attendance',
    to: '/checkin',
    icon: ScanLine,
  },
];

export default function TrainerDashboard() {
  const { user } = useAuth();

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className={`${theme.components.card} p-6`}>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Trainer Dashboard</h1>
            <p className="text-sm text-slate-500">
              Welcome back, {user?.name}. Manage your members, plans, and classes.
            </p>
          </div>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
          Quick Actions
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TRAINER_ACTIONS.map((action) => {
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
