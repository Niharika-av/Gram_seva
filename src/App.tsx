import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Footer } from './components/layout/Footer';
import { Navbar } from './components/layout/Navbar';
import { HelpChatbot } from './components/ui/HelpChatbot';
import { ProtectedRoute } from './components/ui/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { AdminCitizensPage } from './pages/admin/AdminCitizensPage';
import { AdminComplaintsPage } from './pages/admin/AdminComplaintsPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminOfficialsPage } from './pages/admin/AdminOfficialsPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { AdminLoginPage } from './pages/auth/AdminLoginPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { CitizenDashboardPage } from './pages/citizen/CitizenDashboardPage';
import { ComplaintDetailPage } from './pages/citizen/ComplaintDetailPage';
import { MyComplaintsPage } from './pages/citizen/MyComplaintsPage';
import { SubmitComplaintPage } from './pages/citizen/SubmitComplaintPage';
import { TrackComplaintPage } from './pages/citizen/TrackComplaintPage';
import { HomePage } from './pages/HomePage';
import { NotificationsPage } from './pages/shared/NotificationsPage';
import { ProfilePage } from './pages/shared/ProfilePage';

export function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
            <Navbar />
            <main className="flex-1">
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<HomePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/admin-login" element={<AdminLoginPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/track" element={<TrackComplaintPage />} />

                {/* Citizen Routes */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['citizen']}>
                      <CitizenDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/submit-complaint"
                  element={
                    <ProtectedRoute allowedRoles={['citizen']}>
                      <SubmitComplaintPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-complaints"
                  element={
                    <ProtectedRoute allowedRoles={['citizen']}>
                      <MyComplaintsPage />
                    </ProtectedRoute>
                  }
                />

                {/* Shared Authenticated Routes */}
                <Route
                  path="/complaints/:id"
                  element={
                    <ProtectedRoute allowedRoles={['citizen', 'official', 'admin']}>
                      <ComplaintDetailPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/notifications"
                  element={
                    <ProtectedRoute allowedRoles={['citizen', 'official', 'admin']}>
                      <NotificationsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute allowedRoles={['citizen', 'official', 'admin']}>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />

                {/* Admin & Official Routes */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={['official', 'admin']} redirectTo="/admin-login">
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/complaints"
                  element={
                    <ProtectedRoute allowedRoles={['official', 'admin']} redirectTo="/admin-login">
                      <AdminComplaintsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/citizens"
                  element={
                    <ProtectedRoute allowedRoles={['admin']} redirectTo="/admin-login">
                      <AdminCitizensPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/officials"
                  element={
                    <ProtectedRoute allowedRoles={['admin']} redirectTo="/admin-login">
                      <AdminOfficialsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/reports"
                  element={
                    <ProtectedRoute allowedRoles={['official', 'admin']} redirectTo="/admin-login">
                      <AdminReportsPage />
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <Footer />
            <HelpChatbot />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
