import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, Shield, Building2, LogOut, LayoutDashboard, Bookmark } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';

const ADMIN_ROLES = ['super_admin', 'moderator', 'governance_committee', 'membership_officer', 'content_editor', 'auditor'];

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastScrollY = useRef(0);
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
      } else if (currentY < lastScrollY.current - 6) {
        setHidden(false);
      }
      lastScrollY.current = currentY;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [open]);

  useEffect(() => { setOpen(false); }, [location.pathname]);

  const navLink = (to, label) => (
    <Link
      to={to}
      className={`text-sm font-medium transition-colors duration-150 ${
        location.pathname.startsWith(to) && to !== '/'
          ? 'text-purple-700 font-semibold'
          : 'text-lavender-700 hover:text-purple-950'
      }`}
    >
      {label}
    </Link>
  );

  return (
    <header
      className={`sticky top-3 z-40 px-4 sm:px-6 lg:px-8 pointer-events-none transition-transform duration-300 ease-out ${
        hidden ? '-translate-y-[140%]' : 'translate-y-0'
      }`}
    >
      <div
        style={{
          background:
            'linear-gradient(135deg, rgba(255,255,255,0.78) 0%, rgba(244,245,247,0.64) 55%, rgba(237,233,254,0.62) 100%)',
        }}
        className={`pointer-events-auto max-w-7xl mx-auto px-5 sm:px-6 backdrop-blur-xl backdrop-saturate-150 border border-white/80 ring-1 ring-black/5 shadow-[0_12px_36px_-12px_rgba(11,11,14,0.14),0_4px_16px_-6px_rgba(109,40,217,0.12),inset_0_1px_0_rgba(255,255,255,0.9)] transition-[border-radius] duration-200 ${
          open ? 'rounded-2xl' : 'rounded-full'
        }`}
      >
        <div className="flex items-center justify-between h-14 sm:h-16">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 shrink-0 group">
            <div className="w-8 h-8 rounded-full bg-purple-950 group-hover:bg-purple-700 flex items-center justify-center transition-colors duration-150">
              <span className="font-semibold text-white text-sm leading-none">G</span>
            </div>
            <div className="leading-none">
              <div className="font-semibold text-purple-950 text-sm sm:text-base">GSHA Directory</div>
              <div className="text-[11px] sm:text-xs text-lavender-700 mt-0.5">Gujranwala Software Houses</div>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-8">
            {navLink('/directory', 'Browse Directory')}
            {navLink('/page/verification-levels', 'Verification')}
            {navLink('/page/eligibility', 'Eligibility')}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-3">
            {!user ? (
              <>
                <Link to="/login?type=buyer" className="text-sm font-medium text-lavender-700 hover:text-purple-950 px-3 py-1.5 transition-colors duration-150">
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
                  className="btn-press inline-flex items-center gap-1.5 bg-purple-700 hover:bg-purple-600 text-white font-semibold text-sm px-5 py-2 rounded-full shadow-sm"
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
            className="md:hidden p-2 rounded-lg text-lavender-700 hover:text-purple-950 hover:bg-cream-100 transition-colors duration-150"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            {open ? <X className="w-5 h-5" strokeWidth={1.5} /> : <Menu className="w-5 h-5" strokeWidth={1.5} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {open && (
          <div className="md:hidden border-t border-cream-200 py-4 space-y-1 animate-fadein">
            {[
              ['/directory', 'Browse Directory'],
              ['/page/verification-levels', 'Verification Levels'],
              ['/page/eligibility', 'Eligibility Criteria'],
            ].map(([to, label]) => (
              <Link key={to} to={to} className="block px-3 py-2.5 text-sm font-medium text-purple-900 hover:text-purple-950 hover:bg-cream-100 rounded-lg transition-colors duration-150">
                {label}
              </Link>
            ))}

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
