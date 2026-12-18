import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Briefcase, Building2, Star, Linkedin, Facebook, Github, Instagram, Globe } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { PAGE_CONTAINER } from '../utils/layout';
import { fullName, memberSlug } from '../utils/team';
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

export default function TeamMemberPage() {
  const { slug, memberSlug: wanted } = useParams();
  const [state, setState] = useState({ loading: true, company: null, member: null });

  useEffect(() => {
    setState({ loading: true, company: null, member: null });
    apiFetch(`/companies/${slug}/team`)
      .then((d) => {
        const member = (d.members || []).find((m) => memberSlug(m) === wanted) || null;
        setState({ loading: false, company: d.company, member });
        if (member) {
          document.title = `${fullName(member)}${member.role ? ` - ${member.role}` : ''} | ${d.company.name} - GSHA`;
        }
      })
      .catch(() => setState({ loading: false, company: null, member: null }));
  }, [slug, wanted]);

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

  const { company, member } = state;
  const name = fullName(member);
  const firstName = member.firstName || name.split(' ')[0] || name;
  const socials = SOCIALS.filter(([key]) => member.socialLinks?.[key]);

  return (
    <div className={`${PAGE_CONTAINER} py-8 animate-fadein`}>
      {/* Breadcrumb */}
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-lavender-700 min-w-0">
          <Link to="/directory" className="hover:text-purple-700 transition-colors">Directory</Link>
          <span>/</span>
          <Link to={`/company/${company.slug}`} className="hover:text-purple-700 transition-colors">{company.name}</Link>
          <span>/</span>
          <span className="text-purple-950 font-medium truncate">{name}</span>
        </div>
        <Link
          to={`/company/${company.slug}`}
          aria-label={`Back to ${company.name}`}
          title="Back to company"
          className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-cream-200 bg-white text-purple-900 hover:bg-cream-50 hover:border-lavender-400 transition-colors shrink-0"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
        </Link>
      </div>

      {/* Header card */}
      <div className="bg-white border border-cream-200 rounded-2xl p-5 sm:p-8 mb-6 shadow-card text-left">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5 lg:gap-6">
          <div className="flex items-start gap-4 sm:gap-5 min-w-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-purple-900 text-cream-50 font-semibold text-lg sm:text-xl flex items-center justify-center shrink-0 overflow-hidden">
              {member.photoUrl ? (
                <img src={member.photoUrl} alt={name} className="w-full h-full object-cover" />
              ) : (
                name.slice(0, 2).toUpperCase()
              )}
            </div>

            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-semibold text-purple-950 break-words">{name}</h1>
              {member.role && (
                <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-rust-700 mt-1">
                  <Briefcase className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} /> {member.role}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mt-2.5 text-xs sm:text-sm text-lavender-700 font-medium">
                <Link to={`/company/${company.slug}`} className="inline-flex items-center gap-1.5 hover:text-purple-700 transition-colors min-w-0">
                  <Building2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" strokeWidth={1.5} />
                  <span className="truncate">{company.name}</span>
                </Link>
                {member.tags?.length > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} /> {member.tags.length} expertise area{member.tags.length === 1 ? '' : 's'}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-5">
          {(member.bio || member.longBio) && (
            <section className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
              <h2 className="text-base font-semibold text-purple-950 mb-3">About {firstName}</h2>
              {member.bio && (
                <p className="text-sm text-purple-900/85 leading-relaxed whitespace-pre-line">{member.bio}</p>
              )}
              {member.longBio && (
                <>
                  {member.bio && <div className="my-4 border-t border-cream-100" />}
                  <p className="text-sm text-purple-900/85 leading-relaxed whitespace-pre-line">{member.longBio}</p>
                </>
              )}
            </section>
          )}

          {member.favoriteProject && (
            <section className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
              <h2 className="text-base font-semibold text-purple-950 mb-3">Favorite project</h2>
              <p className="text-sm text-purple-900/85 leading-relaxed whitespace-pre-line">{member.favoriteProject}</p>
            </section>
          )}

          {member.tags?.length > 0 && (
            <section className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
              <h2 className="text-base font-semibold text-purple-950 mb-4">Expertise</h2>
              <div className="flex flex-wrap gap-2">
                {member.tags.map((tagText) => (
                  <span key={tagText} className="px-3 py-1 rounded-full bg-cream-50 border border-cream-200 text-xs font-semibold text-purple-900">
                    {tagText}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-5">
          {socials.length > 0 && (
            <section className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
              <h2 className="text-base font-semibold text-purple-950 mb-4">Connect</h2>
              <div className="flex flex-wrap gap-2">
                {socials.map(([key, label, Icon]) => (
                  <a
                    key={key}
                    href={member.socialLinks[key]}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${name} on ${label}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-cream-200 bg-cream-50 text-xs font-semibold text-purple-900 hover:border-lavender-400 hover:text-purple-700 transition-colors"
                  >
                    <Icon className="w-3.5 h-3.5" /> {label}
                  </a>
                ))}
              </div>
            </section>
          )}

          <section className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
            <h2 className="text-base font-semibold text-purple-950 mb-4">Company</h2>
            <Link to={`/company/${company.slug}`} className="group flex items-center gap-3 min-w-0">
              <div className={`w-10 h-10 ${company.logoUrl ? 'rounded-full' : 'rounded-xl'} bg-purple-900 text-cream-50 font-semibold text-xs flex items-center justify-center shrink-0 overflow-hidden`}>
                {company.logoUrl ? (
                  <img src={company.logoUrl} alt={company.name} className="w-full h-full object-cover" />
                ) : (
                  company.name.slice(0, 2).toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-sm text-purple-950 truncate group-hover:text-purple-700 transition-colors">{company.name}</div>
                <div className="inline-flex items-center gap-1 text-xs text-lavender-700">
                  View company profile <ArrowLeft className="w-3 h-3 rotate-180" />
                </div>
              </div>
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
