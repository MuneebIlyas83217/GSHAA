import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useParams, Link } from 'react-router-dom';
import {
  Globe, Phone, Mail, Calendar, Users, MapPin,
  Package, ExternalLink, Flag, Send, CheckCircle2, AlertTriangle, ArrowLeft, ArrowRight,
  Linkedin, Facebook, Github, Instagram, X
} from 'lucide-react';
import { apiFetch } from '../utils/api';
import { toast } from 'sonner';
import VerificationBadge from '../components/VerificationBadge';
import CompanyCard from '../components/CompanyCard';
import { useAuth } from '../context/useAuth';
import WhatsAppIcon from '../components/WhatsAppIcon';
import XIcon from '../components/XIcon';
import { PAGE_CONTAINER } from '../utils/layout';
import { jobTypeLabel, workModeLabel } from '../utils/jobs';
import { fullName as teamFullName, memberSlug } from '../utils/team';

const TEAM_SOCIALS = [
  ['linkedin', 'LinkedIn', Linkedin],
  ['facebook', 'Facebook', Facebook],
  ['twitter', 'X', XIcon],
  ['github', 'GitHub', Github],
  ['instagram', 'Instagram', Instagram]
];

const COMPANY_SOCIALS = [
  ['linkedin', 'LinkedIn', Linkedin],
  ['facebook', 'Facebook', Facebook],
  ['twitter', 'X', XIcon],
  ['github', 'GitHub', Github],
  ['instagram', 'Instagram', Instagram]
];

/** Prefix a bare amount with a dollar sign (leave already-formatted values alone). */
function moneyLabel(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  return /[$€£]|pkr|rs\.?|usd|eur|gbp/i.test(text) ? text : `$${text}`;
}

export default function CompanyProfilePage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [similarCompanies, setSimilarCompanies] = useState([]);
  const [openJobs, setOpenJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [captcha, setCaptcha] = useState({ question: '', challengeToken: '' });
  const [inquiryForm, setInquiryForm] = useState({
    buyerName: user?.name || '',
    buyerEmail: user?.email || '',
    buyerPhone: '',
    buyerCountry: 'Pakistan',
    preferredContactMethod: 'email',
    subject: '',
    message: '',
    captchaAnswer: '',
    consentGiven: false
  });
  const [inquiryStatus, setInquiryStatus] = useState({ type: '', text: '' });
  const [submittingInquiry, setSubmittingInquiry] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [contactStep, setContactStep] = useState(1);
  const [closingReport, setClosingReport] = useState(false);
  const [reportForm, setReportForm] = useState({ reporterName: '', reporterEmail: '', reason: 'false_claims', details: '' });
  const [reportErrors, setReportErrors] = useState({});
  const [reportStatus, setReportStatus] = useState('');

  function closeReportModal() {
    setClosingReport(true);
    setTimeout(() => {
      setShowReport(false);
      setClosingReport(false);
    }, 180);
  }

  function loadCaptcha() {
    apiFetch('/inquiries/captcha').then(setCaptcha).catch(() => {});
  }

  useEffect(() => {
    setLoading(true);
    setData(null);
    setError('');
    apiFetch(`/companies/${slug}`)
      .then(d => {
        setData(d);
        document.title = `${d.company.name} — GSHA Gujranwala Directory`;
        // Team members (photos + socials) are large/optional; load them after the page renders.
        apiFetch(`/companies/${slug}/team`)
          .then(team => {
            const members = team.members || [];
            setData(prev => (prev ? { ...prev, company: { ...prev.company, teamMembers: members } } : prev));
          })
          .catch(() => {});
        apiFetch('/companies?limit=6')
          .then(res => setSimilarCompanies((res.companies || []).filter(c => c._id !== d.company._id).slice(0, 4)))
          .catch(() => {});
        apiFetch(`/jobs?company=${encodeURIComponent(slug)}&limit=6`)
          .then(res => setOpenJobs(res.jobs || []))
          .catch(() => {});
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
    loadCaptcha();
  }, [slug]);

  async function handleInquirySubmit(e) {
    e.preventDefault();
    if (!inquiryForm.buyerName?.trim() || !inquiryForm.buyerEmail?.trim() || !inquiryForm.message?.trim()) {
      const msg = 'Please fill in your name, email, and project message.';
      setInquiryStatus({ type: 'error', text: msg });
      toast.error(msg);
      return;
    }
    setSubmittingInquiry(true); setInquiryStatus({ type: '', text: '' });
    try {
      const res = await apiFetch('/inquiries', {
        method: 'POST',
        body: JSON.stringify({ ...inquiryForm, companyId: data.company._id, challengeToken: captcha.challengeToken })
      });
      setInquiryStatus({ type: 'success', text: res.message });
      toast.success(res.message);
      setInquiryForm({ ...inquiryForm, subject: '', message: '', captchaAnswer: '' });
      loadCaptcha();
    } catch (err) {
      setInquiryStatus({ type: 'error', text: err.message }); toast.error(err.message); loadCaptcha();
    } finally { setSubmittingInquiry(false); }
  }

  async function handleReportSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!reportForm.reporterEmail?.trim() || !/^\S+@\S+\.\S+$/.test(reportForm.reporterEmail.trim())) {
      errs.reporterEmail = 'Please enter a valid email address.';
    }
    if (!reportForm.details?.trim()) {
      errs.details = 'Please provide details for the GSHA moderation team.';
    }
    setReportErrors(errs);
    if (Object.keys(errs).length > 0) return;

    try {
      const res = await apiFetch('/reports', { method: 'POST', body: JSON.stringify({ ...reportForm, companyId: data.company._id }) });
      setReportStatus(res.message);
      toast.success(res.message);
      setTimeout(() => { closeReportModal(); setReportStatus(''); }, 2200);
    } catch (err) { setReportStatus(err.message); toast.error(err.message); }
  }

  if (loading) return (
    <div className={`${PAGE_CONTAINER} py-10`}>
      <div className="skeleton h-48 rounded-2xl mb-5" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5"><div className="skeleton h-40 rounded-2xl" /><div className="skeleton h-56 rounded-2xl" /></div>
        <div className="skeleton h-96 rounded-2xl" />
      </div>
    </div>
  );

  if (error || !data) return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold text-purple-950 mb-2">Company Not Found</h1>
      <p className="text-lavender-700 mb-6 text-sm">{error}</p>
      <Link to="/directory" className="inline-flex items-center gap-2 px-5 py-2.5 bg-ink-900 hover:bg-ink-800 text-sand-50 rounded-xl text-sm font-bold transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Directory
      </Link>
    </div>
  );

  const { company, products } = data;
  const primaryLocation = company?.locations?.[0];
  const locationLabel = primaryLocation?.area?.trim() || primaryLocation?.city || company?.city || '';
  const fullAddress = primaryLocation?.address?.trim() || [locationLabel, primaryLocation?.city || company?.city].filter(Boolean).join(', ');
  // Header one-liner: always lead with the Gujranwala area when we have it.
  const addressLine = [primaryLocation?.area, primaryLocation?.city || company?.city || 'Gujranwala'].filter(Boolean).join(', ');
  const jsonLd = { '@context':'https://schema.org','@type':'Organization', name:company?.name, description:company?.tagline||company?.description, url:company?.website, email:company?.email, telephone:company?.phone, address:{ '@type':'PostalAddress', addressLocality:company?.city||'Gujranwala', addressCountry:'PK' } };

  const InputCls = "w-full border border-cream-200 rounded-xl px-3.5 py-2.5 text-sm bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500 focus:border-transparent placeholder-lavender-400";

  return (
    <div className={`${PAGE_CONTAINER} py-8 animate-fadein`}>
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-lavender-700 mb-5">
        <Link to="/directory" className="hover:text-purple-700 transition-colors">Directory</Link>
        <span>/</span>
        <span className="text-purple-950 font-medium">{company.name}</span>
      </div>

      {/* Header card */}
      <div className="bg-white border border-cream-200 rounded-2xl p-5 sm:p-8 mb-6 shadow-card text-left">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5 lg:gap-6">
          <div className="flex items-start gap-4 sm:gap-5 min-w-0">
            {/* Logo */}
            <div className={`w-16 h-16 sm:w-20 sm:h-20 ${company.logoUrl ? 'rounded-full' : 'rounded-2xl'} bg-purple-900 text-cream-50 font-semibold text-lg sm:text-xl flex items-center justify-center shrink-0 overflow-hidden`}>
              {company.logoUrl ? (
                <img src={company.logoUrl} alt={company.name} onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'inline'; }} className="w-full h-full object-cover rounded-full" />
              ) : null}
              <span style={{ display: company.logoUrl ? 'none' : 'inline' }}>{company.name.slice(0,2).toUpperCase()}</span>
            </div>

            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-semibold text-purple-950 break-words">{company.name}</h1>
              {(fullAddress || locationLabel) && (
                <div className="flex items-center gap-1.5 text-xs sm:text-sm text-lavender-700 mt-1 min-w-0">
                  <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" strokeWidth={1.5} />
                  <span className="truncate">{fullAddress || locationLabel}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mt-2.5 text-xs text-lavender-700 font-medium">
                <VerificationBadge level={company.verificationLevel} />
                {company.membershipStatus === 'member' && (
                  <span className="inline-flex items-center gap-1.5 text-ink-900">
                    <span className="w-1.5 h-1.5 rounded-full bg-ink-900 shrink-0" />
                    GSHA Member
                  </span>
                )}
                {company.membershipStatus === 'non_member' && (
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-cream-50 border border-cream-200 text-purple-900 text-xs px-2 py-1">
                    Pending Review
                  </span>
                )}
                {company.teamSizeBand && (
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} /> {company.teamSizeBand} employees
                  </span>
                )}
                {company.foundingYear && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} /> Business Since {company.foundingYear}
                  </span>
                )}
              </div>

              {company.tagline && (
                <p className="mt-2 text-sm sm:text-lg font-medium text-purple-900/80 break-words">{company.tagline}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button onClick={() => { setContactStep(1); setShowContact(true); }} aria-label="Contact" title="Contact"
              className="btn-press inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 bg-rust-700 hover:bg-rust-600 text-sand-50 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap">
              <Mail className="w-4 h-4 shrink-0" /> <span className="hidden sm:inline">Contact</span>
            </button>
            {company.website && (
              <a href={company.website.startsWith('http')?company.website:`https://${company.website}`} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-cream-200 rounded-xl text-sm font-semibold text-purple-900 hover:bg-cream-50 transition-colors whitespace-nowrap">
                <Globe className="w-4 h-4 text-lavender-600 shrink-0" /> Website
              </a>
            )}
            {company.whatsapp && (
              <a href={`https://wa.me/${company.whatsapp.replace(/[^0-9]/g,'')}`} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-ink-900 hover:bg-ink-800 text-sand-50 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap">
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>WhatsApp</span>
              </a>
            )}
            <button onClick={() => setShowReport(true)} aria-label="Report listing" title="Report"
              className="inline-flex items-center justify-center w-9 h-9 border border-cream-200 rounded-xl text-lavender-600 hover:text-rose-600 hover:border-rose-200 transition-colors">
              <Flag className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {/* Main column */}
        <div className="space-y-5">
          {/* About */}
          <section className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
            <h2 className="text-base font-semibold text-purple-950 mb-3">About {company.name}</h2>
            <p className="text-sm text-purple-900/85 leading-relaxed whitespace-pre-line mb-5">{company.description}</p>
            <div className="grid grid-cols-1 gap-4 pt-5 border-t border-cream-100 text-sm">
              <div>
                <div className="text-xs font-medium text-lavender-600 mb-1">Languages</div>
                <div className="text-purple-900">{company.languages?.join(', ') || 'English, Urdu'}</div>
              </div>
            </div>
          </section>

          {/* Open jobs */}
          {openJobs.length > 0 && (
            <section className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
              <div className="flex items-center justify-between gap-3 mb-3">
                <h2 className="text-base font-semibold text-purple-950">Open jobs ({openJobs.length})</h2>
                <Link to="/jobs" className="text-xs font-semibold text-purple-700 hover:text-purple-600">All jobs →</Link>
              </div>
              <div className="divide-y divide-cream-100">
                {openJobs.map((job) => (
                  <Link key={job._id} to={`/jobs/${job._id}`} className="group flex items-center justify-between gap-3 py-2.5">
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-purple-950 group-hover:text-purple-700 transition-colors truncate">{job.title}</span>
                      <span className="block text-xs text-lavender-700">{jobTypeLabel(job.jobType)} · {workModeLabel(job.workMode)} · {job.location}</span>
                    </span>
                    <ArrowRight className="w-4 h-4 text-lavender-500 group-hover:text-purple-700 shrink-0 transition-colors" strokeWidth={1.5} />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Project details + social media (single row on desktop) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {(company.minProjectSize || company.hourlyRate) && (
            <section className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
              <h2 className="text-base font-semibold text-purple-950 mb-4">Project Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                {company.minProjectSize && (
                  <div>
                    <div className="text-xs font-medium text-lavender-600 mb-1">Min. Project Size</div>
                    <div className="text-purple-900">{moneyLabel(company.minProjectSize)}</div>
                  </div>
                )}
                {company.hourlyRate && (
                  <div>
                    <div className="text-xs font-medium text-lavender-600 mb-1">Avg. Hourly Rate</div>
                    <div className="text-purple-900">{moneyLabel(company.hourlyRate)}</div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Social media (only when provided) */}
          {COMPANY_SOCIALS.some(([key]) => company.socialLinks?.[key]) && (
            <section className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
              <h2 className="text-base font-semibold text-purple-950 mb-4">Social Media</h2>
              <div className="flex flex-wrap gap-2">
                {COMPANY_SOCIALS.filter(([key]) => company.socialLinks?.[key]).map(([key, label, Icon]) => (
                  <a
                    key={key}
                    href={company.socialLinks[key]}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${company.name} on ${label}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-cream-200 bg-cream-50 text-xs font-semibold text-purple-900 hover:border-lavender-400 hover:text-purple-700 transition-colors"
                  >
                    <Icon className="w-3.5 h-3.5" /> {label}
                  </a>
                ))}
              </div>
            </section>
          )}
          </div>

          {/* Services */}
          <section className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
            <h2 className="text-base font-semibold text-purple-950 mb-4">Services</h2>
            <div className="grid grid-cols-2 gap-3">
              {(company.services||[]).map((srv, idx) => (
                <div key={idx} className="p-4 border border-cream-200 rounded-xl bg-cream-50/70">
                  <div className="font-semibold text-purple-950 text-sm mb-1">{srv.name}</div>
                  {srv.description && <p className="text-xs text-lavender-700">{srv.description}</p>}
                </div>
              ))}
            </div>
          </section>

          {/* Products */}
          {(products || []).length > 0 && (
            <section className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
              <h2 className="text-base font-semibold text-purple-950 mb-4 flex items-center gap-2">
                <Package className="w-4 h-4 text-ink-900" /> Software Products
              </h2>
              <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0">
                {(products || []).map(prod => (
                  <div key={prod._id} className="shrink-0 snap-start w-[85%] sm:w-auto border border-cream-200 rounded-xl p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <h3 className="font-bold text-purple-950">{prod.name}</h3>
                        <span className="tag bg-purple-900 text-cream-50 text-[10px]">{prod.pricingModel}</span>
                      </div>
                      {prod.categoryName && <div className="text-xs text-purple-700 font-semibold mb-2">{prod.categoryName}</div>}
                      <p className="text-xs text-lavender-700 leading-relaxed mb-3">{prod.description}</p>
                    </div>
                    {prod.demoLink && (
                      <a href={prod.demoLink} target="_blank" rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-purple-800 hover:text-purple-600 transition-colors">
                        Live Demo <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Tech + Industries (each block only when it has content) */}
          {(company.technologies?.length > 0 || company.industries?.length > 0) && (
            <section className={`bg-white border border-cream-200 rounded-2xl p-6 shadow-card grid grid-cols-1 ${company.technologies?.length > 0 && company.industries?.length > 0 ? 'sm:grid-cols-2' : ''} gap-6`}>
              {company.technologies?.length > 0 && (
                <div>
                  <div className="text-xs font-medium text-lavender-600 mb-3">Technologies &amp; Stack</div>
                  <div className="flex flex-wrap gap-1.5">
                    {company.technologies.map(t => <span key={t} className="tag bg-cream-50 border border-cream-200 text-purple-900">{t}</span>)}
                  </div>
                </div>
              )}
              {company.industries?.length > 0 && (
                <div>
                  <div className="text-xs font-medium text-lavender-600 mb-3">Industries Served</div>
                  <div className="flex flex-wrap gap-1.5">
                    {company.industries.map(ind => <span key={ind} className="tag bg-sand-100 border border-sand-200 text-ink-900">{ind}</span>)}
                  </div>
                </div>
              )}
            </section>
          )}
          {company.teamMembers?.length > 0 && (() => {
            const founder =
              company.teamMembers.find((m) => /\b(ceo|chief executive|founder|co-founder|owner)\b/i.test(m.role || '')) ||
              company.teamMembers[0];
            const name = teamFullName(founder);
            const memberSocials = TEAM_SOCIALS.filter(([key]) => founder.socialLinks?.[key]);
            const founderTags = Array.isArray(founder.tags) ? founder.tags.filter(Boolean).slice(0, 5) : [];
            return (
              <section className="bg-white border border-cream-200 rounded-2xl p-5 sm:p-6 shadow-card">
                <h2 className="text-lg font-semibold text-purple-950 mb-4">Our Founder</h2>
                <Link
                  to={`/company/${company.slug}/team/${memberSlug(founder)}`}
                  className="group border border-cream-200 rounded-2xl p-5 bg-cream-50/40 flex flex-col md:flex-row md:items-center gap-5 md:gap-0 hover:border-lavender-400 hover:shadow-card transition-all"
                >
                  {/* Left column: Avatar + Identity + Socials */}
                  <div className="flex items-center gap-4 md:w-[40%] md:shrink-0 md:pr-6 md:border-r md:border-cream-200">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-purple-900 text-cream-50 font-semibold text-lg flex items-center justify-center shrink-0 overflow-hidden ring-4 ring-white shadow-sm">
                      {founder.photoUrl ? (
                        <img src={founder.photoUrl} alt={name} loading="lazy" decoding="async" className="w-full h-full object-cover object-top" />
                      ) : (
                        name.slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-purple-950 text-base sm:text-lg leading-tight truncate">{name}</div>
                      {founder.role && <div className="text-xs text-lavender-700 mt-0.5 truncate">{founder.role}</div>}
                      {(memberSocials.length > 0 || founder.favoriteProject) && (
                        <div className="flex flex-wrap items-center gap-2 mt-2.5">
                          {memberSocials.map(([key, _label, Icon]) => (
                            <span
                              key={key}
                              title={key}
                              role="link"
                              tabIndex={0}
                              onClick={(e) => { e.preventDefault(); e.stopPropagation(); window.open(founder.socialLinks[key], '_blank', 'noopener,noreferrer'); }}
                              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); window.open(founder.socialLinks[key], '_blank', 'noopener,noreferrer'); } }}
                              className="w-6 h-6 rounded-md bg-white border border-cream-200 text-rust-700 flex items-center justify-center cursor-pointer hover:bg-rust-700 hover:border-rust-700 hover:text-white transition-colors"
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </span>
                          ))}
                          {founder.favoriteProject && (
                            <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-cream-100 border border-cream-200 text-purple-900 truncate max-w-[180px]">
                              {founder.favoriteProject}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right column: Bio + Tags + View Full Profile */}
                  <div className="flex-1 min-w-0 md:pl-6 flex flex-col gap-3">
                    {founder.bio && (
                      <p className="text-sm text-purple-900/90 leading-relaxed line-clamp-3">
                        {founder.bio}
                      </p>
                    )}
                    {founderTags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {founderTags.map((tag) => (
                          <span key={tag} className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-white border border-cream-200 text-purple-900">
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="pt-2.5 border-t border-cream-200 mt-auto">
                      <span className="text-xs font-semibold text-rust-700 group-hover:underline">
                        View full profile →
                      </span>
                    </div>
                  </div>
                </Link>
              </section>
            );
          })()}

          {company.portfolio?.length > 0 && (
            <div className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
              <h2 className="text-lg font-semibold text-purple-950 mb-4">Portfolio</h2>
              <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2 md:grid md:grid-cols-2 md:overflow-visible md:pb-0">
                {company.portfolio.map((item, idx) => (
                  <div key={item.id || idx} className="shrink-0 snap-start w-[85%] md:w-auto border border-cream-200 rounded-xl p-4 bg-cream-50/40">
                    <div className="font-semibold text-purple-950">{item.title}</div>
                    {item.client && <div className="text-xs text-lavender-700 mt-0.5">Client: {item.client}</div>}
                    {item.summary && <p className="text-sm text-purple-900 mt-2">{item.summary}</p>}
                    {item.url && (
                      <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-block text-xs text-purple-700 underline mt-2">
                        View Project →
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {company.awards?.length > 0 && (
            <div className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
              <h2 className="text-lg font-semibold text-purple-950 mb-4">Awards</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {company.awards.map((aw, idx) => (
                  <div key={idx} className="border border-cream-200 rounded-xl p-4 bg-cream-50/40">
                    <div className="font-semibold text-purple-950 text-sm">{aw.title}</div>
                    <div className="text-xs text-lavender-700 mt-1">
                      {[aw.issuer, aw.year].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {company.reviews?.length > 0 && (
            <div className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
              <h2 className="text-lg font-semibold text-purple-950 mb-4">Reviews</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {company.reviews.map((rev, idx) => (
                  <div key={idx} className="border border-cream-200 rounded-xl p-4 bg-cream-50/40">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div>
                        <div className="font-semibold text-purple-950 text-sm">{rev.author || 'Verified Client'}</div>
                        {rev.role && <div className="text-xs text-lavender-700">{rev.role}</div>}
                      </div>
                      <span className="text-xs font-bold text-rust-700">{rev.rating || 5} ★</span>
                    </div>
                    <p className="text-sm text-purple-900 leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Inquiry form (modal) */}
          {showContact && createPortal(
            <div className="fixed inset-0 bg-purple-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100]" onClick={(e) => { if (e.target === e.currentTarget) setShowContact(false); }}>
            <div className="bg-white border border-cream-200 rounded-2xl max-w-lg w-full p-5 sm:p-7 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="text-lg font-semibold text-purple-950">Contact {company.name}</h2>
                <p className="text-xs text-lavender-700 mt-0.5">Delivered to the company dashboard and business email.</p>
              </div>
              <button type="button" onClick={() => setShowContact(false)} aria-label="Close contact form" className="p-1.5 rounded-lg text-lavender-600 hover:bg-cream-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            {inquiryStatus.text && (
              <div className={`p-3 rounded-xl text-xs mb-4 flex items-start gap-2 ${
                inquiryStatus.type==='success' ? 'bg-sage-50 border border-sage-200 text-sage-800' : 'bg-rose-50 border border-rose-200 text-rose-800'
              }`}>
                {inquiryStatus.type==='success' ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />}
                <span>{inquiryStatus.text}</span>
              </div>
            )}

            <form onSubmit={handleInquirySubmit} noValidate={contactStep === 1} className={`space-y-3 text-sm ${contactStep === 1 ? '[&>*:nth-child(3)]:hidden [&>*:nth-child(4)]:hidden [&>*:nth-child(5)]:hidden [&>*:nth-child(6)]:hidden [&>*:nth-child(7)]:hidden' : ''}`}>
              {[
                ['buyerName',  'Full Name',         'Your full name',       'text'],
                ['buyerEmail', 'Work Email',         'you@company.com',     'email'],
                ['buyerPhone', 'WhatsApp',           '+92 300 1234567',     'text'],
              ].map(([key, label, ph, type]) => (
                <div key={key}>
                  <label className="block text-xs font-medium text-lavender-700 mb-1">{label}</label>
                  <input type={type} required placeholder={ph} value={inquiryForm[key]}
                    onChange={e => setInquiryForm({...inquiryForm, [key]: e.target.value})}
                    className={InputCls} />
                </div>
              ))}

              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1">Subject</label>
                <input type="text" required placeholder="Project subject" value={inquiryForm.subject}
                  onChange={e => setInquiryForm({...inquiryForm, subject: e.target.value})} className={InputCls} />
              </div>
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1">Message</label>
                <textarea rows={4} required placeholder="Describe your project scope, timeline, or question…"
                  value={inquiryForm.message} onChange={e => setInquiryForm({...inquiryForm, message: e.target.value})}
                  className={InputCls} />
              </div>

              {/* CAPTCHA */}
              <div className="bg-cream-50 border border-cream-200 rounded-xl p-3">
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">
                  Spam Check: {captcha.question || '…'}
                </label>
                <input type="number" required placeholder="Answer" value={inquiryForm.captchaAnswer}
                  onChange={e => setInquiryForm({...inquiryForm, captchaAnswer: e.target.value})}
                  className="w-full border border-cream-200 rounded-lg px-3 py-2 text-sm bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500" />
              </div>

              <label className="flex items-start gap-2 text-xs text-lavender-700 cursor-pointer">
                <input type="checkbox" checked={inquiryForm.consentGiven}
                  onChange={e => setInquiryForm({...inquiryForm, consentGiven: e.target.checked})} className="mt-0.5 accent-purple-700" />
                <span>I consent to sharing my details with {company.name} per GSHA's <Link to="/page/privacy" className="text-purple-700 underline">Privacy Policy</Link>.</span>
              </label>

              <button type="submit" formNoValidate={contactStep === 1}
                onClick={(e) => {
                  if (contactStep !== 1) return;
                  e.preventDefault();
                  if (!inquiryForm.buyerName.trim() || !inquiryForm.buyerEmail.trim()) {
                    setInquiryStatus({ type: 'error', text: 'Please enter your name and email.' });
                    return;
                  }
                  setInquiryStatus({ type: '', text: '' });
                  setContactStep(2);
                }}
                disabled={submittingInquiry}
                className="w-full bg-purple-700 hover:bg-purple-600 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-60 text-sm">
                {contactStep === 1 ? 'Next' : <><Send className="w-4 h-4" /> {submittingInquiry ? 'Sending…' : 'Send Inquiry'}</>}
              </button>
              {contactStep === 2 && (
                <button type="button" onClick={() => setContactStep(1)} className="w-full text-xs font-semibold text-lavender-700 hover:text-purple-900">
                  ← Back to your details
                </button>
              )}
            </form>
            </div>
            </div>,
            document.body
          )}

      </div>

      {/* Similar Businesses */}
      {similarCompanies.length > 0 && (
        <div className="mt-10 bg-white border border-cream-200 rounded-2xl p-5 sm:p-6 shadow-card">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-semibold text-purple-950">Similar Businesses</h2>
            <Link to="/directory" className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-rust-700 hover:text-rust-800">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 no-scrollbar">
            {similarCompanies.map((sc) => (
              <div key={sc._id} className="snap-start shrink-0 w-[85%] sm:w-[calc(50%-8px)] lg:w-[calc(33.333%-11px)]">
                <CompanyCard company={sc} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Report Modal */}
      {showReport && createPortal(
        <div className={`fixed inset-0 bg-purple-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100] ${closingReport ? 'animate-backdrop-exit' : 'animate-backdrop'}`}>
          <div className={`bg-white border border-cream-200 rounded-2xl max-w-md w-full p-7 shadow-xl ${closingReport ? 'animate-modal-exit' : 'animate-modal'}`}>
            <h3 className="text-lg font-semibold text-purple-950 mb-1">Report Listing</h3>
            <p className="text-xs text-lavender-700 mb-5">Report {company.name} for impersonation, false claims, or eligibility violations.</p>
            {reportStatus && <div className="p-3 bg-sage-50 border border-sage-200 text-sage-800 text-xs rounded-xl mb-4">{reportStatus}</div>}
            <form noValidate onSubmit={handleReportSubmit} className="space-y-3 text-sm">
              <input type="text" placeholder="Your name (optional)" value={reportForm.reporterName}
                onChange={e => setReportForm({...reportForm, reporterName: e.target.value})}
                className={InputCls} />
              <div>
                <input type="email" placeholder="Your email *" value={reportForm.reporterEmail}
                  onChange={e => { setReportForm({...reportForm, reporterEmail: e.target.value}); if (reportErrors.reporterEmail) setReportErrors({...reportErrors, reporterEmail: ''}); }}
                  className={InputCls} />
                {reportErrors.reporterEmail && <p className="text-xs text-rose-600 mt-1">{reportErrors.reporterEmail}</p>}
              </div>
              <select value={reportForm.reason} onChange={e => setReportForm({...reportForm, reason: e.target.value})}
                className={InputCls}>
                <option value="impersonation">Impersonation</option>
                <option value="false_claims">False Claims</option>
                <option value="not_in_gujranwala">Not Based in Gujranwala</option>
                <option value="abuse">Abuse / Spam</option>
                <option value="other">Other</option>
              </select>
              <div>
                <textarea rows={3} placeholder="Details for the GSHA moderation team *" value={reportForm.details}
                  onChange={e => { setReportForm({...reportForm, details: e.target.value}); if (reportErrors.details) setReportErrors({...reportErrors, details: ''}); }}
                  className={InputCls} />
                {reportErrors.details && <p className="text-xs text-rose-600 mt-1">{reportErrors.details}</p>}
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={closeReportModal}
                  className="btn-press px-4 py-2 text-sm text-purple-900 hover:bg-cream-100 rounded-xl">Cancel</button>
                <button type="submit"
                  className="btn-press px-4 py-2 text-sm font-semibold bg-rose-700 text-white rounded-xl hover:bg-rose-800">Submit Report</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
