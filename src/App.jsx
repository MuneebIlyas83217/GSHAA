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
import FaqPage from './pages/FaqPage';
import NotFoundPage from './pages/NotFoundPage';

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
              <Route path="/faq" element={<FaqPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </main>
          <Footer />
          <CookieConsentBanner />
          <Toaster
            position="bottom-right"
            closeButton
            toastOptions={{
              style: {
                fontFamily: '"Plus Jakarta Sans", Inter, system-ui, sans-serif',
                background: '#fdfaf5',
                color: '#042436',
                border: '1px solid #eadec9',
              },
            }}
          />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
