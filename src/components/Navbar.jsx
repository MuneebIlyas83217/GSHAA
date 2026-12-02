import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, Shield, Building2, LogOut, LayoutDashboard, Bookmark, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';

const ADMIN_ROLES = ['super_admin', 'moderator', 'governance_committee', 'membership_officer', 'content_editor', 'auditor'];

const SERVICE_LINKS = [
  ['Web Development', '/services/web-development'],
  ['Mobile App Development', '/services/mobile-app-development'],
  ['AI & Machine Learning', '/services/ai-machine-learning'],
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
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [mobileSection, setMobileSection] = useState(null);
  const [hidden, setHidden] = useState(false);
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
            <div className="bg-white/95 backdrop-blur-xl border border-cream-200 rounded-2xl p-2 shadow-[0_18px_42px_-12px_rgba(11,11,14,0.16),0_6px_18px_-6px_rgba(109,40,217,0.12)] animate-fadein">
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
      className={`sticky top-0 md:top-3 z-40 px-0 md:px-6 lg:px-8 pointer-events-none transition-transform duration-300 ease-out ${
        hidden ? '-translate-y-[140%]' : 'translate-y-0'
      }`}
    >
      <div
        style={{
          background:
            'linear-gradient(135deg, rgba(255,255,255,0.86) 0%, rgba(241,245,249,0.78) 55%, rgba(236,254,255,0.76) 100%)',
        }}
        className="pointer-events-auto max-w-7xl mx-auto px-4 sm:px-6 backdrop-blur-xl backdrop-saturate-150 border-y border-x-0 md:border border-white/80 ring-1 ring-slate-900/5 shadow-[0_12px_36px_-12px_rgba(30,41,59,0.14),0_4px_16px_-6px_rgba(6,182,212,0.14),inset_0_1px_0_rgba(255,255,255,0.9)] rounded-none md:rounded-full transition-[border-radius] duration-200"
      >
        <div className="flex items-center justify-between h-16 sm:h-[4.5rem]">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 shrink-0 group">
            <img
              src="/gsha-logo.png"
              alt="GSHA Logo"
              className="w-14 h-14 sm:w-16 sm:h-16 scale-125 object-contain shrink-0"
            />
            <div className="leading-none">
              <div className="font-semibold text-purple-950 text-sm sm:text-base">GSHA Directory</div>
              <div className="text-[11px] sm:text-xs text-lavender-700 mt-0.5">Gujranwala Software Houses</div>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-6">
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
          <div className="hidden lg:flex items-center gap-2.5">
            {!user ? (
              <>
                <Link to="/login?type=buyer" className="text-sm font-medium text-lavender-700 hover:text-purple-950 px-2.5 py-1.5 transition-colors duration-150">
                  Sign In
                </Link>
                <Link
                  to="/register-buyer"
                  className="btn-press text-sm font-medium text-purple-950 hover:bg-cream-100 border border-cream-200 px-3.5 py-2 rounded-full transition-colors duration-150"
                >
                  Buyer Sign Up
                </Link>
                <Link
                  to="/register-company"
                  className="btn-press inline-flex items-center gap-1.5 bg-purple-700 hover:bg-purple-600 text-white font-semibold text-sm px-4 py-2 rounded-full shadow-sm"
                >
                  List Your Company
                </Link>
              </>
            ) : (
              <>
                {user.shortlist?.length > 0 && (
                  <Link to="/shortlist" className="inline-flex items-center gap-1.5 text-sm text-lavender-700 hover:text-purple-950 transition-colors duration-150 px-2 py-1.5 tabular-nums">
                    <Bookmark className="w-4 h-4 text-purple-700" strokeWidth={1.5} />
                    <span>{user.shortlist.length}</span>
                  </Link>
                )}

                {user.companyId && (
                  <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm font-medium bg-cream-50 hover:bg-cream-100 text-purple-950 px-3.5 py-2 rounded-full border border-cream-200 transition-colors duration-150">
                    <Building2 className="w-4 h-4 text-purple-700" strokeWidth={1.5} />
                    Dashboard
                  </Link>
                )}

                {isAdmin && (
                  <Link to="/admin" className="inline-flex items-center gap-2 text-sm font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 px-3.5 py-2 rounded-full transition-colors duration-150">
                    <Shield className="w-4 h-4" strokeWidth={1.5} />
                    Admin
                  </Link>
                )}

                {!user.companyId && !isAdmin && (
                  <Link to="/shortlist" className="inline-flex items-center gap-2 text-sm font-medium bg-cream-50 hover:bg-cream-100 text-purple-950 px-3.5 py-2 rounded-full border border-cream-200 transition-colors duration-150">
                    <LayoutDashboard className="w-4 h-4 text-purple-700" strokeWidth={1.5} />
                    My Account
                  </Link>
                )}

                <button
                  onClick={() => { logout(); toast.info('Signed out'); navigate('/'); }}
                  className="p-2 text-lavender-700 hover:text-purple-950 transition-colors duration-150 rounded-full hover:bg-cream-100"
                  title="Sign out"
                >
                  <LogOut className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </>
            )}
          </div>

          {/* Mobile toggle */}
          <button
            className="lg:hidden p-2 rounded-lg text-purple-700 hover:text-purple-600 hover:bg-purple-50 transition-colors duration-150"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            {open ? <X className="w-5 h-5" strokeWidth={1.5} /> : <Menu className="w-5 h-5" strokeWidth={1.5} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {open && (
          <div className="lg:hidden border-t border-cream-200 py-4 space-y-1.5 animate-fadein max-h-[78vh] overflow-y-auto">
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
                    <ChevronDown className={`w-4 h-4 text-purple-700 transition-transform ${expanded ? 'rotate-180' : ''}`} />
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
                  <Link to="/login?type=buyer" className="block px-3 py-2.5 text-sm font-medium text-purple-900">Buyer Sign In</Link>
                  <Link to="/login?type=company" className="block px-3 py-2.5 text-sm font-medium text-purple-900">Company / Staff Sign In</Link>
                  <Link to="/register-buyer" className="block text-center border border-cream-200 text-purple-950 font-medium py-2.5 rounded-full text-sm">Buyer Sign Up</Link>
                  <Link to="/register-company" className="block text-center bg-purple-700 hover:bg-purple-600 text-white font-semibold py-2.5 rounded-full text-sm">List Your Company</Link>
                </>
              ) : (
                <>
                  {user.companyId && <Link to="/dashboard" className="block px-3 py-2.5 text-sm font-medium text-purple-700">Company Dashboard</Link>}
                  {isAdmin && <Link to="/admin" className="block px-3 py-2.5 text-sm font-medium text-purple-700">Admin & Governance</Link>}
                  <button onClick={() => { logout(); toast.info('Signed out'); navigate('/'); }} className="block px-3 py-2.5 text-sm text-rose-600 font-medium">Sign Out</button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
