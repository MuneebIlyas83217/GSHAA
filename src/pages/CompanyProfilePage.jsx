import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useParams, Link } from 'react-router-dom';
import {
  MapPin, Globe, Phone, Mail, MessageCircle, Calendar, Users,
  Package, ExternalLink, Flag, Send, CheckCircle2, AlertTriangle, ArrowLeft
} from 'lucide-react';
import { apiFetch } from '../utils/api';
import { toast } from 'sonner';
import VerificationBadge from '../components/VerificationBadge';
import { useAuth } from '../context/useAuth';
import WhatsAppIcon from '../components/WhatsAppIcon';
import { PAGE_CONTAINER } from '../utils/layout';

export default function CompanyProfilePage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [similarCompanies, setSimilarCompanies] = useState([]);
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
    apiFetch(`/companies/${slug}`)
      .then(d => {
        setData(d);
        document.title = `${d.company.name} — GSHA Gujranwala Directory`;
        apiFetch('/companies?limit=6')
          .then(res => setSimilarCompanies((res.companies || []).filter(c => c._id !== d.company._id).slice(0, 4)))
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
      <div className="grid grid-cols-3 gap-5">
        <div className="col-span-2 space-y-5"><div className="skeleton h-40 rounded-2xl" /><div className="skeleton h-56 rounded-2xl" /></div>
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
  const primaryLocation = company.locations?.[0];
  const locationLabel = primaryLocation?.area?.trim() || primaryLocation?.city || company.city || '';
  const fullAddress = primaryLocation?.address?.trim() || [locationLabel, primaryLocation?.city || company.city].filter(Boolean).join(', ');
  const jsonLd = { '@context':'https://schema.org','@type':'Organization', name:company.name, description:company.tagline||company.description, url:company.website, email:company.email, telephone:company.phone, address:{ '@type':'PostalAddress', addressLocality:company.city||'Gujranwala', addressCountry:'PK' } };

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
      <div className="bg-white border border-cream-200 rounded-2xl p-6 sm:p-8 mb-6 shadow-card text-left">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex items-start gap-5 min-w-0 text-left">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-purple-900 text-cream-50 font-semibold text-2xl flex items-center justify-center shrink-0 overflow-hidden">
              {company.logoUrl ? (
                <img src={company.logoUrl} alt={company.name} onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'inline'; }} className="w-full h-full object-cover rounded-2xl" />
              ) : null}
              <span style={{ display: company.logoUrl ? 'none' : 'inline' }}>{company.name.slice(0,2).toUpperCase()}</span>
            </div>
            <div className="min-w-0 text-left">
              <h1 className="text-2xl sm:text-3xl font-semibold text-purple-950 mb-1.5 break-words">{company.name}</h1>
              <p className="text-lavender-700 text-sm mb-2 text-left">{company.tagline}</p>

              {/* Address — one line only (area preferred over the full street address) */}
              {locationLabel && (
                <div className="flex items-center gap-1.5 text-xs text-lavender-700 font-medium min-w-0">
                  <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                  <span className="truncate" title={fullAddress}>{locationLabel}</span>
                </div>
              )}

              {/* Verification, team and business year sit directly under the address */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2.5 text-xs text-lavender-700 font-medium">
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
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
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
            <button onClick={() => setShowReport(true)}
              className="inline-flex items-center gap-1 px-3 py-2 border border-cream-200 rounded-xl text-xs font-medium text-lavender-600 hover:text-rose-600 hover:border-rose-200 transition-colors whitespace-nowrap">
              <Flag className="w-3.5 h-3.5 shrink-0" /> Report
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-5">
          {/* About */}
          <section className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
            <h2 className="text-base font-semibold text-purple-950 mb-3">About {company.name}</h2>
            <p className="text-sm text-purple-900/85 leading-relaxed whitespace-pre-line mb-5">{company.description}</p>
            <div className="grid grid-cols-2 gap-4 pt-5 border-t border-cream-100 text-sm">
              <div>
                <div className="text-xs font-medium text-lavender-600 mb-1">Languages</div>
                <div className="text-purple-900">{company.languages?.join(', ') || 'English, Urdu'}</div>
              </div>
              <div>
                <div className="text-xs font-medium text-lavender-600 mb-1">Client Types</div>
                <div className="flex flex-wrap gap-1.5">
                  {(company.clientTypes||[]).map(ct => (
                    <span key={ct} className="tag bg-cream-50 border border-cream-200 text-purple-900">{ct}</span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Services */}
          <section className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
            <h2 className="text-base font-semibold text-purple-950 mb-4">Services</h2>
            <div className="space-y-3">
              {(company.services||[]).map((srv, idx) => (
                <div key={idx} className="p-4 border border-cream-200 rounded-xl bg-cream-50/70">
                  <div className="font-semibold text-purple-950 text-sm mb-1">{srv.name}</div>
                  {srv.description && <p className="text-xs text-lavender-700">{srv.description}</p>}
                </div>
              ))}
            </div>
          </section>

          {/* Products */}
          {products.length > 0 && (
            <section className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
              <h2 className="text-base font-semibold text-purple-950 mb-4 flex items-center gap-2">
                <Package className="w-4 h-4 text-ink-900" /> Software Products
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {products.map(prod => (
                  <div key={prod._id} className="border border-cream-200 rounded-xl p-4 flex flex-col justify-between">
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

          {/* Tech + Industries */}
          <section className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <div className="text-xs font-medium text-lavender-600 mb-3">Technologies & Stack</div>
              <div className="flex flex-wrap gap-1.5">
                {(company.technologies||[]).map(t => <span key={t} className="tag bg-cream-50 border border-cream-200 text-purple-900">{t}</span>)}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-lavender-600 mb-3">Industries Served</div>
              <div className="flex flex-wrap gap-1.5">
                {(company.industries||[]).map(ind => <span key={ind} className="tag bg-sand-100 border border-sand-200 text-ink-900">{ind}</span>)}
              </div>
            </div>
          </section>
          {company.teamMembers?.length > 0 && (
            <div className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
              <h2 className="text-lg font-semibold text-purple-950 mb-4">Meet the Team</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {company.teamMembers.map((member, idx) => {
                  const fullName = `${member.firstName || ''} ${member.lastName || ''}`.trim() || 'Team Member';
                  return (
                    <div key={idx} className="border border-cream-200 rounded-xl p-4 bg-cream-50/40 flex flex-col gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-purple-900 text-cream-50 font-semibold text-sm flex items-center justify-center shrink-0 overflow-hidden">
                          {member.photoUrl ? (
                            <img src={member.photoUrl} alt={fullName} className="w-full h-full object-cover" />
                          ) : (
                            fullName.slice(0, 2).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-purple-950 text-sm truncate">{fullName}</div>
                          {member.role && <div className="text-xs text-lavender-700 truncate">{member.role}</div>}
                        </div>
                      </div>
                      {member.bio && <p className="text-xs text-purple-900 leading-relaxed">{member.bio}</p>}
                      {member.favoriteProject && (
                        <div className="text-[11px] text-rust-700 font-medium pt-2 border-t border-cream-200">
                          Favorite project: {member.favoriteProject}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {company.portfolio?.length > 0 && (
            <div className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
              <h2 className="text-lg font-semibold text-purple-950 mb-4">Portfolio</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {company.portfolio.map((item, idx) => (
                  <div key={item.id || idx} className="border border-cream-200 rounded-xl p-4 bg-cream-50/40">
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

        {/* Sidebar */}
        <div className="space-y-5">
          {/* Inquiry form */}
          <div className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
            <h2 className="text-base font-semibold text-purple-950 mb-1">Send a Direct Inquiry</h2>
            <p className="text-xs text-lavender-700 mb-5">Delivered to {company.name}'s dashboard and business email — free for buyers.</p>

            {inquiryStatus.text && (
              <div className={`p-3 rounded-xl text-xs mb-4 flex items-start gap-2 ${
                inquiryStatus.type==='success' ? 'bg-sage-50 border border-sage-200 text-sage-800' : 'bg-rose-50 border border-rose-200 text-rose-800'
              }`}>
                {inquiryStatus.type==='success' ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />}
                <span>{inquiryStatus.text}</span>
              </div>
            )}

            <form onSubmit={handleInquirySubmit} className="space-y-3 text-sm">
              {[
                ['buyerName',  'Full Name',         'Your full name',       'text'],
                ['buyerEmail', 'Work Email',         'you@company.com',     'email'],
                ['buyerPhone', 'Phone / WhatsApp',  '+44-...',             'text'],
              ].map(([key, label, ph, type]) => (
                <div key={key}>
                  <label className="block text-xs font-medium text-lavender-700 mb-1">{label}</label>
                  <input type={type} required placeholder={ph} value={inquiryForm[key]}
                    onChange={e => setInquiryForm({...inquiryForm, [key]: e.target.value})}
                    className={InputCls} />
                </div>
              ))}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-lavender-700 mb-1">Country</label>
                  <input type="text" required placeholder="Country" value={inquiryForm.buyerCountry}
                    onChange={e => setInquiryForm({...inquiryForm, buyerCountry: e.target.value})} className={InputCls} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-lavender-700 mb-1">Contact Via</label>
                  <select value={inquiryForm.preferredContactMethod}
                    onChange={e => setInquiryForm({...inquiryForm, preferredContactMethod: e.target.value})}
                    className={InputCls}>
                    <option value="email">Email</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="phone">Phone</option>
                  </select>
                </div>
              </div>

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

              <button type="submit" disabled={submittingInquiry}
                className="w-full bg-purple-700 hover:bg-purple-600 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-60 text-sm">
                <Send className="w-4 h-4" /> {submittingInquiry ? 'Sending…' : 'Send Inquiry'}
              </button>
            </form>
          </div>

          {/* Contact */}
          <div className="bg-white border border-cream-200 rounded-2xl p-5 shadow-card text-sm space-y-2.5">
            <div className="text-xs font-medium text-lavender-600 mb-2">Contact Details</div>
            {company.email && <div className="flex items-center gap-2 text-purple-900"><Mail className="w-4 h-4 text-lavender-600 shrink-0" />{company.email}</div>}
            {company.phone && <div className="flex items-center gap-2 text-purple-900"><Phone className="w-4 h-4 text-lavender-600 shrink-0" />{company.phone}</div>}
          </div>
        </div>
      </div>

      {/* Similar Businesses */}
      <div className="mt-10 space-y-8">
        {similarCompanies.length > 0 && (
          <div className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
            <h2 className="text-lg font-semibold text-purple-950 mb-4">Similar Businesses</h2>
            <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 sm:grid sm:grid-cols-2 lg:grid-cols-3 no-scrollbar">
              {similarCompanies.map((sc) => (
                <Link
                  key={sc._id}
                  to={`/companies/${sc.slug}`}
                  className="min-w-[85%] sm:min-w-0 snap-start border border-cream-200 rounded-2xl p-5 hover:border-purple-300 hover:shadow-sm transition-all flex flex-col gap-3 bg-cream-50/30"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-purple-900 text-cream-50 font-semibold text-sm flex items-center justify-center shrink-0 overflow-hidden">
                      {sc.logoUrl ? (
                        <img src={sc.logoUrl} alt={sc.name} className="w-full h-full object-cover" />
                      ) : (
                        sc.name.slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-purple-950 text-base truncate">{sc.name}</div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-lavender-700 mt-0.5">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          {sc.locations?.[0]?.area ? `${sc.locations[0].area}, ` : ''}{sc.city || 'Gujranwala'}
                        </span>
                        {sc.teamSizeBand && (
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 shrink-0" />
                            {sc.teamSizeBand}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <VerificationBadge level={sc.verificationLevel} linkable={false} />

                  <p className="text-xs text-lavender-800 line-clamp-2 leading-relaxed">
                    {sc.tagline || sc.description}
                  </p>

                  {sc.services?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {sc.services.slice(0, 3).map((srv, idx) => (
                        <span key={idx} className="text-[11px] bg-white border border-cream-200 text-purple-900 px-2 py-0.5 rounded-md font-medium">
                          {srv.name}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="pt-2.5 mt-auto border-t border-cream-200 text-xs font-semibold text-rust-700">
                    View profile →
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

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
