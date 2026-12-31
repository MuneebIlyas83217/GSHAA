import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShieldCheck, ArrowRight, CheckCircle2, FileText, Linkedin, Facebook, Github, Instagram, Globe } from 'lucide-react';
import { apiFetch } from '../utils/api';
import NotFoundPage from './NotFoundPage';
import XIcon from '../components/XIcon';

const TEAM_SOCIALS = [
  ['linkedin', 'LinkedIn', Linkedin],
  ['facebook', 'Facebook', Facebook],
  ['twitter', 'X', XIcon],
  ['github', 'GitHub', Github],
  ['instagram', 'Instagram', Instagram],
  ['website', 'Website', Globe]
];

function safeSocialUrl(raw) {
  const value = String(raw || '').trim();
  if (!value) return '';
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

function renderInline(text) {
  // Parse **bold** segments into <strong> elements without raw HTML injection
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-purple-950">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function TeamSection() {
  const [members, setMembers] = useState(null);

  useEffect(() => {
    apiFetch('/content/team')
      .then((d) => setMembers(d.members || []))
      .catch(() => setMembers([]));
  }, []);

  // Hidden entirely until an admin adds team members from the console.
  if (!members?.length) return null;

  return (
    <section className="mt-12" aria-labelledby="meet-our-team">
      <div className="text-center mb-8">
        <h2
          id="meet-our-team"
          className="text-xl sm:text-2xl font-bold uppercase tracking-wide text-purple-950"
        >
          Meet Our Team
        </h2>
        <div className="w-10 h-0.5 bg-rust-600/70 mx-auto mt-2.5 rounded-full" />
      </div>

      <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2 sm:grid sm:grid-cols-3 lg:grid-cols-4 sm:gap-5 sm:overflow-visible sm:pb-0">
        {members.map((m) => {
          const socials = TEAM_SOCIALS.filter(([key]) => m.socialLinks?.[key]);
          return (
            <Link
              key={m._id}
              to={`/team/${m.slug || m._id}`}
              className="group shrink-0 snap-center w-[195px] sm:w-auto flex flex-col items-center pb-1"
            >
              <div className="w-full h-60 sm:h-64 rounded-2xl bg-cream-200/70 overflow-hidden flex items-center justify-center">
                {m.photoUrl ? (
                  <img
                    src={m.photoUrl}
                    alt={m.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
                  />
                ) : (
                  <span className="text-3xl font-bold text-purple-900/40 select-none">
                    {(m.name || 'TM').slice(0, 2).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="-mt-7 relative z-10 w-[86%] bg-white border border-cream-200/80 rounded-xl shadow-md px-3 py-2.5 text-center group-hover:border-lavender-400 transition-colors">
                <div className="font-bold uppercase tracking-wide text-purple-950 text-xs truncate">
                  {m.name}
                </div>
                <div className="w-6 h-0.5 bg-rust-500/50 mx-auto my-1 rounded-full" />
                <div className="text-[11px] italic text-lavender-700 truncate">
                  {m.role || 'Team Member'}
                </div>
                {m.company && (
                  <div className="text-[10px] font-medium text-rust-700 truncate mt-0.5">
                    {m.company}
                  </div>
                )}
                {m.description && (
                  <p className="text-[11px] text-lavender-700/90 leading-snug mt-1.5 line-clamp-2">
                    {m.description}
                  </p>
                )}
                {socials.length > 0 && (
                  <div className="flex items-center justify-center gap-1.5 mt-2 pt-2 border-t border-cream-100">
                    {socials.map(([key, label, Icon]) => (
                      <button
                        key={key}
                        type="button"
                        title={label}
                        aria-label={`${m.name} on ${label}`}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          window.open(safeSocialUrl(m.socialLinks[key]), '_blank', 'noopener,noreferrer');
                        }}
                        className="w-6 h-6 rounded-full border border-cream-200 bg-cream-50 hover:bg-rust-700 hover:border-rust-700 hover:text-white text-purple-900 flex items-center justify-center transition-colors"
                      >
                        <Icon className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </Link>
          );
        })}
      </div>

      {members.length > 1 && (
        <div className="flex items-center justify-center gap-2 mt-5 sm:hidden" aria-hidden="true">
          {members.map((m, idx) => (
            <span
              key={m._id || idx}
              className={`w-2 h-2 rounded-full border ${idx === 0 ? 'border-purple-950 bg-purple-950/20' : 'border-lavender-400 bg-transparent'}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

const FALLBACK_PAGES = {
  'about-us': {
    title: 'About Gujranwala Software House Association (GSHA)',
    version: '1.0',
    content: `**Who We Are**
The Gujranwala Software House Association (GSHA) is the official, neutral B2B registry connecting international and local buyers with verified software engineering teams, product studios, and IT companies in Gujranwala, Punjab, Pakistan.

**Our Mission**
- **Verified Directory:** Every listed software house goes through identity and business verification so buyers can engage with confidence.
- **Zero Paid Placement:** GSHA is a neutral association directory. Listings are shown in alphabetical order, with no paid placement, no sponsored positions and no rankings, so buyers can compare verified companies on equal terms.
- **Supporting Local Tech:** We help Gujranwala-based software houses showcase their capabilities globally and connect directly with clients.`
  }
};

export default function ContentPageView() {
  const { slug } = useParams();
  const [page, setPage] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setPage(null);
    setError('');
    apiFetch(`/content/${slug}`)
      .then(d => { setPage(d.page); document.title = `${d.page.title} — Gujranwala Software House Association`; })
      .catch(err => {
        if (FALLBACK_PAGES[slug]) {
          setPage(FALLBACK_PAGES[slug]);
          document.title = `${FALLBACK_PAGES[slug].title} — Gujranwala Software House Association`;
        } else {
          setError(err.message);
        }
      });
  }, [slug]);

  if (error) return <NotFoundPage />;
  if (!page) return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-4">
      <div className="skeleton h-8 w-56 rounded-xl" />
      <div className="skeleton h-4 w-full rounded-lg" />
      <div className="skeleton h-4 w-5/6 rounded-lg" />
      <div className="skeleton h-40 w-full rounded-2xl" />
    </div>
  );

  const lines = page.content.split('\n');

  return (
    <div className="animate-fadein">
      {/* Editorial Hero Band */}
      <section className="relative overflow-hidden bg-ink-900 border-b border-ink-800">
        <img
          src="/CTA-gujranwala.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'linear-gradient(120deg, rgba(4,36,54,0.92) 0%, rgba(4,36,54,0.78) 100%)' }}
        />
        <div className="relative max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="text-xs font-semibold uppercase tracking-wider text-rust-300 mb-2">
            GSHA Governance &amp; Information
          </div>
          <div className="flex flex-wrap items-end gap-4 justify-between">
            <h1 className="font-display text-3xl sm:text-4xl font-medium text-sand-50 tracking-tight">{page.title}</h1>
          </div>
        </div>
      </section>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Body */}
      <div className="lg:col-span-8 bg-white border border-sand-200 rounded-2xl p-6 sm:p-9 shadow-card">
        <div className="space-y-3.5 text-[15px] text-ink-900/90 leading-relaxed">
          {lines.map((line, i) => {
            if (line.startsWith('# '))
              return <h2 key={i} className="text-2xl font-semibold text-ink-900 tracking-tight pt-4 pb-1 border-l-4 border-rust-700 pl-3">{renderInline(line.slice(2))}</h2>;
            if (line.startsWith('## '))
              return <h2 key={i} className="text-xl font-semibold text-ink-900 tracking-tight pt-5 pb-1 border-l-4 border-rust-700 pl-3">{renderInline(line.slice(3))}</h2>;
            if (line.startsWith('### '))
              return <h3 key={i} className="text-base font-bold text-ink-900 pt-3">{renderInline(line.slice(4))}</h3>;
            if (/^\*\*[^*]+\*\*$/.test(line.trim()))
              return <h3 key={i} className="text-base font-semibold text-ink-900 pt-3 border-l-2 border-rust-600 pl-3">{renderInline(line)}</h3>;
            if (/^\d+\.\s/.test(line))
              return <div key={i} className="pl-2 flex gap-2.5 bg-cream-50/60 border border-cream-200 rounded-xl p-3"><span className="text-rust-700 font-bold shrink-0">{line.match(/^\d+/)[0]}.</span><span>{renderInline(line.replace(/^\d+\.\s/, ''))}</span></div>;
            if (line.startsWith('- '))
              return <div key={i} className="pl-1 flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-rust-700 shrink-0 mt-1" /><span>{renderInline(line.slice(2))}</span></div>;
            if (!line.trim()) return <div key={i} className="h-1.5" />;
            return <p key={i}>{renderInline(line)}</p>;
          })}
        </div>
      </div>

      {/* Sidebar */}
      <aside className="lg:col-span-4 space-y-4">
        <div className="bg-ink-900 text-sand-50 rounded-2xl p-6 border border-white/10 shadow-card">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rust-300 mb-2">
            <ShieldCheck className="w-4 h-4" /> GSHA Standard
          </div>
          <p className="text-sm text-sand-200/85 leading-relaxed mb-4">
            Every listed company is verified by the association. Listings are shown alphabetically with no paid placement.
          </p>
          <Link to="/directory" className="btn-press inline-flex items-center justify-center gap-1.5 w-full bg-rust-700 hover:bg-rust-800 text-sand-50 text-xs font-semibold px-4 py-2.5 rounded-xl">
            Browse Directory <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="bg-white border border-sand-200 rounded-2xl p-5 shadow-card">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-lavender-700 mb-3">
            <FileText className="w-3.5 h-3.5" /> Association Guides
          </div>
          <div className="space-y-1.5 text-sm">
            {[
              ['About Us', '/page/about-us'],
              ['How Verification Works', '/page/verification-levels'],
              ['Listing Eligibility', '/page/eligibility'],
              ['Committee & Code of Conduct', '/page/code-of-conduct'],
              ['FAQs', '/faq'],
              ['Contact Secretariat', '/contact'],
            ].map(([label, to]) => (
              <Link key={to} to={to} className="block px-3 py-2 rounded-lg text-ink-900 hover:bg-cream-50 hover:text-rust-700 font-medium transition-colors">
                {label}
              </Link>
            ))}
          </div>
        </div>
      </aside>
      </div>
      {(slug === 'about-us' || slug === 'about') && <TeamSection />}
      </div>
    </div>
  );
}
