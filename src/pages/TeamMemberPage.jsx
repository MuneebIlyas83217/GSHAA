import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Briefcase, Linkedin, Facebook, Twitter, Github, Instagram, Globe } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { PAGE_CONTAINER } from '../utils/layout';
import { fullName, memberSlug } from '../utils/team';
import NotFoundPage from './NotFoundPage';

const SOCIALS = [
  ['linkedin', 'LinkedIn', Linkedin],
  ['facebook', 'Facebook', Facebook],
  ['twitter', 'X / Twitter', Twitter],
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
        <div className="max-w-3xl space-y-5">
          <div className="skeleton h-8 w-56 rounded-xl" />
          <div className="skeleton h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!state.member) return <NotFoundPage />;

  const { company, member } = state;
  const name = fullName(member);
  const socials = SOCIALS.filter(([key]) => member.socialLinks?.[key]);

  return (
    <div className={`${PAGE_CONTAINER} py-8 animate-fadein`}>
      <div className="max-w-3xl">
        <div className="flex flex-wrap items-center gap-2 text-xs text-lavender-700 mb-5">
          <Link to="/directory" className="hover:text-purple-700 transition-colors">Directory</Link>
          <span>/</span>
          <Link to={`/company/${company.slug}`} className="hover:text-purple-700 transition-colors">{company.name}</Link>
          <span>/</span>
          <span className="text-purple-950 font-medium">{name}</span>
        </div>

        <div className="bg-white border border-cream-200 rounded-2xl shadow-card overflow-hidden">
          <div className="h-24 bg-ink-900" aria-hidden="true" />
          <div className="px-5 sm:px-8 pb-8">
            <div className="-mt-12 sm:-mt-14 mb-4">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-purple-900 text-cream-50 font-semibold text-2xl flex items-center justify-center ring-4 ring-white overflow-hidden">
                {member.photoUrl ? (
                  <img src={member.photoUrl} alt={name} className="w-full h-full object-cover" />
                ) : (
                  name.slice(0, 2).toUpperCase()
                )}
              </div>
            </div>

            <h1 className="text-2xl font-semibold text-purple-950 break-words">{name}</h1>
            {member.role && (
              <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-rust-700 mt-1">
                <Briefcase className="w-3.5 h-3.5" /> {member.role}
              </div>
            )}

            {member.bio && (
              <div className="mt-5">
                <h2 className="text-xs font-medium text-lavender-600 uppercase tracking-wide mb-1.5">About</h2>
                <p className="text-sm text-purple-900/85 leading-relaxed whitespace-pre-line">{member.bio}</p>
              </div>
            )}

            {member.longBio && (
              <div className="mt-5">
                <h2 className="text-xs font-medium text-lavender-600 uppercase tracking-wide mb-1.5">Full Bio</h2>
                <p className="text-sm text-purple-900/85 leading-relaxed whitespace-pre-line">{member.longBio}</p>
              </div>
            )}

            {member.tags?.length > 0 && (
              <div className="mt-5">
                <h2 className="text-xs font-medium text-lavender-600 uppercase tracking-wide mb-2">Expertise</h2>
                <div className="flex flex-wrap gap-1.5">
                  {member.tags.map((tagText) => (
                    <span key={tagText} className="px-3 py-1 rounded-full bg-cream-50 border border-cream-200 text-xs font-medium text-purple-900">
                      {tagText}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {member.favoriteProject && (
              <div className="mt-4 text-sm text-purple-900">
                <span className="text-xs font-medium text-lavender-600 uppercase tracking-wide">Favorite project: </span>
                {member.favoriteProject}
              </div>
            )}

            {socials.length > 0 && (
              <div className="mt-6">
                <h2 className="text-xs font-medium text-lavender-600 uppercase tracking-wide mb-2">Connect</h2>
                <div className="flex flex-wrap gap-2">
                  {socials.map(([key, label, Icon]) => (
                    <a
                      key={key}
                      href={member.socialLinks[key]}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-cream-200 bg-cream-50 text-xs font-semibold text-purple-900 hover:border-lavender-400 transition-colors"
                    >
                      <Icon className="w-3.5 h-3.5" /> {label}
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-8 pt-5 border-t border-cream-100 flex flex-wrap items-center gap-3">
              <Link
                to={`/company/${company.slug}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-ink-900 hover:bg-ink-800 text-sand-50 text-sm font-semibold transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Back to {company.name}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
