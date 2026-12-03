import React from 'react';
import { Link } from 'react-router-dom';

const SERVICES_LINKS = [
  ['Web Development', '/services/web-development'],
  ['Mobile App Development', '/services/mobile-app-development'],
  ['AI & Machine Learning', '/services/ai-machine-learning'],
  ['E-Commerce & Shopify', '/services/ecommerce-shopify'],
  ['Cloud & DevOps', '/services/cloud-devops'],
];

const GOVERNANCE_LINKS = [
  ['About Us', '/page/about-us'],
  ['Verification Levels', '/page/verification-levels'],
  ['Eligibility Criteria', '/page/eligibility'],
  ['Terms of Use', '/page/terms'],
  ['Privacy Policy', '/page/privacy'],
  ['Code of Conduct', '/page/code-of-conduct'],
  ['Review Policy', '/page/review-policy'],
  ['Contact Us', '/contact'],
];

export default function Footer() {
  return (
    <footer className="bg-ink-900 text-sand-100 border-t border-white/10 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">

        {/* Top grid */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10 mb-12">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <img
                src="/gsha-logo-footer.png"
                alt="GSHA Logo"
                className="w-16 h-16 rounded-xl object-contain"
              />
              <span className="font-semibold text-sand-50 text-base">GSHA — Gujranwala Software Houses</span>
            </div>
            <p className="text-sm text-sand-200/80 max-w-sm leading-relaxed">
              Official B2B directory of the Gujranwala Software Houses Association — connecting international buyers with verified, Gujranwala-based software engineering teams and technology companies.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-sand-300/90">
              <span className="w-1.5 h-1.5 rounded-full bg-rust-500 shrink-0" />
              Neutral ordering — no rankings or paid placement
            </div>
          </div>

          {/* Services */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-sand-300/75 mb-4">Service lines</div>
            <ul className="space-y-2.5">
              {SERVICES_LINKS.map(([label, to]) => (
                <li key={to}>
                  <Link to={to} className="text-sm text-sand-200/85 hover:text-sand-50 transition-colors duration-150">
                    {label}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/directory" className="text-sm font-medium text-rust-300 hover:text-rust-200 transition-colors duration-150">
                  All companies →
                </Link>
              </li>
            </ul>
          </div>

          {/* Governance */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-sand-300/75 mb-4">Governance & legal</div>
            <ul className="space-y-2.5">
              {GOVERNANCE_LINKS.map(([label, to]) => (
                <li key={to}>
                  <Link to={to} className="text-sm text-sand-200/85 hover:text-sand-50 transition-colors duration-150">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Join */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-sand-300/75 mb-4">Join GSHA</div>
            <p className="text-xs text-sand-200/80 leading-relaxed mb-4">
              Software house based in Gujranwala? Get listed and start receiving buyer inquiries — free in Year 1.
            </p>
            <Link
              to="/register-company"
              className="inline-flex items-center gap-1.5 bg-rust-700 hover:bg-rust-600 text-sand-50 font-semibold text-xs px-4 py-2.5 rounded-lg transition-colors duration-150"
            >
              Register Company
            </Link>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-sand-300/70">
          <span>© {new Date().getFullYear()} Gujranwala Software Houses Association · gsha.pk</span>
          <span className="hidden sm:block">Free community-funded listing — Year 1</span>
        </div>
      </div>
    </footer>
  );
}
