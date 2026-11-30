import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { useAuth } from './hooks/useAuth';
import ProtectedRoute from './components/ProtectedRoute';
import CitizenLayout from './layouts/CitizenLayout';
import StaffLayout from './layouts/StaffLayout';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

import CitizenDashboard from './pages/citizen/CitizenDashboard';
import ReportComplaint from './pages/citizen/ReportComplaint';
import MyComplaints from './pages/citizen/MyComplaints';
import ComplaintDetail from './pages/citizen/ComplaintDetail';
import StatusAssistant from './pages/citizen/StatusAssistant';

import StaffDashboard from './pages/staff/StaffDashboard';
import StaffComplaints from './pages/staff/StaffComplaints';
import StaffComplaintDetail from './pages/staff/StaffComplaintDetail';
import StaffProfile from './pages/staff/StaffProfile';

function RootRedirect() {
  const { user, loading } = useAuth();

  if (loading) return null;

  if (!user) return <Navigate to="/login" replace />;

  if (user.role === 'staff' || user.role === 'admin') {
    return <Navigate to="/staff/dashboard" replace />;
  }

  return <Navigate to="/citizen/dashboard" replace />;
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <Routes>
        {/* Root redirect */}
        <Route path="/" element={<RootRedirect />} />

        {/* Public routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Citizen routes */}
        <Route element={<ProtectedRoute role="citizen" />}>
          <Route element={<CitizenLayout />}>
            <Route path="/citizen/dashboard" element={<CitizenDashboard />} />
            <Route path="/citizen/report" element={<ReportComplaint />} />
            <Route path="/citizen/complaints" element={<MyComplaints />} />
            <Route path="/citizen/complaints/:id" element={<ComplaintDetail />} />
            <Route path="/citizen/assistant" element={<StatusAssistant />} />
          </Route>
        </Route>

        {/* Staff routes */}
        <Route element={<ProtectedRoute role="staff" />}>
          <Route element={<StaffLayout />}>
            <Route path="/staff/dashboard" element={<StaffDashboard />} />
            <Route path="/staff/complaints" element={<StaffComplaints />} />
            <Route path="/staff/complaints/:id" element={<StaffComplaintDetail />} />
            <Route path="/staff/profile" element={<StaffProfile />} />
          </Route>
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </AuthProvider>
    </LanguageProvider>
  );
}
