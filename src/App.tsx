import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '@/context/AuthContext';
import { TempleProvider } from '@/context/TempleContext';
import PublicLayout from '@/components/layout/PublicLayout';
import { AdminRoute, DevoteeRoute } from '@/components/common/ProtectedRoute';
import { LoadingSpinner } from '@/components/common/LoadingState';

import HomePage from '@/pages/Home/HomePage';

const AboutPage = lazy(() => import('@/pages/About/AboutPage'));
const SevaPage = lazy(() => import('@/pages/Seva/SevaPage'));
const DarshanamPage = lazy(() => import('@/pages/Darshanam/DarshanamPage'));
const FestivalsPage = lazy(() => import('@/pages/Festivals/FestivalsPage'));
const GalleryPage = lazy(() => import('@/pages/Gallery/GalleryPage'));
const DonatePage = lazy(() => import('@/pages/Donate/DonatePage'));
const ContactPage = lazy(() => import('@/pages/Contact/ContactPage'));
const LoginPage = lazy(() => import('@/pages/Login/LoginPage'));
const DevoteeDashboardPage = lazy(() => import('@/pages/Dashboard/DevoteeDashboardPage'));
const AdminLoginPage = lazy(() => import('@/pages/Admin/AdminLoginPage'));
const AdminResetPasswordPage = lazy(() => import('@/pages/Admin/AdminResetPasswordPage'));
const AdminDashboardPage = lazy(() => import('@/pages/Admin/AdminDashboardPage'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center bg-[#FFF9ED]">
      <LoadingSpinner label="Loading sanctuary..." />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <TempleProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <ScrollToTop />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#2D1B10',
                color: '#FFF9ED',
                border: '1px solid rgba(213, 163, 75, 0.45)',
                fontSize: '13px',
                borderRadius: '12px',
              },
              success: {
                iconTheme: {
                  primary: '#D5A34B',
                  secondary: '#2D1B10',
                },
              },
            }}
          />

          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Public Website & Devotee Routes */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/seva" element={<SevaPage />} />
                <Route path="/darshanam" element={<DarshanamPage />} />
                <Route path="/festivals" element={<FestivalsPage />} />
                <Route path="/gallery" element={<GalleryPage />} />
                <Route path="/donate" element={<DonatePage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route
                  path="/dashboard"
                  element={
                    <DevoteeRoute>
                      <DevoteeDashboardPage />
                    </DevoteeRoute>
                  }
                />
              </Route>

              {/* Separate Admin Portal Routes */}
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin/reset-password" element={<AdminResetPasswordPage />} />
              <Route
                path="/admin/dashboard"
                element={
                  <AdminRoute>
                    <AdminDashboardPage />
                  </AdminRoute>
                }
              />
              <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </TempleProvider>
    </AuthProvider>
  );
}
