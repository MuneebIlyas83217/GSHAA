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
    <footer className="bg-purple-950 text-cream-100 border-t border-lavender-300/15 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">

        {/* Top grid */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10 mb-12">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <img
                src="/gsha-logo.png"
                alt="GSHA Logo"
                className="w-16 h-16 rounded-xl object-contain bg-white p-0.5 shrink-0"
              />
              <span className="font-semibold text-cream-50 text-base">GSHA — Gujranwala Software Houses</span>
            </div>
            <p className="text-sm text-cream-100/85 max-w-sm leading-relaxed">
              Official B2B directory of the Gujranwala Software Houses Association — connecting international buyers with verified, Gujranwala-based software engineering teams and technology companies.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-purple-400">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-500 shrink-0" />
              Neutral ordering — no rankings or paid placement
            </div>
          </div>

          {/* Services */}
          <div>
            <div className="text-xs font-semibold text-purple-400 mb-4">Service lines</div>
            <ul className="space-y-2.5">
              {SERVICES_LINKS.map(([label, to]) => (
                <li key={to}>
                  <Link to={to} className="text-sm text-cream-200 hover:text-white transition-colors duration-150">
                    {label}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/directory" className="text-sm font-medium text-purple-400 hover:text-purple-300 transition-colors duration-150">
                  All companies →
                </Link>
              </li>
            </ul>
          </div>

          {/* Governance */}
          <div>
            <div className="text-xs font-semibold text-purple-400 mb-4">Governance & legal</div>
            <ul className="space-y-2.5">
              {GOVERNANCE_LINKS.map(([label, to]) => (
                <li key={to}>
                  <Link to={to} className="text-sm text-cream-200 hover:text-white transition-colors duration-150">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Join */}
          <div>
            <div className="text-xs font-semibold text-purple-400 mb-4">Join GSHA</div>
            <p className="text-xs text-cream-200/80 leading-relaxed mb-4">
              Software house based in Gujranwala? Get listed and start receiving buyer inquiries — free in Year 1.
            </p>
            <Link
              to="/register-company"
              className="inline-flex items-center gap-1.5 bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs px-4 py-2.5 rounded-full transition-colors duration-150"
            >
              Register Your Company
            </Link>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-cream-300/80">
          <span>© {new Date().getFullYear()} Gujranwala Software Houses Association · gsha.pk</span>
          <span className="hidden sm:block">Free community-funded listing — Year 1</span>
        </div>
      </div>
    </footer>
  );
}
