import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, Shield, Building2, LogOut, LayoutDashboard, Bookmark, ChevronDown, Bell, Sun, Moon, UserCheck, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/useAuth';
import { apiFetch } from '../utils/api';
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
  ['SEO & Digital Marketing', '/services/seo-digital-marketing'],
];

const COMPANY_LINKS = [
  ['Companies in Gujranwala', '/city/gujranwala'],
  ['List Your Company', '/register-company'],
  ['Sign in', '/login?type=company'],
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
  const [adminNotifications, setAdminNotifications] = useState(null);
  const [companyNotifications, setCompanyNotifications] = useState(null);

  // Notifications the user has already opened are kept in localStorage so the
  // bell count goes down as items are read.
  const notificationReadKey = user ? `gsha_notifications_read_${user.id || user.email}` : '';
  const [readNotificationIds, setReadNotificationIds] = useState([]);

  useEffect(() => {
    if (!notificationReadKey) {
      setReadNotificationIds([]);
      return;
    }
    try {
      setReadNotificationIds(JSON.parse(localStorage.getItem(notificationReadKey) || '[]'));
    } catch {
      setReadNotificationIds([]);
    }
  }, [notificationReadKey]);

  function markNotificationRead(id) {
    if (!notificationReadKey) return;
    if (readNotificationIds.includes(id)) return;
    const next = [...readNotificationIds, id];
    // Persist immediately: clicking a notification usually navigates away and
    // unmounts the navbar before React would process a queued state update.
    localStorage.setItem(notificationReadKey, JSON.stringify(next));
    setReadNotificationIds(next);
  }

  const readNotificationSet = new Set(readNotificationIds);
  const adminUnreadCount = Math.max(
    0,
    (adminNotifications?.total || 0) - (adminNotifications?.notifications || []).filter((n) => readNotificationSet.has(n.id)).length
  );
  const companyUnreadCount = (companyNotifications || []).filter((n) => !readNotificationSet.has(n.id)).length;
  const bellBadgeCount = isAdmin ? adminUnreadCount : companyUnreadCount;

  // Keep the notification bell in sync for staff accounts (new listings,
  // edits, verifications, reports and deletion requests waiting for action).
  useEffect(() => {
    if (!isAdmin) {
      setAdminNotifications(null);
      return undefined;
    }
    let cancelled = false;
    const load = () => {
      apiFetch('/admin/notifications')
        .then((data) => { if (!cancelled) setAdminNotifications(data); })
        .catch(() => {});
    };
    load();
    const timer = setInterval(load, 60000);
    return () => { cancelled = true; clearInterval(timer); };
  }, [isAdmin]);

  // Company accounts see the welcome / verification / moderation mails in the bell too.
  useEffect(() => {
    if (!user?.companyId) {
      setCompanyNotifications(null);
      return undefined;
    }
    let cancelled = false;
    const load = () => {
      apiFetch('/companies/me/notifications')
        .then((data) => { if (!cancelled) setCompanyNotifications(data.notifications || []); })
        .catch(() => {});
    };
    load();
    const timer = setInterval(load, 60000);
    return () => { cancelled = true; clearInterval(timer); };
  }, [user?.companyId]);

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

  // Prevent the page behind the full-screen mobile menu from scrolling.
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [open]);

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

  const closeDropdown = () => setOpenDropdown(null);

  const notificationsPanel = (
    <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white border border-cream-200 rounded-2xl shadow-lg z-50 overflow-hidden">
      <div className="flex items-center justify-between text-xs font-semibold text-purple-950 px-4 py-2.5 border-b border-cream-100">
        <span>Notifications</span>
        {bellBadgeCount > 0 && (
          <span className="px-1.5 py-0.5 rounded-full bg-rust-700 text-white text-[10px] font-bold tabular-nums">{bellBadgeCount}</span>
        )}
      </div>

      {isAdmin ? (
        adminNotifications?.notifications?.length ? (
          <div className="max-h-80 overflow-y-auto">
            {adminNotifications.notifications.map((n) => {
              const isRead = readNotificationSet.has(n.id);
              return (
                <Link
                  key={n.id}
                  to="/admin"
                  onClick={() => { markNotificationRead(n.id); closeDropdown(); }}
                  className={`flex items-start gap-2.5 px-4 py-2.5 hover:bg-cream-50 transition-colors border-b border-cream-100 last:border-0 ${isRead ? 'opacity-60' : ''}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${isRead ? 'bg-lavender-300' : 'bg-rust-500'}`} />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-purple-950 truncate">{n.title}</span>
                    <span className="block text-[11px] text-lavender-700 capitalize">{n.subtitle}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="py-4 px-4 text-center text-xs text-lavender-700">No new notifications</div>
        )
      ) : user?.companyId ? (
        companyNotifications?.length ? (
          <div className="max-h-80 overflow-y-auto">
            {companyNotifications.map((n) => {
              const isRead = readNotificationSet.has(n.id);
              return (
                <Link
                  key={n.id}
                  to="/dashboard"
                  onClick={() => { markNotificationRead(n.id); closeDropdown(); }}
                  className={`flex items-start gap-2.5 px-4 py-2.5 hover:bg-cream-50 transition-colors border-b border-cream-100 last:border-0 ${isRead ? 'opacity-60' : ''}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${isRead ? 'bg-lavender-300' : 'bg-rust-500'}`} />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-purple-950 truncate">{n.title}</span>
                    <span className="block text-[11px] text-lavender-700 truncate">{n.subtitle}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="py-4 px-2 text-center text-xs text-lavender-700">
            <Link to="/dashboard" onClick={closeDropdown} className="text-purple-700 hover:underline font-medium">
              View incoming inquiries in your dashboard →
            </Link>
          </div>
        )
      ) : (
        <div className="py-4 px-2 text-center text-xs text-lavender-700">No new notifications</div>
      )}

      {isAdmin ? (
        <div className="border-t border-cream-100 px-4 py-2">
          <Link to="/admin" onClick={closeDropdown} className="text-xs font-semibold text-purple-700 hover:text-purple-600 transition-colors">
            Open admin console →
          </Link>
        </div>
      ) : user?.companyId ? (
        <div className="border-t border-cream-100 px-4 py-2">
          <Link to="/dashboard" onClick={closeDropdown} className="text-xs font-semibold text-purple-700 hover:text-purple-600 transition-colors">
            Go to company dashboard →
          </Link>
        </div>
      ) : null}
    </div>
  );

  const userPanel = user && (
    <div className="absolute right-0 top-full mt-2 w-60 max-w-[calc(100vw-2rem)] bg-white border border-cream-200 rounded-2xl shadow-lg py-2 z-50">
      <div className="px-4 py-2.5 border-b border-cream-100">
        <div className="text-sm font-semibold text-purple-950 truncate">{user.name}</div>
        <div className="text-xs text-lavender-700 truncate">{user.email}</div>
      </div>
      <div className="py-1">
        {!user.companyId && (
          <Link to="/profile" onClick={closeDropdown} className="flex items-center gap-2.5 px-4 py-2 text-sm text-purple-950 hover:bg-cream-50">
            <UserRound className="w-4 h-4 text-lavender-700" />
            <span>My Profile</span>
          </Link>
        )}
        {user.companyId && (
          <Link to="/login?type=buyer" onClick={closeDropdown} className="flex items-center gap-2.5 px-4 py-2 text-sm text-purple-950 hover:bg-cream-50">
            <UserCheck className="w-4 h-4 text-lavender-700" />
            <span>Switch to Buyer</span>
          </Link>
        )}
        {user.companyId && (
          <Link to="/dashboard" onClick={closeDropdown} className="flex items-center gap-2.5 px-4 py-2 text-sm text-purple-950 hover:bg-cream-50">
            <Building2 className="w-4 h-4 text-lavender-700" />
            <span>Dashboard</span>
          </Link>
        )}
        {isAdmin && (
          <Link to="/admin" onClick={closeDropdown} className="flex items-center gap-2.5 px-4 py-2 text-sm text-purple-950 hover:bg-cream-50">
            <Shield className="w-4 h-4 text-lavender-700" />
            <span>Admin &amp; Governance</span>
          </Link>
        )}
        <Link to="/shortlist" onClick={closeDropdown} className="flex items-center gap-2.5 px-4 py-2 text-sm text-purple-950 hover:bg-cream-50">
          <Bookmark className="w-4 h-4 text-lavender-700" />
          <span>My Shortlist</span>
        </Link>
        <button type="button" onClick={toggleTheme} className="w-full flex items-center justify-between px-4 py-2 text-sm text-purple-950 hover:bg-cream-50">
          <span className="flex items-center gap-2.5">
            {darkMode ? <Sun className="w-4 h-4 text-lavender-700" /> : <Moon className="w-4 h-4 text-lavender-700" />}
            <span>{darkMode ? 'Light Theme' : 'Dark Theme'}</span>
          </span>
        </button>
      </div>
      <div className="pt-1 mt-1 border-t border-cream-100">
        <button
          type="button"
          onClick={() => { closeDropdown(); logout(); toast('Signed out'); navigate('/'); }}
          className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-rose-600 hover:bg-rose-50 font-medium"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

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
                location.pathname === '/directory' || location.pathname.startsWith('/company') || location.pathname.startsWith('/city/')
                  ? 'text-purple-700 font-semibold'
                  : 'text-lavender-700 hover:text-purple-950'
              }`}
            >
              Companies
            </Link>
            <Link
              to="/jobs"
              className={`text-sm font-medium transition-colors duration-150 ${
                location.pathname.startsWith('/jobs')
                  ? 'text-purple-700 font-semibold'
                  : 'text-lavender-700 hover:text-purple-950'
              }`}
            >
              Jobs
            </Link>
            <NavDropdown
              id="about"
              label="About Us"
              items={ABOUT_POLICY_LINKS}
            />
            <Link
              to="/announcements"
              className={`text-sm font-medium transition-colors duration-150 ${
                location.pathname.startsWith('/announcements') || location.pathname.startsWith('/committee')
                  ? 'text-purple-700 font-semibold'
                  : 'text-lavender-700 hover:text-purple-950'
              }`}
            >
              Announcements
            </Link>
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
                    {bellBadgeCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[1rem] h-4 px-1 rounded-full bg-rust-700 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                        {bellBadgeCount > 99 ? '99+' : bellBadgeCount}
                      </span>
                    )}
                  </button>
                  {openDropdown === 'notifications' && notificationsPanel}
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

                  {openDropdown === 'user' && userPanel}
                </div>
              </>
            )}
          </div>
          </div>

          {/* Mobile right actions + toggle */}
          <div className="lg:hidden flex items-center gap-1.5 shrink-0">
            {user && (
              <>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenDropdown(openDropdown === 'notifications' ? null : 'notifications')}
                    aria-label="Notifications"
                    className="p-2 text-lavender-700 hover:text-ink-900 rounded-full hover:bg-cream-100 relative"
                  >
                    <Bell className="w-4 h-4" strokeWidth={1.5} />
                    {bellBadgeCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[1rem] h-4 px-1 rounded-full bg-rust-700 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                        {bellBadgeCount > 99 ? '99+' : bellBadgeCount}
                      </span>
                    )}
                  </button>
                  {openDropdown === 'notifications' && notificationsPanel}
                </div>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenDropdown(openDropdown === 'user' ? null : 'user')}
                    aria-label="User menu"
                    className="w-7 h-7 rounded-full bg-purple-700 text-white text-xs font-bold flex items-center justify-center uppercase"
                  >
                    {(user.name || user.email || 'U').charAt(0)}
                  </button>
                  {openDropdown === 'user' && userPanel}
                </div>
              </>
            )}
            <button
              className="p-2 rounded-lg text-ink-900 hover:text-ink-700 hover:bg-sand-100 transition-colors duration-150"
              onClick={() => { setOpen(!open); setOpenDropdown(null); }}
              aria-label="Toggle menu"
            >
              {open ? <X className="w-5 h-5" strokeWidth={1.5} /> : <Menu className="w-5 h-5" strokeWidth={1.5} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu (Full-screen via Portal) */}
        {open && createPortal(
          <div
            style={{
              background: darkMode
                ? '#042436'
                : 'linear-gradient(135deg, rgba(253,249,241,0.98) 0%, rgba(250,243,230,0.96) 55%, rgba(248,230,220,0.92) 100%)',
            }}
            className="lg:hidden fixed inset-0 top-16 z-[90] px-4 py-6 overflow-y-auto flex flex-col justify-between animate-fadein backdrop-blur-xl"
          >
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
              to="/jobs"
              className="block px-3 py-2.5 text-sm font-semibold text-purple-950 hover:bg-cream-100 rounded-lg"
            >
              Jobs
            </Link>

            <Link
              to="/announcements"
              className="block px-3 py-2.5 text-sm font-semibold text-purple-950 hover:bg-cream-100 rounded-lg"
            >
              Announcements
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
                  <Link to="/login" className="block px-3 py-2.5 text-sm font-medium text-purple-900">Sign in</Link>
                  <Link to="/register-buyer" className="block text-center border border-sand-200 text-ink-900 font-medium py-2.5 rounded-lg text-sm">Create account</Link>
                  <Link to="/register-company" className="block text-center bg-rust-700 hover:bg-rust-800 text-sand-50 font-semibold py-2.5 rounded-lg text-sm">List Your Company</Link>
                </>
              ) : (
                <>
                  {!user.companyId && <Link to="/profile" className="block px-3 py-2.5 text-sm font-medium text-ink-900">My Profile</Link>}
                  {(user.role === 'buyer' || shortlist?.length > 0) && (
                    <Link to="/shortlist" className="flex items-center justify-between px-3 py-2.5 text-sm font-medium text-purple-950 hover:bg-cream-100 rounded-lg">
                      <span>Shortlist</span>
                      {shortlist?.length > 0 && (
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-cream-100 border border-cream-200">{shortlist.length}</span>
                      )}
                    </Link>
                  )}
                  {user.companyId && <Link to="/dashboard" className="block px-3 py-2.5 text-sm font-medium text-ink-900">Dashboard</Link>}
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
                  href="https://www.linkedin.com/company/gsha.official"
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
                  href="https://www.facebook.com/gsha.pak"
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
                href="https://www.instagram.com/gsha.official/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GSHA on Instagram"
                className="p-2 rounded-lg bg-cream-50 border border-cream-200 text-ink-900"
              >
                <svg
                  className="w-4 h-4 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M7.8 2h8.4A5.8 5.8 0 0 1 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8A5.8 5.8 0 0 1 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2zm0 2A3.8 3.8 0 0 0 4 7.8v8.4A3.8 3.8 0 0 0 7.8 20h8.4a3.8 3.8 0 0 0 3.8-3.8V7.8A3.8 3.8 0 0 0 16.2 4H7.8zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm5.5-3.5a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z" />
                </svg>
              </a>
                <a
                  href="https://wa.me/+923111122144"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Chat on WhatsApp"
                  className="p-2 rounded-lg bg-cream-50 border border-cream-200 text-ink-900"
                >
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
