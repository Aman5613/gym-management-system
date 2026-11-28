import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AdminLayout from './components/AdminLayout';
import DashboardLayout from './components/DashboardLayout';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider, useAuth } from './context/AuthContext';
import AdminDashboard from './pages/admin/AdminDashboard';
import AttendanceLogs from './pages/admin/AttendanceLogs';
import Coupons from './pages/admin/Coupons';
import DoorQr from './pages/admin/DoorQr';
import ManageClasses from './pages/admin/ManageClasses';
import Packages from './pages/admin/Packages';
import Payments from './pages/admin/Payments';
import Settings from './pages/admin/Settings';
import Users from './pages/admin/Users';
import WalkInDesk from './pages/admin/WalkInDesk';
import CompleteProfile from './pages/auth/CompleteProfile';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import CheckIn from './pages/member/CheckIn';
import Classes from './pages/member/Classes';
import MemberDashboard from './pages/member/MemberDashboard';
import MyPlans from './pages/member/MyPlans';
import PackagesCheckout from './pages/member/PackagesCheckout';
import Profile from './pages/member/Profile';
import Referrals from './pages/member/Referrals';
import Wallet from './pages/member/Wallet';
import Home from './pages/public/Home';
import Members from './pages/staff/Members';
import StaffDashboard from './pages/staff/StaffDashboard';
import MyMembers from './pages/trainer/MyMembers';
import Plans from './pages/trainer/Plans';
import TrainerDashboard from './pages/trainer/TrainerDashboard';
import theme from './theme/theme';

const PUBLIC_NAV_ROUTES = ['/', '/login', '/register', '/complete-profile'];

function AppShell() {
  const { user } = useAuth();
  const location = useLocation();
  const showPublicNavbar = !user || PUBLIC_NAV_ROUTES.includes(location.pathname);

  return (
    <div className={`min-h-screen ${theme.colors.background}`}>
      {showPublicNavbar && <Navbar />}
      <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/complete-profile"
            element={
              <ProtectedRoute>
                <CompleteProfile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <Profile />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/referrals"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <Referrals />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout>
                  <AdminDashboard />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/packages"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout>
                  <Packages />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout>
                  <Users />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout>
                  <Settings />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/coupons"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout>
                  <Coupons />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/payments"
            element={
              <ProtectedRoute allowedRoles={['admin', 'staff']}>
                <DashboardLayout>
                  <Payments />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/walkin"
            element={
              <ProtectedRoute allowedRoles={['admin', 'staff']}>
                <DashboardLayout>
                  <WalkInDesk />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/door-qr"
            element={
              <ProtectedRoute allowedRoles={['admin', 'staff']}>
                <DashboardLayout>
                  <DoorQr />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/attendance"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout>
                  <AttendanceLogs />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/classes"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout>
                  <ManageClasses />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/plans"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout>
                  <Plans />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/profile"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout>
                  <Profile />
                </AdminLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/attendance"
            element={
              <ProtectedRoute allowedRoles={['admin', 'staff', 'trainer']}>
                <DashboardLayout>
                  <AttendanceLogs />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/manage-classes"
            element={
              <ProtectedRoute allowedRoles={['admin', 'staff', 'trainer']}>
                <DashboardLayout>
                  <ManageClasses />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/trainer/plans"
            element={
              <ProtectedRoute allowedRoles={['trainer', 'admin']}>
                <DashboardLayout>
                  <Plans />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/checkin"
            element={
              <ProtectedRoute allowedRoles={['member', 'staff', 'trainer']}>
                <DashboardLayout>
                  <CheckIn />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/member/classes"
            element={
              <ProtectedRoute allowedRoles={['member']}>
                <DashboardLayout>
                  <Classes />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/member/plans"
            element={
              <ProtectedRoute allowedRoles={['member']}>
                <DashboardLayout>
                  <MyPlans />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff"
            element={
              <ProtectedRoute allowedRoles={['staff']}>
                <DashboardLayout>
                  <StaffDashboard />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/members"
            element={
              <ProtectedRoute allowedRoles={['staff']}>
                <DashboardLayout>
                  <Members />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/trainer"
            element={
              <ProtectedRoute allowedRoles={['trainer']}>
                <DashboardLayout>
                  <TrainerDashboard />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/trainer/members"
            element={
              <ProtectedRoute allowedRoles={['trainer']}>
                <DashboardLayout>
                  <MyMembers />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/member"
            element={
              <ProtectedRoute allowedRoles={['member']}>
                <DashboardLayout>
                  <MemberDashboard />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/member/packages"
            element={
              <ProtectedRoute allowedRoles={['member']}>
                <DashboardLayout>
                  <PackagesCheckout />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/member/wallet"
            element={
              <ProtectedRoute allowedRoles={['member']}>
                <DashboardLayout>
                  <Wallet />
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
