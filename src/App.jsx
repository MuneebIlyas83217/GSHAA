import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from './context/AuthContext';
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

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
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
              <Route path="/dashboard" element={<CompanyDashboardPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/page/:slug" element={<ContentPageView />} />
              <Route path="/contact" element={<ContactPage />} />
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
