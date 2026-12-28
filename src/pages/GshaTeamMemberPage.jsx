import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Briefcase, Building2, Linkedin, Facebook, Github, Instagram, Globe, ExternalLink } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { PAGE_CONTAINER } from '../utils/layout';
import NotFoundPage from './NotFoundPage';
import XIcon from '../components/XIcon';

const SOCIALS = [
  ['linkedin', 'LinkedIn', Linkedin],
  ['facebook', 'Facebook', Facebook],
  ['twitter', 'X', XIcon],
  ['github', 'GitHub', Github],
  ['instagram', 'Instagram', Instagram],
  ['website', 'Website', Globe]
];

function safeUrl(raw) {
  const value = String(raw || '').trim();
  if (!value) return '';
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

export default function GshaTeamMemberPage() {
  const { id } = useParams();
  const [state, setState] = useState({ loading: true, member: null });

  useEffect(() => {
    setState({ loading: true, member: null });
    apiFetch(`/content/team/${id}`)
      .then((d) => {
        const member = d.member || null;
        setState({ loading: false, member });
        if (member) {
          document.title = `${member.name}${member.role ? ` - ${member.role}` : ''} | GSHA Team`;
        }
      })
      .catch(() => setState({ loading: false, member: null }));
  }, [id]);

  if (state.loading) {
    return (
      <div className={`${PAGE_CONTAINER} py-10`}>
        <div className="space-y-5">
          <div className="skeleton h-8 w-56 rounded-xl" />
          <div className="skeleton h-52 rounded-2xl" />
          <div className="skeleton h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!state.member) return <NotFoundPage />;

  const { member } = state;
  const firstName = (member.name || '').split(' ')[0] || member.name;
  const socials = SOCIALS.filter(([key]) => member.socialLinks?.[key]);

  return (
    <div className={`${PAGE_CONTAINER} py-8 animate-fadein`}>
      {/* Breadcrumb */}
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-lavender-700 min-w-0">
          <Link to="/page/about-us" className="hover:text-purple-700 transition-colors">About Us</Link>
          <span>/</span>
          <Link to="/page/about-us#meet-our-team" className="hover:text-purple-700 transition-colors">Team</Link>
          <span>/</span>
          <span className="text-purple-950 font-medium truncate">{member.name}</span>
        </div>
        <Link
          to="/page/about-us"
          aria-label="Back to About Us"
          title="Back to About Us"
          className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-cream-200 bg-white text-purple-900 hover:bg-cream-50 hover:border-lavender-400 transition-colors shrink-0"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
        </Link>
      </div>

      {/* Header card */}
      <div className="bg-white border border-cream-200 rounded-2xl p-5 sm:p-8 mb-6 shadow-card text-left">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-purple-900 text-cream-50 font-semibold text-xl sm:text-2xl flex items-center justify-center shrink-0 overflow-hidden">
            {member.photoUrl ? (
              <img src={member.photoUrl} alt={member.name} className="w-full h-full object-cover object-top" />
            ) : (
              (member.name || 'TM').slice(0, 2).toUpperCase()
            )}
          </div>

          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-semibold text-purple-950 break-words">{member.name}</h1>
            {member.role && (
              <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-rust-700 mt-1">
                <Briefcase className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} /> {member.role}
              </div>
            )}
            {member.company && (
              <div className="flex items-center gap-1.5 text-xs sm:text-sm text-lavender-700 font-medium mt-2">
                <Building2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" strokeWidth={1.5} />
                <span className="truncate">{member.company}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-5">
          <section className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
            <h2 className="text-base font-semibold text-purple-950 mb-3">About {firstName}</h2>
            <p className="text-sm text-purple-900/85 leading-relaxed whitespace-pre-line">
              {member.description || `${member.name} is a member of the Gujranwala Software House Association team.`}
            </p>
          </section>
        </div>

        {/* Sidebar */}
        <aside className="space-y-5">
          {member.company && (
            <div className="bg-white border border-cream-200 rounded-2xl p-5 shadow-card">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-lavender-700 mb-2">Company</h3>
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-purple-950">
                <Building2 className="w-4 h-4 text-rust-700 shrink-0" />
                <span>{member.company}</span>
              </div>
            </div>
          )}

          <div className="bg-white border border-cream-200 rounded-2xl p-5 shadow-card">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-lavender-700 mb-3">Social Profiles</h3>
            {socials.length === 0 ? (
              <p className="text-xs text-lavender-700">No social profiles listed yet.</p>
            ) : (
              <div className="space-y-2">
                {socials.map(([key, label, Icon]) => (
                  <a
                    key={key}
                    href={safeUrl(member.socialLinks[key])}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-cream-200 hover:bg-cream-50 hover:border-lavender-400 text-xs font-semibold text-purple-950 transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Icon className="w-4 h-4 text-rust-700 shrink-0" />
                      {label}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-lavender-500 shrink-0" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
