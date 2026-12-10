import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, Users, ArrowRight, Bookmark, Package, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import VerificationBadge from './VerificationBadge';
import WhatsAppIcon from './WhatsAppIcon';
import { useAuth } from '../context/useAuth';

export default function CompanyCard({ company }) {
  const { shortlist, toggleShortlist } = useAuth();
  const navigate = useNavigate();
  const [imgErr, setImgErr] = useState(false);
  const isSaved = shortlist?.some((id) => String(id) === String(company._id));

  const primaryArea = company.locations?.[0]?.area || '';
  const locationLabel = primaryArea ? `${primaryArea}, Gujranwala` : (company.city || 'Gujranwala');

  return (
    <div
      onClick={() => navigate(`/companies/${company.slug}`)}
      className="h-full group bg-white border border-cream-200 rounded-2xl p-3.5 sm:p-5 hover:border-lavender-400 hover:shadow-card transition-colors duration-150 flex flex-col justify-between cursor-pointer"
    >
      {/* Header row */}
      <div>
        <div className="flex items-start justify-between gap-2 sm:gap-3 mb-3 sm:mb-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {/* Avatar */}
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-purple-900 text-cream-50 font-semibold text-xs sm:text-sm flex items-center justify-center shrink-0 overflow-hidden">
              {company.logoUrl && !imgErr ? (
                <img src={company.logoUrl} alt={company.name} onError={() => setImgErr(true)} className="w-full h-full object-cover rounded-xl" />
              ) : (
                company.name.slice(0, 2).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <Link
                to={`/companies/${company.slug}`}
                className="font-semibold text-purple-950 text-sm sm:text-base leading-snug hover:text-purple-700 transition-colors duration-150 line-clamp-1 block"
              >
                {company.name}
              </Link>
              <div className="flex flex-wrap items-center gap-x-2 sm:gap-x-3 gap-y-1.5 text-[11px] sm:text-xs text-lavender-700 mt-1 tabular-nums">
                <span className="inline-flex items-center gap-1 min-w-0 max-w-full">
                  <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" strokeWidth={1.5} />
                  <span className="truncate">{locationLabel}</span>
                </span>
                {/* Team size and verification badge stay together on one row */}
                <div className="inline-flex flex-wrap items-center gap-x-2 sm:gap-x-3 gap-y-1.5">
                  {company.teamSizeBand && (
                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                      <Users className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" strokeWidth={1.5} /> {company.teamSizeBand}
                    </span>
                  )}
                  <VerificationBadge level={company.verificationLevel} />
                </div>
                {company.foundingYear && (
                  <span className="hidden sm:inline-flex items-center gap-1 whitespace-nowrap">
                    <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} /> {company.foundingYear}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Shortlist (available to guests & signed-in buyers) */}
          <button
            onClick={async (e) => {
              e.stopPropagation();
              await toggleShortlist(company._id);
              toast.success(isSaved ? `Removed ${company.name} from shortlist` : `Saved ${company.name} to shortlist`);
            }}
            className={`btn-press p-1.5 rounded-lg border shrink-0 ${
              isSaved
                ? 'bg-lavender-100 border-lavender-300 text-purple-700'
                : 'border-cream-200 text-lavender-500 hover:border-lavender-300 hover:text-purple-700'
            }`}
            title={isSaved ? 'Remove from shortlist' : 'Save to shortlist'}
          >
            <Bookmark className="w-4 h-4" strokeWidth={1.5} fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>

        {/* Tagline */}
        <p className="text-xs sm:text-sm text-lavender-800/85 leading-relaxed line-clamp-2 mb-3 sm:mb-4">{company.tagline || company.description}</p>

        {/* Services & Coverage Graph */}
        {company.services?.length > 0 && (() => {
          const topServices = company.services.slice(0, 4);
          const colors = ['bg-ink-900', 'bg-rust-700', 'bg-purple-700', 'bg-sage-600'];
          const totalPct = topServices.reduce((sum, s) => sum + (Number(s.percentage) || 0), 0);
          return (
            <div className="mb-3 sm:mb-4">
              <div className="flex items-center justify-between text-[11px] sm:text-xs font-medium text-lavender-700 mb-1.5">
                <span>Service Focus</span>
                <span className="tabular-nums">{company.services.length} {company.services.length === 1 ? 'service' : 'services'}</span>
              </div>
              <div className="w-full h-2 rounded-full overflow-hidden flex bg-cream-100 mb-2">
                {topServices.map((srv, idx) => {
                  const pct = totalPct > 0
                    ? Math.round(((Number(srv.percentage) || 0) / totalPct) * 100)
                    : Math.round(100 / topServices.length);
                  return (
                    <div
                      key={idx}
                      style={{ width: `${pct}%` }}
                      className={`${colors[idx % colors.length]} h-full`}
                      title={`${srv.name}: ${pct}%`}
                    />
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-1 sm:gap-1.5">
                {topServices.slice(0, 3).map((srv, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 bg-cream-50 border border-cream-200 text-purple-900 text-[11px] sm:text-xs px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-md font-medium tabular-nums"
                  >
                    <span className={`w-2 h-2 rounded-full shrink-0 ${colors[idx % colors.length]}`} />
                    {srv.name}
                  </span>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Products line */}
        {company.products?.length > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-purple-700 font-medium mb-3">
            <Package className="w-4 h-4" strokeWidth={1.5} />
            {company.products.map((p) => p.name).slice(0, 2).join(' · ')}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="pt-3.5 border-t border-cream-100 flex items-center justify-between gap-2 mt-1">
        {company.whatsapp ? (
          <a
            href={`https://wa.me/${company.whatsapp.replace(/[^0-9]/g, '')}`}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            aria-label="Chat on WhatsApp"
            title="Chat on WhatsApp"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-900 hover:text-rust-700 transition-colors duration-150"
          >
            <WhatsAppIcon className="w-4 h-4 text-ink-900" />
            <span>WhatsApp</span>
          </a>
        ) : (
          <span />
        )}

        <Link
          to={`/companies/${company.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-purple-800 group-hover:text-purple-700 transition-colors duration-150"
        >
          View Profile
          <ArrowRight className="w-4 h-4 hover-nudge" strokeWidth={1.5} />
        </Link>
      </div>
    </div>
  );
}
