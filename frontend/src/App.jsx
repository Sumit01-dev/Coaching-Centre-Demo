import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import DashboardLayout from "./components/layout/DashboardLayout";
import { LoadingSpinner } from "./components/ui/StateViews";
import PublicHome from "./pages/PublicHome";
import LoginPage from "./pages/LoginPage";
import OverviewPage from "./pages/dashboard/OverviewPage";
import CoursesBatchesPage from "./pages/dashboard/CoursesBatchesPage";
import UsersPage from "./pages/dashboard/UsersPage";
import LeadsPage from "./pages/dashboard/LeadsPage";
import FeesPage from "./pages/dashboard/FeesPage";
import AttendancePage from "./pages/dashboard/AttendancePage";
import AssessmentsPage from "./pages/dashboard/AssessmentsPage";
import AnnouncementsPage from "./pages/dashboard/AnnouncementsPage";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner label="Loading EduManage..." />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <DashboardLayout>{children}</DashboardLayout>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<PublicHome />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<ProtectedRoute><OverviewPage /></ProtectedRoute>} />
          <Route path="/dashboard/courses" element={<ProtectedRoute><CoursesBatchesPage /></ProtectedRoute>} />
          <Route path="/dashboard/users" element={<ProtectedRoute><UsersPage /></ProtectedRoute>} />
          <Route path="/dashboard/leads" element={<ProtectedRoute><LeadsPage /></ProtectedRoute>} />
          <Route path="/dashboard/fees" element={<ProtectedRoute><FeesPage /></ProtectedRoute>} />
          <Route path="/dashboard/attendance" element={<ProtectedRoute><AttendancePage /></ProtectedRoute>} />
          <Route path="/dashboard/assessments" element={<ProtectedRoute><AssessmentsPage /></ProtectedRoute>} />
          <Route path="/dashboard/announcements" element={<ProtectedRoute><AnnouncementsPage /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
