import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CookieConsentBanner from './components/CookieConsentBanner';
import HomePage from './pages/HomePage';
import DirectoryPage from './pages/DirectoryPage';
import CompanyProfilePage from './pages/CompanyProfilePage';
import { LoginPage, RegisterCompanyPage, RegisterBuyerPage, VerifyEmailPage } from './pages/AuthPages';
import CompanyDashboardPage from './pages/CompanyDashboardPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import ContentPageView from './pages/ContentPageView';
import ShortlistPage from './pages/ShortlistPage';
import ContactPage from './pages/ContactPage';

const STAFF_ROLES = ['super_admin', 'moderator', 'governance_committee', 'membership_officer', 'content_editor', 'auditor'];

function ProtectedRoute({ children, allowedRoles, requireCompany = false }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login?type=company" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" replace />;
  if (requireCompany && !user.companyId) return <Navigate to="/" replace />;
  return children;
}

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, search]);
  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <div className="min-h-screen flex flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/directory" element={<DirectoryPage />} />
              <Route path="/services/:serviceSlug" element={<DirectoryPage />} />
              <Route path="/products/:productSlug" element={<DirectoryPage />} />
              <Route path="/city/:citySlug" element={<DirectoryPage />} />
              <Route path="/companies/:slug" element={<CompanyProfilePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register-company" element={<RegisterCompanyPage />} />
              <Route path="/register-buyer" element={<RegisterBuyerPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/shortlist" element={<ShortlistPage />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute requireCompany>
                    <CompanyDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={STAFF_ROLES}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/page/:slug" element={<ContentPageView />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route
                path="*"
                element={
                  <div className="max-w-lg mx-auto px-4 py-20 text-center animate-fadein">
                    <div className="bg-white border border-cream-200 rounded-2xl p-10 shadow-card">
                      <div className="text-xs font-bold uppercase tracking-widest text-purple-700 mb-2">404</div>
                      <h1 className="text-2xl font-semibold text-purple-950 mb-2">Page Not Found</h1>
                      <p className="text-sm text-lavender-700 mb-6">
                        The page you are looking for does not exist or may have been moved.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-3">
                        <a href="/" className="px-5 py-2.5 bg-purple-700 hover:bg-purple-600 text-white rounded-xl text-sm font-bold transition-colors">
                          Go Home
                        </a>
                        <a href="/directory" className="px-5 py-2.5 bg-cream-100 hover:bg-cream-200 text-purple-900 rounded-xl text-sm font-semibold transition-colors">
                          Browse Directory
                        </a>
                      </div>
                    </div>
                  </div>
                }
              />
            </Routes>
          </main>
          <Footer />
          <CookieConsentBanner />
          <Toaster
            position="bottom-right"
            richColors
            closeButton
            toastOptions={{
              style: {
                fontFamily: '"Plus Jakarta Sans", Inter, system-ui, sans-serif',
              },
            }}
          />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
