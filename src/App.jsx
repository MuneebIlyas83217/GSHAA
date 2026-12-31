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
import VerifyPhonePage from './pages/VerifyPhonePage';
import CompanyDashboardPage from './pages/CompanyDashboardPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import ContentPageView from './pages/ContentPageView';
import ShortlistPage from './pages/ShortlistPage';
import ContactPage from './pages/ContactPage';
import FaqPage from './pages/FaqPage';
import NotFoundPage from './pages/NotFoundPage';
import ProfilePage from './pages/ProfilePage';
import TeamMemberPage from './pages/TeamMemberPage';
import GshaTeamMemberPage from './pages/GshaTeamMemberPage';
import CommitteePage from './pages/CommitteePage';
import CommitteeDetailPage from './pages/CommitteeDetailPage';
import EventCheckInPage from './pages/EventCheckInPage';
import JobsPage from './pages/JobsPage';
import JobDetailPage from './pages/JobDetailPage';
import JobSeekerPage from './pages/JobSeekerPage';
import RegisterJobSeekerPage from './pages/RegisterJobSeekerPage';

const STAFF_ROLES = ['super_admin', 'moderator', 'governance_committee', 'membership_officer', 'content_editor', 'auditor'];

function ProtectedRoute({ children, allowedRoles, requireCompany = false, loginPath = '/login?type=company' }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="py-24 flex items-center justify-center" role="status" aria-label="Loading">
        <div className="w-8 h-8 rounded-full border-2 border-lavender-300 border-t-purple-700 animate-spin" />
      </div>
    );
  }
  if (!user) return <Navigate to={loginPath} replace />;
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

function AppLayout() {
  const { pathname } = useLocation();
  // Admin console and company dashboard are standalone app surfaces: no public header/footer.
  const isBareLayout = pathname.startsWith('/admin') || pathname.startsWith('/dashboard');

  // They also manage their own theme, so the site-wide dark mode must not leak in.
  useEffect(() => {
    if (isBareLayout) document.documentElement.classList.remove('dark');
  }, [pathname, isBareLayout]);

  return (
    <div className="min-h-screen flex flex-col">
      {!isBareLayout && <Navbar />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/directory" element={<DirectoryPage />} />
          <Route path="/services/:serviceSlug" element={<DirectoryPage />} />
          <Route path="/products/:productSlug" element={<DirectoryPage />} />
          <Route path="/city/:citySlug" element={<DirectoryPage />} />
          <Route path="/company/:slug" element={<CompanyProfilePage />} />
          <Route path="/company/:slug/team/:memberSlug" element={<TeamMemberPage />} />
          <Route path="/company/:slug/:memberSlug" element={<TeamMemberPage />} />
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/jobs/:id" element={<JobDetailPage />} />
          <Route path="/register-job-seeker" element={<RegisterJobSeekerPage />} />
          <Route
            path="/job-seeker"
            element={
              <ProtectedRoute allowedRoles={['job_seeker']} loginPath="/login?type=buyer">
                <JobSeekerPage />
              </ProtectedRoute>
            }
          />
          {/* Legacy plural URLs kept working */}
          <Route path="/companies/:slug" element={<CompanyProfilePage />} />
          <Route path="/companies/:slug/team/:memberSlug" element={<TeamMemberPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register-company" element={<RegisterCompanyPage />} />
          <Route path="/register-buyer" element={<RegisterBuyerPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route
            path="/verify-phone"
            element={
              <ProtectedRoute requireCompany>
                <VerifyPhonePage />
              </ProtectedRoute>
            }
          />
          <Route path="/shortlist" element={<ShortlistPage />} />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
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
          <Route path="/team/:id" element={<GshaTeamMemberPage />} />
          <Route path="/announcements" element={<CommitteePage />} />
          <Route path="/announcements/:id" element={<CommitteeDetailPage />} />
          <Route path="/committee" element={<CommitteePage />} />
          <Route path="/committee/:id" element={<CommitteeDetailPage />} />
          <Route path="/committee/attend/:code" element={<EventCheckInPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      {!isBareLayout && <Footer />}
      {!isBareLayout && <CookieConsentBanner />}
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
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <AppLayout />
      </BrowserRouter>
    </AuthProvider>
  );
}
