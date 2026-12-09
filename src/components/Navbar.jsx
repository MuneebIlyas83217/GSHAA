import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, Shield, Building2, LogOut, LayoutDashboard, Bookmark, ChevronDown, Bell, Sun, Moon, Settings } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/useAuth';
import WhatsAppIcon from './WhatsAppIcon';

const ADMIN_ROLES = ['super_admin', 'moderator', 'governance_committee', 'membership_officer', 'content_editor', 'auditor'];

const SERVICE_LINKS = [
  ['Web Development', '/services/web-development'],
  ['Mobile App Development', '/services/mobile-app-development'],
  ['QA & Software Testing', '/services/qa-software-testing'],
  ['E-Commerce & Shopify', '/services/ecommerce-shopify'],
  ['Custom ERP & SaaS', '/services/custom-erp-saas'],
  ['Cloud & DevOps', '/services/cloud-devops'],
  ['UI/UX Design', '/services/ui-ux-design'],
  ['QA & Software Testing', '/services/qa-software-testing'],
  ['SEO & Digital Marketing', '/services/seo-digital-marketing'],
];

const COMPANY_LINKS = [
  ['Companies in Gujranwala', '/city/gujranwala'],
  ['List Your Company', '/register-company'],
  ['Company Sign In', '/login?type=company'],
];

const ABOUT_POLICY_LINKS = [
  ['About GSHA', '/page/about-us'],
  ['Verification Levels', '/page/verification-levels'],
  ['Listing Eligibility', '/page/eligibility'],
  ['Code of Conduct', '/page/code-of-conduct'],
  ['Terms of Use', '/page/terms'],
  ['Privacy Policy', '/page/privacy'],
  ['Review Policy', '/page/review-policy'],
];

export default function Navbar() {
  const { user, shortlist, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [mobileSection, setMobileSection] = useState(null);
  const [hidden, setHidden] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('gsha_theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
      return true;
    }
    return false;
  });

  function toggleTheme() {
    const next = !darkMode;
    setDarkMode(next);
    if (next) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('gsha_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('gsha_theme', 'light');
    }
    toast.success(next ? 'Dark theme enabled' : 'Light theme enabled');
  }
  const lastScrollY = useRef(0);
  const navRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const isAdmin = user && ADMIN_ROLES.includes(user.role);

  useEffect(() => {
    const onScroll = () => {
      const currentY = window.scrollY;
      if (currentY <= 24 || open) {
        setHidden(false);
      } else if (currentY > lastScrollY.current + 6) {
        setHidden(true);
        setOpenDropdown(null);
      } else if (currentY < lastScrollY.current - 6) {
        setHidden(false);
      }
      lastScrollY.current = currentY;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [open]);

  useEffect(() => {
    setOpen(false);
    setOpenDropdown(null);
    setMobileSection(null);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpenDropdown(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const NavDropdown = ({ id, label, items, footerLink, wide = false }) => {
    const isOpen = openDropdown === id;
    return (
      <div
        className="relative"
        onMouseEnter={() => setOpenDropdown(id)}
        onMouseLeave={() => setOpenDropdown((prev) => (prev === id ? null : prev))}
      >
        <button
          type="button"
          onClick={() => setOpenDropdown(isOpen ? null : id)}
          aria-expanded={isOpen}
          className={`inline-flex items-center gap-1 text-sm font-medium py-2 transition-colors duration-150 ${
            isOpen ? 'text-purple-700' : 'text-lavender-700 hover:text-purple-950'
          }`}
        >
          <span>{label}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-150 ${isOpen ? 'rotate-180 text-purple-700' : ''}`}
            strokeWidth={1.75}
          />
        </button>

        {isOpen && (
          <div className={`absolute left-0 top-full pt-2 z-50 ${wide ? 'w-72' : 'w-60'}`}>
            <div className="bg-white/95 backdrop-blur-xl border border-cream-200 rounded-2xl p-2 shadow-[0_18px_42px_-12px_rgba(4,36,54,0.16),0_6px_18px_-6px_rgba(160,64,29,0.10)] animate-fadein">
              <div className="space-y-0.5">
                {items.map(([itemLabel, to]) => (
                  <Link
                    key={to}
                    to={to}
                    onClick={() => setOpenDropdown(null)}
                    className={`block px-3 py-2 rounded-xl text-sm transition-colors duration-150 ${
                      location.pathname === to
                        ? 'bg-purple-50 text-purple-700 font-semibold'
                        : 'text-purple-950 hover:bg-cream-50 hover:text-purple-700 font-medium'
                    }`}
                  >
                    {itemLabel}
                  </Link>
                ))}
              </div>
              {footerLink && (
                <div className="mt-1.5 pt-1.5 border-t border-cream-200">
                  <Link
                    to={footerLink[1]}
                    onClick={() => setOpenDropdown(null)}
                    className="block px-3 py-2 rounded-xl text-xs font-semibold text-purple-700 hover:bg-purple-50 transition-colors"
                  >
                    {footerLink[0]} →
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <header
      ref={navRef}
      style={{
        background: darkMode
          ? '#042436'
          : 'linear-gradient(135deg, rgba(253,249,241,0.96) 0%, rgba(250,243,230,0.92) 55%, rgba(248,230,220,0.78) 100%)',
      }}
      className={`sticky top-0 z-40 w-full backdrop-blur-xl backdrop-saturate-150 border-b border-sand-200 shadow-[0_6px_24px_-12px_rgba(4,36,54,0.12)] transition-transform duration-300 ease-out ${
        hidden ? '-translate-y-full' : 'translate-y-0'
      }`}
    >
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[4.5rem]">

          {/* Logo */}
          <Link to="/" className="flex items-center min-w-0 shrink-0 group" aria-label="Gujranwala Software House Association">
            <img
              src={darkMode ? '/gsha-logo-footer.png' : '/gsha-logo.png'}
              alt="Gujranwala Software House Association"
              className="h-10 w-auto object-contain object-left"
            />
          </Link>

          {/* Desktop nav and actions, grouped on the right */}
          <div className="hidden lg:flex items-center gap-8 ml-auto">
          <nav className="flex items-center gap-6">
            <NavDropdown
              id="services"
              label="Browse Services"
              items={SERVICE_LINKS}
              footerLink={['All Services & Companies', '/directory']}
              wide
            />
            <Link
              to="/directory"
              className={`text-sm font-medium transition-colors duration-150 ${
                location.pathname === '/directory' || location.pathname.startsWith('/companies/') || location.pathname.startsWith('/city/')
                  ? 'text-purple-700 font-semibold'
                  : 'text-lavender-700 hover:text-purple-950'
              }`}
            >
              Companies
            </Link>
            <NavDropdown
              id="about"
              label="About Us"
              items={ABOUT_POLICY_LINKS}
            />
            <Link
              to="/contact"
              className={`text-sm font-medium transition-colors duration-150 ${
                location.pathname === '/contact'
                  ? 'text-purple-700 font-semibold'
                  : 'text-lavender-700 hover:text-purple-950'
              }`}
            >
              Contact Us
            </Link>
          </nav>

          {/* Desktop Actions */}
          <div className="flex items-center gap-2.5">
            {!user ? (
              <>
                {shortlist?.length > 0 && (
                  <Link to="/shortlist" className="inline-flex items-center gap-1.5 text-sm text-lavender-700 hover:text-ink-900 transition-colors duration-150 px-2 py-1.5 tabular-nums">
                    <Bookmark className="w-4 h-4 text-ink-900" strokeWidth={1.5} />
                    <span>{shortlist.length}</span>
                  </Link>
                )}
                <Link
                  to="/login?type=buyer"
                  className="btn-press text-sm font-medium text-ink-900 hover:bg-sand-100 border border-sand-200 bg-white px-3.5 py-2 rounded-lg transition-colors duration-150"
                >
                  Sign In
                </Link>
                <Link
                  to="/register-company"
                  className="btn-press inline-flex items-center gap-1.5 bg-rust-700 hover:bg-rust-800 text-sand-50 font-semibold text-sm px-4 py-2 rounded-lg shadow-sm"
                >
                  List Your Company
                </Link>
              </>
            ) : (
              <>
                {shortlist?.length > 0 && (
                  <Link to="/shortlist" className="inline-flex items-center gap-1.5 text-sm text-lavender-700 hover:text-ink-900 transition-colors duration-150 px-2 py-1.5 tabular-nums">
                    <Bookmark className="w-4 h-4 text-ink-900" strokeWidth={1.5} />
                    <span>{shortlist.length}</span>
                  </Link>
                )}

                {/* Notifications Bell */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenDropdown(openDropdown === 'notifications' ? null : 'notifications')}
                    aria-label="Notifications"
                    title="Notifications"
                    className="p-2 text-lavender-700 hover:text-ink-900 transition-colors duration-150 rounded-full hover:bg-cream-100 relative"
                  >
                    <Bell className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                  {openDropdown === 'notifications' && (
                    <div className="absolute right-0 top-full mt-2 w-72 bg-white border border-cream-200 rounded-2xl shadow-lg p-3 z-50">
                      <div className="text-xs font-semibold text-purple-950 px-2 py-1.5 border-b border-cream-100">
                        Notifications
                      </div>
                      <div className="py-4 px-2 text-center text-xs text-lavender-700">
                        {user.companyId ? (
                          <Link to="/dashboard" onClick={() => setOpenDropdown(null)} className="text-purple-700 hover:underline font-medium">
                            View incoming inquiries in your dashboard →
                          </Link>
                        ) : (
                          'No new notifications'
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* User Avatar Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenDropdown(openDropdown === 'user' ? null : 'user')}
                    aria-label="User menu"
                    className="flex items-center gap-2 p-1 pr-2.5 rounded-full border border-cream-200 bg-white hover:bg-cream-50 transition-colors"
                  >
                    <span className="w-7 h-7 rounded-full bg-purple-700 text-white text-xs font-bold flex items-center justify-center uppercase">
                      {(user.name || user.email || 'U').charAt(0)}
                    </span>
                    
                  </button>

                  {openDropdown === 'user' && (
                    <div className="absolute right-0 top-full mt-2 w-60 bg-white border border-cream-200 rounded-2xl shadow-lg py-2 z-50">
                      <div className="px-4 py-2.5 border-b border-cream-100">
                        <div className="text-sm font-semibold text-purple-950 truncate">{user.name}</div>
                        <div className="text-xs text-lavender-700 truncate">{user.email}</div>
                      </div>
                      <div className="py-1">
                        {user.companyId && (
                          <Link
                            to="/dashboard"
                            onClick={() => setOpenDropdown(null)}
                            className="flex items-center gap-2.5 px-4 py-2 text-sm text-purple-950 hover:bg-cream-50"
                          >
                            <Building2 className="w-4 h-4 text-lavender-700" />
                            <span>Company Dashboard</span>
                          </Link>
                        )}
                        {isAdmin && (
                          <Link
                            to="/admin"
                            onClick={() => setOpenDropdown(null)}
                            className="flex items-center gap-2.5 px-4 py-2 text-sm text-purple-950 hover:bg-cream-50"
                          >
                            <Shield className="w-4 h-4 text-lavender-700" />
                            <span>Admin & Governance</span>
                          </Link>
                        )}
                        <Link
                          to="/shortlist"
                          onClick={() => setOpenDropdown(null)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-purple-950 hover:bg-cream-50"
                        >
                          <Bookmark className="w-4 h-4 text-lavender-700" />
                          <span>My Shortlist</span>
                        </Link>
                        {user.companyId && (
                          <Link
                            to="/dashboard"
                            onClick={() => setOpenDropdown(null)}
                            className="flex items-center gap-2.5 px-4 py-2 text-sm text-purple-950 hover:bg-cream-50"
                          >
                            <Settings className="w-4 h-4 text-lavender-700" />
                            <span>Account Settings</span>
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={toggleTheme}
                          className="w-full flex items-center justify-between px-4 py-2 text-sm text-purple-950 hover:bg-cream-50"
                        >
                          <span className="flex items-center gap-2.5">
                            {darkMode ? <Sun className="w-4 h-4 text-lavender-700" /> : <Moon className="w-4 h-4 text-lavender-700" />}
                            <span>{darkMode ? 'Light Theme' : 'Dark Theme'}</span>
                          </span>
                        </button>
                      </div>
                      <div className="pt-1 mt-1 border-t border-cream-100">
                        <button
                          type="button"
                          onClick={() => { setOpenDropdown(null); logout(); toast('Signed out'); navigate('/'); }}
                          className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-rose-600 hover:bg-rose-50 font-medium"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
          </div>

          {/* Mobile right actions + toggle */}
          <div className="lg:hidden flex items-center gap-1.5 shrink-0">
            {user && (
              <>
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'notifications' ? null : 'notifications')}
                  aria-label="Notifications"
                  className="p-2 text-lavender-700 hover:text-ink-900 rounded-full hover:bg-cream-100"
                >
                  <Bell className="w-4 h-4" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => setOpenDropdown(openDropdown === 'user' ? null : 'user')}
                  aria-label="User menu"
                  className="w-7 h-7 rounded-full bg-purple-700 text-white text-xs font-bold flex items-center justify-center uppercase"
                >
                  {(user.name || user.email || 'U').charAt(0)}
                </button>
              </>
            )}
            <button
              className="p-2 rounded-lg text-ink-900 hover:text-ink-700 hover:bg-sand-100 transition-colors duration-150"
              onClick={() => setOpen(!open)}
              aria-label="Toggle menu"
            >
              {open ? <X className="w-5 h-5" strokeWidth={1.5} /> : <Menu className="w-5 h-5" strokeWidth={1.5} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu (Full-screen via Portal) */}
        {open && createPortal(
          <div className="lg:hidden fixed inset-0 top-16 bg-white z-[90] px-4 py-6 overflow-y-auto flex flex-col justify-between animate-fadein">
            <div className="space-y-1.5">
            {[
              { id: 'services', label: 'Browse Services', items: SERVICE_LINKS },
              { id: 'about', label: 'About Us & Policies', items: ABOUT_POLICY_LINKS },
            ].map((section) => {
              const expanded = mobileSection === section.id;
              return (
                <div key={section.id}>
                  <button
                    type="button"
                    onClick={() => setMobileSection(expanded ? null : section.id)}
                    className="w-full flex items-center justify-between px-3 py-2.5 text-sm font-semibold text-purple-950 hover:bg-cream-100 rounded-lg"
                  >
                    <span>{section.label}</span>
                    <ChevronDown className={`w-4 h-4 text-ink-900 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                  </button>
                  {expanded && (
                    <div className="pl-3 pr-1 py-1 space-y-0.5">
                      {section.items.map(([label, to]) => (
                        <Link
                          key={to}
                          to={to}
                          className="block px-3 py-2 text-sm text-lavender-700 hover:text-purple-700 hover:bg-cream-50 rounded-lg"
                        >
                          {label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            <Link
              to="/directory"
              className="block px-3 py-2.5 text-sm font-semibold text-purple-950 hover:bg-cream-100 rounded-lg"
            >
              Companies
            </Link>

            <Link
              to="/contact"
              className="block px-3 py-2.5 text-sm font-semibold text-purple-950 hover:bg-cream-100 rounded-lg"
            >
              Contact Us
            </Link>

            <div className="pt-3 mt-3 border-t border-cream-200 space-y-2">
              {!user ? (
                <>
                  {shortlist?.length > 0 && (
                    <Link to="/shortlist" className="flex items-center justify-between px-3 py-2.5 text-sm font-medium text-purple-950 hover:bg-cream-100 rounded-lg">
                      <span>Shortlist</span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-cream-100 border border-cream-200">{shortlist.length}</span>
                    </Link>
                  )}
                  <Link to="/login?type=buyer" className="block px-3 py-2.5 text-sm font-medium text-purple-900">Buyer Sign In</Link>
                  <Link to="/login?type=company" className="block px-3 py-2.5 text-sm font-medium text-purple-900">Company / Staff Sign In</Link>
                  <Link to="/register-buyer" className="block text-center border border-sand-200 text-ink-900 font-medium py-2.5 rounded-lg text-sm">Create Buyer Account</Link>
                  <Link to="/register-company" className="block text-center bg-rust-700 hover:bg-rust-800 text-sand-50 font-semibold py-2.5 rounded-lg text-sm">List Your Company</Link>
                </>
              ) : (
                <>
                  {(user.role === 'buyer' || shortlist?.length > 0) && (
                    <Link to="/shortlist" className="flex items-center justify-between px-3 py-2.5 text-sm font-medium text-purple-950 hover:bg-cream-100 rounded-lg">
                      <span>Shortlist</span>
                      {shortlist?.length > 0 && (
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-cream-100 border border-cream-200">{shortlist.length}</span>
                      )}
                    </Link>
                  )}
                  {user.companyId && <Link to="/dashboard" className="block px-3 py-2.5 text-sm font-medium text-ink-900">Company Dashboard</Link>}
                  {isAdmin && <Link to="/admin" className="block px-3 py-2.5 text-sm font-medium text-ink-900">Admin & Governance</Link>}
                  <button onClick={() => { logout(); toast('Signed out'); navigate('/'); }} className="block px-3 py-2.5 text-sm text-rose-600 font-medium">Sign Out</button>
                </>
              )}
            </div>
            </div>

            <div className="pt-6 mt-6 border-t border-cream-200 flex items-center justify-between">
              <span className="text-xs text-lavender-700 font-medium">Connect with GSHA</span>
              <div className="flex items-center gap-3">
                <a
                  href="https://www.linkedin.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GSHA on LinkedIn"
                  className="p-2 rounded-lg bg-cream-50 border border-cream-200 text-ink-900"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                  </svg>
                </a>
                <a
                  href="https://www.facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GSHA on Facebook"
                  className="p-2 rounded-lg bg-cream-50 border border-cream-200 text-ink-900"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                </a>
                <a
                  href="https://wa.me/92550000000"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Chat on WhatsApp"
                  className="p-2 rounded-lg bg-cream-50 border border-cream-200 text-ink-900"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                </a>
              </div>
            </div>
            <div className="pt-6 mt-6 border-t border-cream-200 flex items-center justify-between">
              <span className="text-xs text-lavender-700 font-medium">Connect with GSHA</span>
              <div className="flex items-center gap-3">
                <a href="https://www.linkedin.com" target="_blank" rel="noopener noreferrer" aria-label="GSHA on LinkedIn" className="p-2 rounded-lg bg-cream-50 border border-cream-200 text-ink-900">
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /></svg>
                </a>
                <a href="https://www.facebook.com" target="_blank" rel="noopener noreferrer" aria-label="GSHA on Facebook" className="p-2 rounded-lg bg-cream-50 border border-cream-200 text-ink-900">
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
                </a>
                <a href="https://wa.me/92550000000" target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp" className="p-2 rounded-lg bg-cream-50 border border-cream-200 text-ink-900">
                  <WhatsAppIcon className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>,
          document.body
        )}
      </div>
    </header>
  );
}
