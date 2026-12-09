import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Scale,
  BadgeCheck,
  Mail,
  Phone,
  MapPin,
  ChevronDown,
} from 'lucide-react';
import WhatsAppIcon from './WhatsAppIcon';

const SERVICES_LINKS = [
  ['Web development', '/services/web-development'],
  ['Mobile apps', '/services/mobile-app-development'],
  ['QA & Software Testing', '/services/qa-software-testing'],
  ['Cloud and DevOps', '/services/cloud-devops'],
  ['UI and UX design', '/services/ui-ux-design'],
  ['E-commerce', '/services/ecommerce-shopify'],
];

const ASSOCIATION_LINKS = [
  ['About us', '/page/about-us'],
  ['Committee', '/page/code-of-conduct'],
  ['Membership', '/page/eligibility'],
  ['How verification works', '/page/verification-levels'],
  ['FAQ', '/faq'],
  ['Report a listing', '/contact'],
  ['Contact us', '/contact'],
];

const TRUST_LINKS = [
  ['How verification works', '/page/verification-levels'],
  ['Listing eligibility', '/page/eligibility'],
  ['Review policy', '/page/review-policy'],
  ['Report a listing', '/contact'],
];

const LINK_CLS =
  'text-sm text-sand-200 hover:text-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand-300 rounded';

export default function Footer() {
  const [openSection, setOpenSection] = useState(null);
  const year = new Date().getFullYear();

  const toggleSection = (key) => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

  const orgSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Gujranwala Software House Association',
    alternateName: 'GSHA',
    url: 'https://gsha.pk',
    email: 'info@gsha.pk',
    telephone: '+92-55-000-0000',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Gujranwala',
      addressRegion: 'Punjab',
      addressCountry: 'PK',
    },
  };

  return (
    <footer
      aria-label="Site footer"
      className="bg-ink-900 text-sand-100 border-t border-white/10 mt-20 pb-[env(safe-area-inset-bottom)]"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }}
      />

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8">
        {/* Mobile Layout */}
        <div className="md:hidden space-y-6">
          <div>
            <img
              src="/gsha-logo-footer.png"
              alt="Gujranwala Software House Association"
              className="h-10 w-auto object-contain object-left"
            />
            <p className="text-xs text-sand-300 mt-2">
              Equal listings. No paid placement.
            </p>
          </div>

          <div className="space-y-2.5">
            <Link
              to="/register-company"
              className="btn-press flex items-center justify-center w-full min-h-[44px] bg-rust-700 hover:bg-rust-800 text-sand-50 font-semibold text-sm px-4 py-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand-300"
            >
              Register your company
            </Link>
            <Link
              to="/directory"
              className="btn-press flex items-center justify-center w-full min-h-[44px] bg-transparent hover:bg-white/5 text-sand-100 border border-white/20 font-semibold text-sm px-4 py-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand-300"
            >
              Find a software house
            </Link>
            <div className="text-center text-xs text-sand-300 pt-1">
              Already a member?{' '}
              <Link to="/login" className="text-white font-semibold underline underline-offset-2">
                Sign in
              </Link>
            </div>
          </div>

          {/* Mobile Accordions */}
          <div className="border-t border-white/10 divide-y divide-white/10">
            {[
              { id: 'services', label: 'Services', items: SERVICES_LINKS, extra: ['All companies →', '/directory'] },
              { id: 'association', label: 'Association', items: ASSOCIATION_LINKS },
              { id: 'trust', label: 'Trust and verification', items: TRUST_LINKS },
            ].map((sec) => {
              const isOpen = openSection === sec.id;
              return (
                <div key={sec.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleSection(sec.id)}
                    className="w-full min-h-[44px] flex items-center justify-between py-3 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand-300"
                  >
                    <span>{sec.label}</span>
                    <ChevronDown className={`w-4 h-4 text-sand-300 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <nav aria-label={sec.label} className="pb-3 space-y-1">
                      {sec.items.map(([label, to]) => (
                        <Link
                          key={label}
                          to={to}
                          className="flex items-center min-h-[44px] text-sm text-sand-200 hover:text-white"
                        >
                          {label}
                        </Link>
                      ))}
                      {sec.extra && (
                        <Link
                          to={sec.extra[1]}
                          className="flex items-center min-h-[44px] text-sm font-semibold text-rust-400 hover:text-rust-300"
                        >
                          {sec.extra[0]}
                        </Link>
                      )}
                    </nav>
                  )}
                </div>
              );
            })}
          </div>

          {/* Mobile Contact */}
          <div className="space-y-2 pt-2">
            <a href='https://maps.app.goo.gl/PRKV76dhQLZcrUkv8' >
             <div className="flex items-center gap-2 text-sand-300">
                <MapPin className="w-4 h-4 shrink-0" />
                <span>Ali Center, Mumtaz Market, Gujranwala, Punjab, Pakistan</span>
              </div>
          </a>
            <a
              href="mailto:info@gsha.pk"
              className="flex items-center gap-2.5 min-h-[44px] text-sm text-sand-200 hover:text-white"
            >
              <Mail className="w-4 h-4 text-sand-300 shrink-0" />
              <span>hello@gsha.pk</span>
            </a>
              <a
              href="https://wa.me/+923111122144"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 min-h-[44px] text-sm text-sand-200 hover:text-white"
            >
              <WhatsAppIcon className="w-4 h-4 text-sand-300 shrink-0" />
              <span>Chat on WhatsApp</span>
            </a>
            <a
              href="tel:+923111122144"
              className="flex items-center gap-2.5 min-h-[44px] text-sm text-sand-200 hover:text-white"
            >
              <Phone className="w-4 h-4 text-sand-300 shrink-0" />
              <span>+923 111 122 144</span>
            </a>
          </div>
        </div>

        {/* Desktop Layout */}
        <div className="hidden md:grid md:grid-cols-12 gap-8 lg:gap-10 mb-12">
          {/* Brand & Trust */}
          <div className="md:col-span-4">
            <img
              src="/gsha-logo-footer.png"
              alt="Gujranwala Software House Association"
              className="h-10 w-auto object-contain object-left mb-4"
            />
            <p className="text-sm text-sand-200 leading-relaxed mb-4 max-w-xs">
              The official directory of verified software houses in Gujranwala.
            </p>
            <ul className="space-y-2 text-xs text-sand-200">
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-sand-300 shrink-0" />
                <span>Verified Gujranwala companies</span>
              </li>
              <li className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-sand-300 shrink-0" />
                <span>Equal listings. No paid placement.</span>
              </li>
              <li className="flex items-center gap-2">
                <BadgeCheck className="w-4 h-4 text-sand-300 shrink-0" />
                <span>Free for founding members</span>
              </li>
            </ul>
          </div>

          {/* Services */}
          <nav aria-label="Services" className="md:col-span-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-sand-300 mb-3">Services</div>
            <ul className="space-y-2">
              {SERVICES_LINKS.map(([label, to]) => (
                <li key={label}>
                  <Link to={to} className={LINK_CLS}>{label}</Link>
                </li>
              ))}
              <li className="pt-1">
                <Link to="/directory" className="text-sm font-semibold text-rust-400 hover:text-rust-300 transition-colors">
                  All companies →
                </Link>
              </li>
            </ul>
          </nav>

          {/* Association */}
          <nav aria-label="Association" className="md:col-span-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-sand-300 mb-3">Association</div>
            <ul className="space-y-2">
              {ASSOCIATION_LINKS.map(([label, to]) => (
                <li key={label}>
                  <Link to={to} className={LINK_CLS}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Get started & Contact */}
          <div className="md:col-span-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-sand-300 mb-3">Get started</div>
            <div className="space-y-2.5 mb-4">
              <Link
                to="/register-company"
                className="btn-press flex items-center justify-center w-full bg-rust-700 hover:bg-rust-800 text-sand-50 font-semibold text-sm px-4 py-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand-300"
              >
                Register your company
              </Link>
              <Link
                to="/directory"
                className="btn-press flex items-center justify-center w-full bg-transparent hover:bg-white/5 text-sand-100 border border-white/20 font-semibold text-sm px-4 py-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand-300"
              >
                Find a software house
              </Link>
            </div>
            <div className="text-xs text-sand-200 mb-4">
              Already a member?{' '}
              <Link to="/login" className="text-white font-semibold underline underline-offset-2 hover:text-sand-100">
                Sign in
              </Link>
            </div>

            <div className="space-y-1.5 text-xs text-sand-200">
             <div className="flex items-center gap-2 text-sand-300">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>Ali Center, Mumtaz Market, Gujranwala, Punjab, Pakistan</span>
              </div>
              <a href="mailto:info@gsha.pk" className="flex items-center gap-2 hover:text-white">
                <Mail className="w-3.5 h-3.5 text-sand-300 shrink-0" />
                <span>hello@gsha.pk</span>
              </a>
              <a href="tel:+92550000000" className="flex items-center gap-2 hover:text-white">
                <Phone className="w-3.5 h-3.5 text-sand-300 shrink-0" />
                <span>+923 111 122 144</span>
              </a>
             
            </div>

            <div className="flex items-center gap-3 mt-3">
              <a
                href="https://www.linkedin.com/company/gsha.official"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GSHA on LinkedIn"
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-sand-200 hover:text-white transition-colors"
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
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-sand-200 hover:text-white transition-colors"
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
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-sand-200 hover:text-white transition-colors"
              >
                <svg
                  className="w-4 h-4 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M7.8 2h8.4A5.8 5.8 0 0 1 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8A5.8 5.8 0 0 1 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2zm0 2A3.8 3.8 0 0 0 4 7.8v8.4A3.8 3.8 0 0 0 7.8 20h8.4a3.8 3.8 0 0 0 3.8-3.8V7.8A3.8 3.8 0 0 0 16.2 4H7.8zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm5.5-3.5a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="pt-6 mt-8 md:mt-0 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-sand-200">
          <div className="flex flex-wrap items-center gap-2 order-1 sm:order-2">
            <Link to="/page/terms" className="hover:text-white underline-offset-2 hover:underline">Terms</Link>
            <span aria-hidden="true">·</span>
            <Link to="/page/privacy" className="hover:text-white underline-offset-2 hover:underline">Privacy</Link>
            <span aria-hidden="true">·</span>
            <Link to="/page/review-policy" className="hover:text-white underline-offset-2 hover:underline">Verification policy</Link>
          </div>
          <span className="order-2 sm:order-1 text-center sm:text-left">
            © {year} Gujranwala Software House Association
          </span>
        </div>
      </div>
    </footer>
  );
}
