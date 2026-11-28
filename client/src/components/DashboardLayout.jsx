import { useState } from 'react';
import {
  Calendar,
  ClipboardCheck,
  CreditCard,
  Dumbbell,
  Gift,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  QrCode,
  ScanLine,
  Settings,
  Tag,
  User,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { getRoleHomePath, useAuth } from '../context/AuthContext';

const ROLE_LINKS = {
  admin: [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/packages', label: 'Packages', icon: Package },
    { to: '/admin/coupons', label: 'Coupons', icon: Tag },
    { to: '/admin/payments', label: 'Payments', icon: CreditCard },
    { to: '/admin/walkin', label: 'Walk-In Desk', icon: UserPlus },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/door-qr', label: 'Door QR', icon: QrCode },
    { to: '/admin/attendance', label: 'Attendance', icon: ClipboardCheck },
    { to: '/admin/classes', label: 'Classes', icon: Calendar },
    { to: '/admin/plans', label: 'Plans', icon: Dumbbell },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
    { to: '/admin/profile', label: 'Profile', icon: User },
  ],
  member: [
    { to: '/member', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/member/packages', label: 'Packages', icon: Package },
    { to: '/member/wallet', label: 'Wallet', icon: Wallet },
    { to: '/checkin', label: 'Check-In', icon: ScanLine },
    { to: '/member/classes', label: 'Classes', icon: Calendar },
    { to: '/member/plans', label: 'My Plans', icon: Dumbbell },
    { to: '/referrals', label: 'Referrals', icon: Gift },
    { to: '/profile', label: 'Profile', icon: User },
  ],
  staff: [
    { to: '/staff', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/staff/members', label: 'Members', icon: Users },
    { to: '/admin/walkin', label: 'Walk-In Desk', icon: UserPlus },
    { to: '/admin/payments', label: 'Payments', icon: CreditCard },
    { to: '/admin/door-qr', label: 'Door QR', icon: QrCode },
    { to: '/attendance', label: 'Attendance', icon: ClipboardCheck },
    { to: '/manage-classes', label: 'Classes', icon: Calendar },
    { to: '/checkin', label: 'Scan QR', icon: ScanLine },
    { to: '/referrals', label: 'Referrals', icon: Gift },
    { to: '/profile', label: 'Profile', icon: User },
  ],
  trainer: [
    { to: '/trainer', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/trainer/members', label: 'My Members', icon: Users },
    { to: '/trainer/plans', label: 'Plans', icon: Dumbbell },
    { to: '/attendance', label: 'Attendance', icon: ClipboardCheck },
    { to: '/manage-classes', label: 'Classes', icon: Calendar },
    { to: '/checkin', label: 'Scan QR', icon: ScanLine },
    { to: '/referrals', label: 'Referrals', icon: Gift },
    { to: '/profile', label: 'Profile', icon: User },
  ],
};

const ROLE_TITLES = {
  admin: { title: 'GymPro Admin', subtitle: 'Management Console' },
  member: { title: 'GymPro Member', subtitle: 'Fitness Portal' },
  staff: { title: 'GymPro Staff', subtitle: 'Front Desk Console' },
  trainer: { title: 'GymPro Trainer', subtitle: 'Coaching Portal' },
};

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const role = user?.role || 'member';
  const links = ROLE_LINKS[role] || ROLE_LINKS.member;
  const headerInfo = ROLE_TITLES[role] || ROLE_TITLES.member;
  const homePath = getRoleHomePath(role);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const navContent = (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center justify-between border-b border-stone-200 px-5 py-4">
        <Link to={homePath} className="flex items-center gap-2.5">
          <img src="/logo.png" alt="Gym Logo" className="h-9 w-9 rounded-lg object-contain" />
          <div>
            <p className="text-sm font-bold text-slate-800">{headerInfo.title}</p>
            <p className="text-[11px] text-slate-500">{headerInfo.subtitle}</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-slate-500 hover:bg-stone-100 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-teal-50 text-teal-700'
                    : 'text-slate-600 hover:bg-stone-100 hover:text-slate-800'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      <div className="shrink-0 border-t border-stone-200 bg-white p-4">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
        >
          <LogOut className="h-3.5 w-3.5" />
          Logout ({user?.name?.split(' ')[0] || 'User'})
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Desktop Sidebar (Fixed) */}
      <aside className="hidden border-r border-stone-200 bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 bg-white shadow-xl">{navContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-stone-200 bg-white px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-stone-200 px-3 py-1.5 text-sm font-medium text-slate-700"
          >
            <Menu className="h-4 w-4" />
            Menu
          </button>
          {role !== 'admin' && (
            <Link
              to="/checkin"
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-700 hover:bg-teal-100"
            >
              <ScanLine className="h-3.5 w-3.5" />
              Check-In
            </Link>
          )}
        </header>
        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}
