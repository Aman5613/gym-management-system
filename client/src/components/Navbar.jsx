import { LayoutDashboard, LogOut, QrCode, User } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getRoleHomePath, useAuth } from '../context/AuthContext';
import theme from '../theme/theme';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const isPublicPage = location.pathname === '/';

  return (
    <header className="border-b border-stone-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <img src="/logo.png" alt="Gym Logo" className="h-9 w-9 rounded-lg object-contain" />
          <span className="text-lg font-bold tracking-tight text-slate-800">
            Gym<span className={theme.colors.primaryText}>Pro</span>
          </span>
        </Link>

        <nav className="flex flex-wrap items-center gap-3 text-sm font-medium text-slate-600">
          {user ? (
            isPublicPage || user.role === 'admin' ? (
              <>
                {user.isProfileComplete !== false && (
                  <>
                    {user.role !== 'admin' && (
                      <Link to="/checkin" className={theme.components.buttonSecondary}>
                        <QrCode className="h-4 w-4 text-teal-700" />
                        Check-In
                      </Link>
                    )}
                    <Link
                      to={getRoleHomePath(user.role)}
                      className={theme.components.buttonPrimary}
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      Dashboard
                    </Link>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className={theme.components.buttonSecondary}
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </>
            ) : (
              <>
                {user.isProfileComplete !== false && (
                  <>
                    <Link to={getRoleHomePath(user.role)} className="transition hover:text-teal-700">
                      Dashboard
                    </Link>
                    {user.role === 'staff' && (
                      <>
                        <Link to="/staff/members" className="transition hover:text-teal-700">
                          Members
                        </Link>
                        <Link to="/admin/payments" className="transition hover:text-teal-700">
                          Payments
                        </Link>
                        <Link to="/admin/door-qr" className="transition hover:text-teal-700">
                          Door QR
                        </Link>
                        <Link to="/attendance" className="transition hover:text-teal-700">
                          Attendance
                        </Link>
                        <Link to="/manage-classes" className="transition hover:text-teal-700">
                          Classes
                        </Link>
                        <Link to="/checkin" className="transition hover:text-teal-700">
                          Scan QR
                        </Link>
                      </>
                    )}
                    {user.role === 'trainer' && (
                      <>
                        <Link to="/trainer/members" className="transition hover:text-teal-700">
                          My Members
                        </Link>
                        <Link to="/trainer/plans" className="transition hover:text-teal-700">
                          Plans
                        </Link>
                        <Link to="/attendance" className="transition hover:text-teal-700">
                          Attendance
                        </Link>
                        <Link to="/manage-classes" className="transition hover:text-teal-700">
                          Classes
                        </Link>
                        <Link to="/checkin" className="transition hover:text-teal-700">
                          Scan QR
                        </Link>
                      </>
                    )}
                    {user.role === 'member' && (
                      <>
                        <Link to="/member/packages" className="transition hover:text-teal-700">
                          Packages
                        </Link>
                        <Link to="/member/wallet" className="transition hover:text-teal-700">
                          Wallet
                        </Link>
                        <Link to="/checkin" className="transition hover:text-teal-700">
                          Check-In
                        </Link>
                        <Link to="/member/classes" className="transition hover:text-teal-700">
                          Classes
                        </Link>
                        <Link to="/member/plans" className="transition hover:text-teal-700">
                          My Plans
                        </Link>
                      </>
                    )}
                    <Link to="/referrals" className="transition hover:text-teal-700">
                      Referrals
                    </Link>
                    <Link to="/profile" className="flex items-center gap-1 transition hover:text-teal-700">
                      <User className="h-4 w-4" />
                      Profile
                    </Link>
                  </>
                )}
                <span className="hidden rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700 sm:inline-flex">
                  {user.role}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-stone-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </button>
              </>
            )
          ) : (
            <>
              <Link to="/login" className="transition hover:text-teal-700">
                Login
              </Link>
              <Link to="/register" className={theme.components.buttonPrimary}>
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
