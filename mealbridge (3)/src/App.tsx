import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ToastContainer } from './components/common/ToastContainer';
import { getDashboardHomePath } from './components/layout/PublicNavbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { RealtimeProvider } from './context/RealtimeContext';
import { ToastProvider } from './context/ToastContext';
import { AdminAnalyticsPage } from './pages/admin/AdminAnalyticsPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminDeliveriesPage } from './pages/admin/AdminDeliveriesPage';
import { AdminDonationsPage } from './pages/admin/AdminDonationsPage';
import { AdminFeedbackPage } from './pages/admin/AdminFeedbackPage';
import { AdminRequestsPage } from './pages/admin/AdminRequestsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminVerificationsPage } from './pages/admin/AdminVerificationsPage';
import { CreateDonationPage } from './pages/donor/CreateDonationPage';
import { DonationDetailPage } from './pages/donor/DonationDetailPage';
import { DonorDashboard } from './pages/donor/DonorDashboard';
import { DonorDonationsPage } from './pages/donor/DonorDonationsPage';
import { DonorHistoryPage } from './pages/donor/DonorHistoryPage';
import { DonorRequestsPage } from './pages/donor/DonorRequestsPage';
import { BrowseFoodPage } from './pages/ngo/BrowseFoodPage';
import { NgoDashboard } from './pages/ngo/NgoDashboard';
import { NgoFoodDetailPage } from './pages/ngo/NgoFoodDetailPage';
import { NgoHistoryPage } from './pages/ngo/NgoHistoryPage';
import { NgoRequestsPage } from './pages/ngo/NgoRequestsPage';
import { NgoTrackingPage } from './pages/ngo/NgoTrackingPage';
import { AboutPage } from './pages/public/AboutPage';
import { AdminLoginPage } from './pages/public/AdminLoginPage';
import { CompleteProfilePage } from './pages/public/CompleteProfilePage';
import { ContactPage } from './pages/public/ContactPage';
import { ForgotPasswordPage } from './pages/public/ForgotPasswordPage';
import { HowItWorksPage } from './pages/public/HowItWorksPage';
import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { ResetPasswordPage } from './pages/public/ResetPasswordPage';
import { NotificationsPage } from './pages/shared/NotificationsPage';
import { ProfilePage } from './pages/shared/ProfilePage';
import { AssignedTasksPage } from './pages/volunteer/AssignedTasksPage';
import { AvailableTasksPage } from './pages/volunteer/AvailableTasksPage';
import { VolunteerDashboard } from './pages/volunteer/VolunteerDashboard';
import { VolunteerHistoryPage } from './pages/volunteer/VolunteerHistoryPage';
import type { UserRole } from './types';

function ProtectedRoute({
  allowedRoles,
  loginRedirect = '/login',
  children,
}: {
  allowedRoles?: UserRole[];
  loginRedirect?: string;
  children: React.ReactNode;
}) {
  const { user, loading, needsProfileSetup } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5EEDB] flex items-center justify-center text-sm text-[#173D30]">
        Loading workspace...
      </div>
    );
  }

  if (!user && needsProfileSetup) {
    return <Navigate to="/complete-profile" replace />;
  }

  if (!user) {
    return <Navigate to={loginRedirect} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardHomePath(user.role)} replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <RealtimeProvider>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/how-it-works" element={<HowItWorksPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/complete-profile" element={<CompleteProfilePage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/auth/action" element={<ResetPasswordPage />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />

              {/* Shared Authenticated Routes */}
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/notifications"
                element={
                  <ProtectedRoute>
                    <NotificationsPage />
                  </ProtectedRoute>
                }
              />

              {/* Donor Routes */}
              <Route
                path="/donor"
                element={
                  <ProtectedRoute allowedRoles={['donor']}>
                    <DonorDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/donor/create"
                element={
                  <ProtectedRoute allowedRoles={['donor']}>
                    <CreateDonationPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/donor/donations"
                element={
                  <ProtectedRoute allowedRoles={['donor']}>
                    <DonorDonationsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/donor/donations/:id"
                element={
                  <ProtectedRoute allowedRoles={['donor']}>
                    <DonationDetailPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/donor/requests"
                element={
                  <ProtectedRoute allowedRoles={['donor']}>
                    <DonorRequestsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/donor/history"
                element={
                  <ProtectedRoute allowedRoles={['donor']}>
                    <DonorHistoryPage />
                  </ProtectedRoute>
                }
              />

              {/* NGO / Receiver Routes */}
              <Route
                path="/ngo"
                element={
                  <ProtectedRoute allowedRoles={['ngo']}>
                    <NgoDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo/browse"
                element={
                  <ProtectedRoute allowedRoles={['ngo']}>
                    <BrowseFoodPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo/food/:id"
                element={
                  <ProtectedRoute allowedRoles={['ngo']}>
                    <NgoFoodDetailPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo/requests"
                element={
                  <ProtectedRoute allowedRoles={['ngo']}>
                    <NgoRequestsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo/tracking"
                element={
                  <ProtectedRoute allowedRoles={['ngo']}>
                    <NgoTrackingPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ngo/history"
                element={
                  <ProtectedRoute allowedRoles={['ngo']}>
                    <NgoHistoryPage />
                  </ProtectedRoute>
                }
              />

              {/* Volunteer Routes */}
              <Route
                path="/volunteer"
                element={
                  <ProtectedRoute allowedRoles={['volunteer']}>
                    <VolunteerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/volunteer/available"
                element={
                  <ProtectedRoute allowedRoles={['volunteer']}>
                    <AvailableTasksPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/volunteer/assigned"
                element={
                  <ProtectedRoute allowedRoles={['volunteer']}>
                    <AssignedTasksPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/volunteer/history"
                element={
                  <ProtectedRoute allowedRoles={['volunteer']}>
                    <VolunteerHistoryPage />
                  </ProtectedRoute>
                }
              />

              {/* Admin Routes */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']} loginRedirect="/admin/login">
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute allowedRoles={['admin']} loginRedirect="/admin/login">
                    <AdminUsersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/verifications"
                element={
                  <ProtectedRoute allowedRoles={['admin']} loginRedirect="/admin/login">
                    <AdminVerificationsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/donations"
                element={
                  <ProtectedRoute allowedRoles={['admin']} loginRedirect="/admin/login">
                    <AdminDonationsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/requests"
                element={
                  <ProtectedRoute allowedRoles={['admin']} loginRedirect="/admin/login">
                    <AdminRequestsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/deliveries"
                element={
                  <ProtectedRoute allowedRoles={['admin']} loginRedirect="/admin/login">
                    <AdminDeliveriesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/feedback"
                element={
                  <ProtectedRoute allowedRoles={['admin']} loginRedirect="/admin/login">
                    <AdminFeedbackPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/analytics"
                element={
                  <ProtectedRoute allowedRoles={['admin']} loginRedirect="/admin/login">
                    <AdminAnalyticsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/settings"
                element={
                  <ProtectedRoute allowedRoles={['admin']} loginRedirect="/admin/login">
                    <AdminSettingsPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <ToastContainer />
          </RealtimeProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
    </ErrorBoundary>
  );
}
