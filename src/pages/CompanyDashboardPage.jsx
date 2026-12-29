import React, { useEffect, useState } from 'react';
import {
  Building2, Inbox, ShieldCheck, Package, Settings, Upload, Download, AlertTriangle, CheckCircle2, Trash2, Image as ImageIcon, BarChart3, Briefcase, Award, Copy, ChevronRight, ChevronDown, UserPlus, Camera, Star, Pencil, ExternalLink, Plus
} from 'lucide-react';
import { apiFetch, getToken, apiUrl } from '../utils/api';
import { toast } from 'sonner';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import VerificationBadge from '../components/VerificationBadge';
import { PAGE_CONTAINER } from '../utils/layout';
import { compressImage, isOversizedDataUrl } from '../utils/image';
import PasswordSettings from '../components/PasswordSettings';
import LanguageMultiSelect from '../components/LanguageMultiSelect';
import CompanyVerificationPanel from '../components/CompanyVerificationPanel';
import {
  SELECTION_LIMITS,
  SERVICE_GROUPS,
  INDUSTRY_DOMAINS,
  TECHNOLOGY_GROUPS,
  toSlug
} from '../utils/taxonomyCatalog';
import {
  JOB_CATEGORIES, JOB_TYPE_OPTIONS, WORK_MODE_OPTIONS, EXPERIENCE_OPTIONS,
  JOB_STATUS_LABELS, JOB_STATUS_CLS, APPLICATION_STATUS_OPTIONS, APPLICATION_STATUS_CLS,
  applicationStatusLabel, jobTypeLabel
} from '../utils/jobs';

/* ─── Shared styled primitives ─── */
const Card = ({ children, className = '', ...props }) => (
  <div {...props} className={`bg-white border border-cream-200 rounded-2xl shadow-card ${className}`}>{children}</div>
);

const SectionTitle = ({ children }) => (
  <div className="text-xs font-medium text-purple-700 mb-1">{children}</div>
);

const Btn = ({ children, onClick, type = 'button', variant = 'primary', disabled, className = '' }) => {
  const base = 'btn-press inline-flex items-center justify-center gap-1.5 font-semibold text-sm px-4 py-2 rounded-xl disabled:opacity-40';
  const variants = {
    primary:  'bg-purple-700 hover:bg-purple-600 text-white',
    dark:     'bg-purple-950 hover:bg-purple-900 text-cream-50',
    lavender: 'bg-lavender-200 hover:bg-lavender-300 text-purple-950',
    sage:     'bg-sage-600 hover:bg-sage-700 text-white',
    ghost:    'bg-cream-50 hover:bg-cream-100 text-purple-900 border border-cream-200',
    danger:   'bg-rose-700 hover:bg-rose-800 text-white',
  };
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`${base} ${variants[variant]} ${className}`}>
      {children}
    </button>
  );
};

const InputCls = 'w-full border border-cream-200 rounded-xl px-3.5 py-2.5 text-sm bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500 focus:border-transparent placeholder-lavender-400';

export default function CompanyDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('profile');
  const [company, setCompany] = useState(null);
  const [products, setProducts] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [reports, setReports] = useState([]);
  const [verifyStatus, setVerifyStatus] = useState(null);
  const [taxonomy, setTaxonomy] = useState({ serviceCategories: [], productCategories: [], technologies: [], industries: [] });
  const [msg, setMsgState] = useState({ type: '', text: '' });

  function setMsg(next) {
    setMsgState(next);
    if (next?.text) {
      if (next.type === 'success') toast.success(next.text);
      else if (next.type === 'error') toast.error(next.text);
      else toast(next.text);
    }
  }

  const [newProd, setNewProd] = useState({ name: '', description: '', categoryName: '', pricingModel: 'Subscription', demoLink: '' });
  const [docType, setDocType] = useState('ntn');
  const [docNumber, setDocNumber] = useState('');
  const [docFile, setDocFile] = useState(null);
  const [noteInputs, setNoteInputs] = useState({});
  const [notifPrefs, setNotifPrefs] = useState(user?.notificationPrefs || { emailOnInquiry: true, emailOnModeration: true, weeklyDigest: false });
  const [onboardingSkipped, setOnboardingSkipped] = useState(() => localStorage.getItem('gsha_onboarding_skipped') === 'true');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [customTech, setCustomTech] = useState('');
  const [customIndustry, setCustomIndustry] = useState('');
  const [customCategory, setCustomCategory] = useState('');
  const [newPortfolio, setNewPortfolio] = useState({ title: '', client: '', summary: '', url: '' });
  const [editingMemberIdx, setEditingMemberIdx] = useState(null);
  const [memberTagInput, setMemberTagInput] = useState('');
  const [logoBroken, setLogoBroken] = useState(false);
  const [jobs, setJobs] = useState([]);
  const [jobForm, setJobForm] = useState(null);
  const [jobApplicants, setJobApplicants] = useState(null);
  const [jobBusy, setJobBusy] = useState(false);
  const [applicantNote, setApplicantNote] = useState({});
  const [openNavGroups, setOpenNavGroups] = useState({ Workspace: true });
  const toggleNavGroup = (label) => {
    setOpenNavGroups((prev) => ({ ...prev, [label]: !prev[prev] }));
  };

  async function loadAll() {
    try {
      const [prof, inq, ver, rep, tax, myJobs] = await Promise.all([
        apiFetch('/companies/me/profile'),
        apiFetch('/inquiries/me'),
        apiFetch('/verification/me'),
        apiFetch('/reports/my-company'),
        apiFetch('/taxonomy'),
        apiFetch('/jobs/me')
      ]);
      setCompany(prof.company);
      setProducts(prof.products || []);
      setInquiries(inq.inquiries || []);
      setVerifications(ver.records || []);
      setReports(rep.reports || []);
      setTaxonomy(tax);
      setJobs(myJobs.jobs || []);
      if (prof.company?._id) {
        apiFetch(`/verification/status/${prof.company._id}`)
          .then((res) => setVerifyStatus(res.verification || null))
          .catch(() => {});
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  useEffect(() => {
    document.title = 'Dashboard — Gujranwala Software House Association';
    loadAll();
  }, []);

  async function saveProfile(e) {
    e.preventDefault(); setMsg({ type: '', text: '' });
    try {
      // Keep inline team photos small so the company document stays lightweight.
      const members = company.teamMembers || [];
      let changed = false;
      const nextMembers = [];
      for (const member of members) {
        if (isOversizedDataUrl(member.photoUrl)) {
          try {
            const small = await compressImage(member.photoUrl);
            if (small !== member.photoUrl) {
              nextMembers.push({ ...member, photoUrl: small });
              changed = true;
              continue;
            }
          } catch { /* keep the original if it cannot be decoded */ }
        }
        nextMembers.push(member);
      }
      const payload = changed ? { ...company, teamMembers: nextMembers } : company;
      const res = await apiFetch('/companies/me/profile', { method: 'PUT', body: JSON.stringify(payload) });
      setCompany(res.company);
      setMsg({ type: 'success', text: res.message });
    } catch (err) { setMsg({ type: 'error', text: err.message }); }
  }

  async function reloadJobs() {
    try {
      const d = await apiFetch('/jobs/me');
      setJobs(d.jobs || []);
    } catch (err) { setMsg({ type: 'error', text: err.message }); }
  }

  function openJobForm(job = null) {
    setJobApplicants(null);
    setJobForm(job ? {
      _id: job._id,
      title: job.title || '',
      category: job.category || 'Software Development',
      jobType: job.jobType || 'full_time',
      workMode: job.workMode || 'on_site',
      experienceLevel: job.experienceLevel || 'mid',
      location: job.location || 'Gujranwala',
      salaryMin: job.salaryMin ?? '',
      salaryMax: job.salaryMax ?? '',
      description: job.description || '',
      skills: (job.skills || []).join(', '),
      deadline: job.deadline ? new Date(job.deadline).toISOString().slice(0, 10) : ''
    } : {
      title: '', category: 'Software Development', jobType: 'full_time', workMode: 'on_site',
      experienceLevel: 'mid', location: 'Gujranwala', salaryMin: '', salaryMax: '',
      description: '', skills: '', deadline: ''
    });
  }

  async function submitJob(e) {
    e.preventDefault();
    setJobBusy(true);
    try {
      const payload = {
        ...jobForm,
        salaryMin: jobForm.salaryMin === '' ? null : Number(jobForm.salaryMin),
        salaryMax: jobForm.salaryMax === '' ? null : Number(jobForm.salaryMax),
        skills: jobForm.skills.split(',').map((s) => s.trim()).filter(Boolean),
        deadline: jobForm.deadline
      };
      const isEdit = Boolean(jobForm._id);
      const res = isEdit
        ? await apiFetch(`/jobs/${jobForm._id}`, { method: 'PUT', body: JSON.stringify(payload) })
        : await apiFetch('/jobs', { method: 'POST', body: JSON.stringify(payload) });
      setMsg({ type: 'success', text: res.message });
      setJobForm(null);
      reloadJobs();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setJobBusy(false);
    }
  }

  async function closeJob(job) {
    if (!window.confirm(`Close "${job.title}"? It stops accepting applications immediately.`)) return;
    try {
      const res = await apiFetch(`/jobs/${job._id}/close`, { method: 'POST' });
      setMsg({ type: 'success', text: res.message });
      reloadJobs();
    } catch (err) { setMsg({ type: 'error', text: err.message }); }
  }

  async function renewJob(job) {
    try {
      const res = await apiFetch(`/jobs/${job._id}/renew`, { method: 'POST' });
      setMsg({ type: 'success', text: res.message });
      reloadJobs();
    } catch (err) { setMsg({ type: 'error', text: err.message }); }
  }

  async function viewApplicants(job) {
    try {
      const d = await apiFetch(`/jobs/${job._id}/applicants`);
      setJobApplicants(d);
      setApplicantNote({});
      setJobForm(null);
    } catch (err) { setMsg({ type: 'error', text: err.message }); }
  }

  async function updateApplicant(applicationId, updates) {
    try {
      const res = await apiFetch(`/jobs/applications/${applicationId}`, { method: 'PATCH', body: JSON.stringify(updates) });
      setJobApplicants((prev) => prev
        ? { ...prev, applications: prev.applications.map((a) => (a._id === applicationId ? { ...a, ...res.application } : a)) }
        : prev);
      setMsg({ type: 'success', text: 'Applicant updated.' });
    } catch (err) { setMsg({ type: 'error', text: err.message }); }
  }

  async function downloadCv(application) {
    try {
      const res = await fetch(apiUrl(`/jobs/applications/${application._id}/cv`), { headers: { Authorization: `Bearer ${getToken()}` } });
      if (!res.ok) throw new Error('CV could not be downloaded.');
      const blob = await res.blob();
      window.open(URL.createObjectURL(blob), '_blank');
    } catch (err) { setMsg({ type: 'error', text: err.message }); }
  }

  async function uploadLogoImage(e) {    const file = e.target.files?.[0];
    if (!file) return;
    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Only PNG, JPG, or WEBP images are allowed.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Logo image must be 2 MB or smaller.');
      return;
    }
    setMsg({ type: '', text: '' });
    try {
      // Downscale first: the logo is stored inline with the company record.
      const dataUrl = await compressImage(file, { maxDimension: 512, quality: 0.85 });
      const blob = await (await fetch(dataUrl)).blob();
      const fd = new FormData();
      fd.append('logo', new File([blob], 'logo.jpg', { type: blob.type }));
      const res = await apiFetch('/companies/me/logo', { method: 'POST', body: fd });
      setLogoBroken(false);
      setCompany(res.company);
      setMsg({ type: 'success', text: 'Company logo uploaded and saved.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  async function removeLogoImage() {
    setMsg({ type: '', text: '' });
    try {
      const res = await apiFetch('/companies/me/logo', { method: 'DELETE' });
      setLogoBroken(false);
      setCompany(res.company);
      setMsg({ type: 'success', text: 'Company logo removed.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  async function addProduct(e) {
    e.preventDefault();
    if (!newProd.name?.trim()) {
      setMsg({ type: 'error', text: 'Product name is required.' });
      return;
    }
    try {
      const res = await apiFetch('/companies/me/products', { method: 'POST', body: JSON.stringify(newProd) });
      setProducts([...products, res.product]);
      setNewProd({ name: '', description: '', categoryName: '', pricingModel: 'Subscription', demoLink: '' });
      setMsg({ type: 'success', text: 'Product added.' });
    } catch (err) { setMsg({ type: 'error', text: err.message }); }
  }

  async function deleteProduct(id) {
    await apiFetch(`/companies/me/products/${id}`, { method: 'DELETE' });
    setProducts(products.filter(p => p._id !== id));
    toast('Product removed.');
  }

  async function updateInquiry(id, status, noteText = '') {
    const res = await apiFetch(`/inquiries/me/${id}`, { method: 'PATCH', body: JSON.stringify({ status, noteText }) });
    setInquiries(inquiries.map(i => i._id === id ? res.inquiry : i));
    if (noteText) setNoteInputs({ ...noteInputs, [id]: '' });
    toast.success(noteText ? 'Internal note added.' : `Inquiry marked as ${status}.`);
  }

  async function uploadVerification(e) {
    e.preventDefault();
    if (!docFile) {
      setMsg({ type: 'error', text: 'Please select a verification document file to upload.' });
      return;
    }
    const fd = new FormData();
    fd.append('document', docFile);
    fd.append('documentType', docType);
    fd.append('documentNumber', docNumber);
    try {
      const res = await apiFetch('/verification/submit', { method: 'POST', body: fd });
      setVerifications([res.record, ...verifications]);
      setDocNumber(''); setDocFile(null);
      setMsg({ type: 'success', text: 'Verification document submitted to GSHA review queue.' });
    } catch (err) { setMsg({ type: 'error', text: err.message }); }
  }

  async function submitAppeal(reportId, appealText) {
    const res = await apiFetch(`/reports/${reportId}/appeal`, { method: 'POST', body: JSON.stringify({ appealText }) });
    setReports(reports.map(r => r._id === reportId ? res.report : r));
    setMsg({ type: 'success', text: 'Appeal submitted for governance review.' });
  }

  async function saveNotifPrefs() {
    await apiFetch('/auth/notifications', { method: 'PUT', body: JSON.stringify(notifPrefs) });
    setMsg({ type: 'success', text: 'Notification preferences saved.' });
  }

  async function exportMyData() {
    const res = await fetch(apiUrl('/auth/export-data'), { headers: { Authorization: `Bearer ${getToken()}` } });
    const blob = await res.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'gsha-company-data.json'; a.click();
    toast.success('Exported company data (JSON).');
  }

  async function requestDeletion() {
    const res = await apiFetch('/auth/request-deletion', { method: 'POST', body: JSON.stringify({ reason: 'Company dashboard request' }) });
    setMsg({ type: 'success', text: res.message });
  }

  if (!user?.companyId) return (
    <div className="max-w-lg mx-auto px-4 py-16 text-center animate-fadein">
      <Card className="p-8">
        <Building2 className="w-10 h-10 text-ink-900 mx-auto mb-3" strokeWidth={1.5} />
        <h1 className="text-xl font-semibold text-purple-950 mb-2">Company Account Required</h1>
        <p className="text-sm text-lavender-700">
          Sign in with a company account to manage your software house profile, products, and inquiries.
        </p>
      </Card>
    </div>
  );

  if (!company) return (
    <div className="max-w-6xl mx-auto p-10">
      <div className="space-y-4"><div className="skeleton h-20 rounded-2xl" /><div className="skeleton h-64 rounded-2xl" /></div>
    </div>
  );

  const statusColors = {
    approved: 'text-sage-700',
    pending_review: 'text-purple-800',
    more_info_requested: 'text-amber-700',
    rejected: 'text-rose-700',
    suspended: 'text-rose-800',
    draft: 'text-lavender-700',
  };

  const tabs = [
    { id: 'profile',      label: 'Profile Editor',       Icon: Building2 },
    { id: 'products',     label: `Products (${products.length})`, Icon: Package },
    { id: 'inquiries',    label: `Inquiries (${inquiries.length})`, Icon: Inbox },
    { id: 'jobs',         label: `Jobs (${jobs.length})`, Icon: Briefcase },
    { id: 'verification', label: 'Verification',          Icon: ShieldCheck },
    { id: 'analytics',    label: 'Analytics',             Icon: BarChart3 },
    { id: 'portfolio',    label: 'Portfolio',             Icon: Briefcase },
    { id: 'badges',       label: 'Badges & Widgets',      Icon: Award },
    { id: 'settings',     label: 'Settings & Privacy',    Icon: Settings },
  ];

  const profileTasks = [
    { id: 'phone',    label: 'Phone',     done: Boolean(company.phone?.trim()) },
    { id: 'website',  label: 'Website',   done: Boolean(company.website?.trim()) },
    { id: 'tagline',  label: 'Tagline',   done: Boolean(company.tagline?.trim()) },
    { id: 'logo',     label: 'Logo',      done: Boolean(company.logoUrl?.trim()) },
    { id: 'services', label: 'Services',  done: Boolean(company.services?.length > 0) },
    { id: 'teamSize', label: 'Team size', done: Boolean(company.teamSizeBand?.trim()) },
    { id: 'foundingYear', label: 'Business since', done: Boolean(company.foundingYear) },
    { id: 'location', label: 'Location',  done: Boolean(company.locations?.[0]?.address || company.locations?.[0]?.area || company.city?.trim()), target: 'sec-locations' },
  ];
  const completedTasks = profileTasks.filter(t => t.done).length;
  const profilePercent = Math.round((completedTasks / profileTasks.length) * 100);

  function skipOnboarding() {
    localStorage.setItem('gsha_onboarding_skipped', 'true');
    setOnboardingSkipped(true);
  }

  function resumeOnboarding() {
    localStorage.removeItem('gsha_onboarding_skipped');
    setOnboardingSkipped(false);
    setTab('profile');
  }

  return (
    <div className="min-h-screen bg-cream-50">
      {/* Standalone app bar (the public header/footer are hidden on this route) */}
      <div className="bg-ink-900 text-sand-50">
        <div className={`${PAGE_CONTAINER} flex flex-wrap items-center justify-between gap-3 py-3`}>
          <Link to="/" className="flex items-center min-w-0" aria-label="Gujranwala Software House Association">
            <img src="/gsha-logo-footer.png" alt="Gujranwala Software House Association" className="h-8 w-auto object-contain object-left" />
          </Link>
          <div className="flex items-center gap-3 min-w-0">
            <span className="hidden sm:inline text-xs text-sand-200/70 truncate max-w-[16rem]">{company.name}</span>
            <Link
              to={`/company/${company.slug}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 text-sand-100 hover:bg-white/5 whitespace-nowrap text-xs font-semibold"
            >
              View public site <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

    <div className={`${PAGE_CONTAINER} py-8 animate-fadein`}>
      {/* Page header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <SectionTitle>Dashboard</SectionTitle>
          <h1 className="text-2xl font-semibold text-purple-950">{company.name}</h1>
          <div className="flex flex-wrap items-center gap-3 mt-2 text-xs font-medium">
            <span className={`px-2.5 py-0.5 rounded-full bg-cream-100 border border-cream-200 capitalize ${statusColors[company.listingStatus] || 'text-purple-800'}`}>
              {company.listingStatus === 'pending_review' ? 'Pending review' : company.listingStatus.replace(/_/g, ' ')}
            </span>
            <VerificationBadge level={company.verificationLevel} />
            {company.membershipStatus === 'non_member' ? (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">Pending Review</span>
            ) : (
              <span className="text-lavender-700 capitalize">
                Membership: {String(company.membershipStatus || 'member').replace(/_/g, ' ')}
              </span>
            )}
          </div>
          <div className="mt-3 w-full max-w-xs">
            <div className="flex items-center justify-between text-[11px] font-medium text-lavender-700 mb-1">
              <span>Profile completion</span>
              <span className="tabular-nums">{profilePercent}%</span>
            </div>
            <div
              className="flex gap-1"
              role="progressbar"
              aria-label="Profile completion"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={profilePercent}
            >
              {profileTasks.map((task) => (
                <div
                  key={task.id}
                  title={`${task.label}: ${task.done ? 'completed' : 'not completed'}`}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${task.done ? 'bg-rust-700' : 'bg-cream-200'}`}
                />
              ))}
            </div>
          </div>
        </div>
        {onboardingSkipped && completedTasks < profileTasks.length && (
          <Btn variant="ghost" onClick={resumeOnboarding} className="text-xs">
            Resume profile setup ({completedTasks}/{profileTasks.length})
          </Btn>
        )}
      </div>

      {/* Post-signup Complete your profile checklist */}
      {!onboardingSkipped && completedTasks < profileTasks.length && (
        <Card className="p-5 sm:p-6 mb-6 border-purple-200 bg-gradient-to-br from-white to-cream-50">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-semibold text-purple-950">Complete your profile</h2>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  {company.listingStatus === 'pending_review' ? 'Pending review' : company.listingStatus.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="text-xs text-lavender-700 mt-1">
                Finish these details so buyers can discover and contact your software house ({completedTasks} of {profileTasks.length} completed · {profilePercent}%).
              </p>
            </div>
            <button
              type="button"
              onClick={skipOnboarding}
              className="text-xs font-semibold text-lavender-700 hover:text-purple-900 underline underline-offset-2"
            >
              Skip for now
            </button>
          </div>

          <div className="w-full h-2 bg-cream-200 rounded-full overflow-hidden mb-4">
            <div
              className="h-full bg-purple-700 rounded-full transition-all duration-300"
              style={{ width: `${profilePercent}%` }}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {profileTasks.map(task => (
              <button
                key={task.id}
                type="button"
                onClick={() => {
                  setTab('profile');
                  if (task.target) {
                    setTimeout(() => document.getElementById(task.target)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
                  }
                }}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium text-left transition-colors ${
                  task.done
                    ? 'bg-sage-50 border-sage-200 text-sage-800'
                    : 'bg-white border-cream-200 text-purple-900 hover:border-purple-300'
                }`}
              >
                <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${task.done ? 'text-sage-600' : 'text-lavender-400'}`} />
                <span className="truncate">{task.label}</span>
              </button>
            ))}
          </div>
        </Card>
      )}

      {/* Missing Verification Required Banner */}
      {(() => {
        const phoneVerified = Boolean(verifyStatus?.phoneVerification?.verified);
        const locationVerified = verifyStatus?.modules?.location?.status === 'pass';
        const hasDocs = verifications.length > 0 || verifyStatus?.modules?.registration?.status === 'pass';
        const missingItems = [];
        if (!phoneVerified) missingItems.push('Phone number OTP verification (+92)');
        if (!locationVerified) missingItems.push('Office area & city confirmation');
        if (!company.website?.trim()) missingItems.push('Company website URL');
        if (verifyStatus?.aiAnalysis?.missingDetails?.length > 0) {
          for (const d of verifyStatus.aiAnalysis.missingDetails) {
            if (!missingItems.includes(d)) missingItems.push(d);
          }
        }
        const goToPhoneOtp = () => {
          const qs = company.phone ? `?phone=${encodeURIComponent(company.phone)}` : '';
          navigate(`/verify-phone${qs}`);
        };
        if (company.verificationStatus === 'verified' || missingItems.length === 0) return null;
        return (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5 mb-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-amber-950">
                    Missing Verification Information Required
                  </h3>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Complete these items to strengthen your verification score and qualify for automatic listing approval.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {!phoneVerified && (
                  <button
                    type="button"
                    onClick={goToPhoneOtp}
                    className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rust-700 hover:bg-rust-800 text-white text-xs font-semibold"
                  >
                    Verify your phone number
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setTab('verification')}
                  className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-amber-300 hover:bg-amber-100/60 text-amber-950 text-xs font-semibold"
                >
                  Open Verification Tab
                </button>
              </div>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-amber-900 pt-1">
              {missingItems.slice(0, 6).map((item, idx) => (
                <li key={idx} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-600 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      })()}

      {/* Pending edits alert */}
      {company.hasPendingEdits && (
        <div className="bg-lavender-100 border border-lavender-300 text-purple-900 rounded-xl p-4 mb-5 flex items-center gap-3 text-sm">
          <AlertTriangle className="w-5 h-5 text-purple-700 shrink-0" />
          <span>You have material profile edits awaiting moderator approval. Your approved listing remains live in the meantime.</span>
        </div>
      )}

      {/* Status message */}
      {msg.text && (
        <div className={`p-4 rounded-xl text-sm mb-5 flex items-center gap-2.5 border ${
          msg.type === 'success' ? 'bg-sage-50 text-sage-800 border-sage-200' : 'bg-rose-50 text-rose-800 border-rose-200'
        }`}>
          {msg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
          {msg.text}
        </div>
      )}

      {/* Mobile tab navigation: the sidebar is desktop-only */}
      <div className="lg:hidden sticky top-0 z-30 -mx-4 sm:-mx-6 px-4 sm:px-6 py-2.5 mb-4 bg-cream-50/95 backdrop-blur border-b border-cream-200">
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {tabs.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                aria-current={active ? 'page' : undefined}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-ink-900 text-sand-50 border-ink-900 shadow-sm'
                    : 'bg-white text-purple-950 border-cream-200 hover:border-lavender-400'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-sand-50' : 'text-sage-600'}`} />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Top Summary Card Grid (matching Admin Dashboard layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-6">
        <div className="lg:col-span-2 bg-white border border-cream-200 rounded-2xl p-5 shadow-card flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-lavender-700">
              <span className={`w-2 h-2 rounded-full shrink-0 ${company.verificationStatus === 'verified' ? 'bg-sage-600' : 'bg-rust-600'}`} />
              <span>{company.verificationStatus === 'verified' ? 'Verification complete' : 'Profile & verification progress'}</span>
            </div>
            <div className="flex flex-wrap items-baseline gap-2.5 mt-2">
              <span className="text-3xl font-bold text-purple-950 tabular-nums leading-none">
                {verifyStatus?.score ?? company.verificationScore ?? 0}%
              </span>
              <span className="text-xs text-lavender-700">
                verification · {profilePercent}% profile complete
              </span>
            </div>
            <div className="flex flex-wrap gap-2 mt-3.5">
              {[
                { label: 'Profile', count: `${completedTasks}/${profileTasks.length}`, onClick: () => setTab('profile'), active: completedTasks < profileTasks.length },
                { label: 'Products', count: products.length, onClick: () => setTab('products'), active: false },
                { label: 'Inquiries', count: inquiries.length, onClick: () => setTab('inquiries'), active: inquiries.length > 0 },
                { label: 'Jobs', count: jobs.length, onClick: () => setTab('jobs'), active: false },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={chip.onClick}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
                    chip.active
                      ? 'border-rust-500/70 bg-rust-50/50 text-purple-950 hover:bg-rust-50'
                      : 'border-cream-200 bg-cream-50/50 text-lavender-700 hover:border-lavender-300 hover:text-purple-950'
                  }`}
                >
                  <span>{chip.label}</span>
                  <span className="font-semibold tabular-nums text-rust-700">{chip.count}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab(company.verificationStatus === 'verified' ? 'profile' : 'verification')}
              className="btn-press inline-flex items-center justify-center px-4 py-2 rounded-xl bg-rust-700 hover:bg-rust-600 text-white text-xs font-semibold transition-colors"
            >
              {company.verificationStatus === 'verified' ? 'Edit profile' : 'Complete verification'}
            </button>
            {company.slug && (
              <Link
                to={`/company/${company.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-cream-200 hover:bg-cream-50 text-purple-950 text-xs font-semibold transition-colors"
              >
                View public page <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setTab('inquiries')}
          className="text-left bg-white border border-cream-200 rounded-2xl p-5 shadow-card hover:border-rust-500/60 transition-colors flex flex-col justify-between"
        >
          <div>
            <div className="text-xs font-medium text-lavender-700">Buyer inquiries</div>
            <div className="text-3xl font-bold text-purple-950 mt-2 tabular-nums">{inquiries.length}</div>
          </div>
          <div className="text-xs text-lavender-600 mt-4">Direct leads received</div>
        </button>

        <button
          type="button"
          onClick={() => setTab('analytics')}
          className="text-left bg-white border border-cream-200 rounded-2xl p-5 shadow-card hover:border-rust-500/60 transition-colors flex flex-col justify-between"
        >
          <div>
            <div className="text-xs font-medium text-lavender-700">Listing status</div>
            <div className="text-xl font-bold text-purple-950 mt-2 capitalize">
              {String(company.listingStatus || 'pending_review').replace(/_/g, ' ')}
            </div>
          </div>
          <div className="text-xs text-lavender-600 mt-4 tabular-nums">
            {company.viewsCount ?? 0} profile view{(company.viewsCount ?? 0) === 1 ? '' : 's'}
          </div>
        </button>
      </div>

      {/* Sidebar + Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="hidden lg:block lg:col-span-3 lg:sticky lg:top-6">
          <Card className="p-3 space-y-2">
            {[
              {
                label: 'Workspace',
                items: [
                  { id: 'profile', label: 'Profile Editor', Icon: Building2 },
                  { id: 'verification', label: 'Verification', Icon: ShieldCheck },
                  { id: 'inquiries', label: 'Inquiries', Icon: Inbox, count: inquiries.length },
                  { id: 'jobs', label: 'Jobs', Icon: Briefcase, count: jobs.length },
                ]
              },
              {
                label: 'Showcase & Insights',
                items: [
                  { id: 'products', label: 'Products', Icon: Package, count: products.length },
                  { id: 'portfolio', label: 'Portfolio', Icon: Briefcase },
                  { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
                  { id: 'badges', label: 'Badges & Widgets', Icon: Award },
                ]
              }
            ].map((group) => {
              const hasActive = group.items.some((item) => tab === item.id);
              const isOpen = Boolean(openNavGroups[group.label]) || hasActive;
              return (
                <div key={group.label}>
                  <button
                    type="button"
                    onClick={() => toggleNavGroup(group.label)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[11px] font-semibold uppercase tracking-wider text-lavender-700 hover:bg-cream-50 hover:text-purple-950 transition-colors"
                  >
                    <span className="truncate">{group.label}</span>
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="space-y-0.5 mt-0.5 pl-1">
                      {group.items.map(({ id, label, Icon, count }) => {
                        const active = tab === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setTab(id)}
                            className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-colors text-left ${
                              active
                                ? 'bg-ink-900 text-sand-50 shadow-sm'
                                : 'text-purple-950 hover:bg-cream-50'
                            }`}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-sand-50' : 'text-rust-700'}`} />
                              <span className="truncate">{label}</span>
                            </span>
                            {typeof count === 'number' && count > 0 && (
                              <span className={`min-w-[1.25rem] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center tabular-nums ${
                                active ? 'bg-white/20 text-sand-50' : 'bg-cream-100 text-purple-900'
                              }`}>
                                {count}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {(() => {
              const doneSections = [
                { id: 'sec-company-info', label: 'Company Information', done: Boolean(company.name && company.tagline) },
                { id: 'sec-team', label: 'About The Team', done: Boolean(company.teamSizeBand || company.teamMembers?.length) },
                { id: 'sec-project-client', label: 'Project & Client', done: Boolean(company.minProjectSize || company.hourlyRate) },
                { id: 'sec-locations', label: 'Locations', done: Boolean(company.locations?.[0]?.address || company.locations?.[0]?.area || company.city) },
                { id: 'sec-project-client', label: 'Social Media', done: Boolean(company.socialLinks?.linkedin || company.socialLinks?.facebook) },
                { id: 'sec-services', label: 'Service Lines', done: Boolean(company.services?.length) },
                { id: 'sec-industries', label: 'Industries', done: Boolean(company.industries?.length) },
              ].filter((sec) => sec.done);
              if (!doneSections.length) return null;
              const isOpen = Boolean(openNavGroups.ProfileSections);
              return (
                <div className="pt-2 border-t border-cream-200">
                  <button
                    type="button"
                    onClick={() => toggleNavGroup('ProfileSections')}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[11px] font-semibold uppercase tracking-wider text-lavender-700 hover:bg-cream-50 hover:text-purple-950 transition-colors"
                  >
                    <span className="truncate">Profile Sections</span>
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="space-y-0.5 mt-0.5 pl-1">
                      {doneSections.map((sec) => (
                        <button
                          key={sec.label}
                          type="button"
                          onClick={() => {
                            setTab('profile');
                            setTimeout(() => {
                              document.getElementById(sec.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }, 60);
                          }}
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-purple-950 hover:bg-cream-50 transition-colors text-left"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-sage-600" />
                            <span className="truncate">{sec.label}</span>
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 shrink-0 text-lavender-400" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="pt-2 border-t border-cream-200">
              <button
                type="button"
                onClick={() => setTab('settings')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors text-left ${
                  tab === 'settings' ? 'bg-ink-900 text-sand-50 shadow-sm' : 'text-purple-950 hover:bg-cream-50'
                }`}
              >
                <Settings className={`w-4 h-4 shrink-0 ${tab === 'settings' ? 'text-sand-50' : 'text-rust-700'}`} />
                <span>Settings</span>
              </button>
            </div>

            <Link
              to="/profile"
              title="Open account profile"
              className="flex items-center gap-2.5 px-2.5 py-2.5 mt-1 border-t border-cream-200 rounded-xl hover:bg-cream-50 transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-rust-700 text-white font-bold text-xs flex items-center justify-center shrink-0 overflow-hidden">
                {company.logoUrl ? (
                  <img src={company.logoUrl} alt={company.name} className="w-full h-full object-cover" />
                ) : (
                  (user?.name || company.name || 'C').charAt(0).toUpperCase()
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-purple-950 truncate">{user?.name || company.name}</div>
                <div className="text-[11px] text-lavender-600 truncate">Account profile</div>
              </div>
            </Link>
          </Card>
        </aside>

        <div className="lg:col-span-9 min-w-0">

      {/* ── TAB: PROFILE ── */}
      {tab === 'profile' && (
        <>
        <form onSubmit={saveProfile} className="space-y-5">
          <Card className="p-6 max-w-2xl">
            <h2 className="font-semibold text-purple-950 mb-4">Company Logo</h2>
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <label className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-purple-900 text-cream-50 font-semibold text-xl flex items-center justify-center shrink-0 overflow-hidden border-2 border-cream-200 cursor-pointer group">
                {company.logoUrl && !logoBroken ? (
                  <img src={company.logoUrl} alt={company.name} onError={() => setLogoBroken(true)} className="w-full h-full object-cover" />
                ) : (
                  company.name.slice(0, 2).toUpperCase()
                )}
                {/* Only one camera icon on hover, removed the bottom circle */}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Camera className="w-5 h-5 text-white" />
                </div>
                <input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={uploadLogoImage} className="hidden" />
              </label>
              <div className="flex-1 space-y-2">
                <p className="text-xs text-lavender-700">
                  Click the logo to upload a new image (PNG, JPG, or WEBP, max 2 MB).
                </p>
                {company.logoUrl && logoBroken && (
                  <p className="text-xs font-semibold text-rose-700">
                    The saved logo could not be loaded. Please upload it again.
                  </p>
                )}
                {company.logoUrl && (
                  <button
                    type="button"
                    onClick={removeLogoImage}
                    className="text-xs font-semibold text-rose-700 hover:text-rose-800 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 transition-colors"
                  >
                    Remove Logo
                  </button>
                )}
              </div>
            </div>
          </Card>

          <Card id="sec-company-info" className="p-6 scroll-mt-24">
            <h2 className="font-semibold text-purple-950 mb-5">Key details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              {[['name','Company Name'],['tagline','Tagline'],['website','Website URL'],['phone','Phone'],['whatsapp','WhatsApp (digits + country code)']].map(([key, label]) => (
                <div key={key}>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="block text-xs font-medium text-lavender-700">{label}</label>
                    {key === 'phone' && (
                      verifyStatus?.phoneVerification?.verified ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sage-800 bg-sage-50 border border-sage-200 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3" /> Verified
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => navigate(`/verify-phone${company.phone ? `?phone=${encodeURIComponent(company.phone)}` : ''}`)}
                          className="text-[11px] font-semibold text-rust-700 hover:text-rust-800 underline underline-offset-2"
                        >
                          Verify your phone number
                        </button>
                      )
                    )}
                  </div>
                  <input type="text" className={InputCls} value={company[key] || ''}
                    onChange={e => setCompany({ ...company, [key]: e.target.value })} maxLength={key === 'tagline' ? 120 : undefined} />
                  {key === 'phone' && !verifyStatus?.phoneVerification?.verified && (
                    <div className="flex items-center justify-between gap-2 mt-1.5">
                      <span className="text-[11px] text-amber-800">Phone OTP not verified yet.</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/verify-phone${company.phone ? `?phone=${encodeURIComponent(company.phone)}` : ''}`)}
                        className="btn-press inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rust-700 hover:bg-rust-800 text-white text-[11px] font-semibold shrink-0"
                      >
                        Send OTP
                      </button>
                    </div>
                  )}
                  {key === 'tagline' && (
                    <div className="flex items-center justify-between text-[11px] text-lavender-500 mt-1">
                      <span>Maximum 120 characters</span>
                      <span className="tabular-nums">{(company.tagline || '').length}/120</span>
                    </div>
                  )}
                </div>
              ))}
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">CEO Name *</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  placeholder="e.g. Muhammad Ali"
                  className={InputCls}
                  value={company.ceoName || ''}
                  onChange={e => setCompany({ ...company, ceoName: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Team Size Band</label>
                <select className={InputCls} value={company.teamSizeBand}
                  onChange={e => setCompany({ ...company, teamSizeBand: e.target.value })}>
                  {['1-10','11-50','51-200','201-500','500+'].map(b => <option key={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Business Since (Year)</label>
                <input
                  type="number"
                  min={1980}
                  max={2030}
                  inputMode="numeric"
                  placeholder="e.g. 2017"
                  className={InputCls}
                  value={company.foundingYear || ''}
                  onChange={e => {
                    const value = e.target.value;
                    setCompany({ ...company, foundingYear: value === '' ? null : Number(value) });
                  }}
                />
              </div>
              <div id="sec-locations" className="scroll-mt-24">
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Gujranwala Area *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Satellite Town, Model Town, GT Road"
                  className={InputCls}
                  value={company.locations?.[0]?.area || ''}
                  onChange={e => {
                    const first = { ...(company.locations?.[0] || { city: 'Gujranwala', isPrimary: true }), area: e.target.value };
                    setCompany({ ...company, locations: [first, ...(company.locations?.slice(1) || [])] });
                  }}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Gujranwala Office Address *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Suite 12, IT Plaza, GT Road, Gujranwala"
                  className={InputCls}
                  value={company.locations?.[0]?.address || ''}
                  onChange={e => {
                    const first = { ...(company.locations?.[0] || { city: 'Gujranwala', isPrimary: true }), address: e.target.value };
                    setCompany({ ...company, locations: [first, ...(company.locations?.slice(1) || [])] });
                  }}
                />
              </div>
            </div>
            <div className="mt-4">
              <label className="block text-xs font-medium text-lavender-700 mb-1.5">Languages</label>
              <LanguageMultiSelect
                value={company.languages || []}
                onChange={(languages) => setCompany({ ...company, languages })}
              />
            </div>
            <div className="mt-4">
              <label className="block text-xs font-medium text-lavender-700 mb-1.5">Description</label>
              <textarea rows={4} className={InputCls} value={company.description || ''}
                onChange={e => setCompany({ ...company, description: e.target.value })} />
            </div>
          </Card>

          <Card id="sec-services" className="p-6 scroll-mt-24 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-semibold text-purple-950">Services Offered</h2>
                <p className="text-xs text-lavender-700 mt-0.5">
                  Select up to {SELECTION_LIMITS.services} services and mark 1 as your <strong>Primary</strong> service.
                </p>
              </div>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border tabular-nums ${
                (company.services?.length || 0) >= SELECTION_LIMITS.services
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-cream-50 text-purple-950 border-cream-200'
              }`}>
                {company.services?.length || 0} / {SELECTION_LIMITS.services} selected
              </span>
            </div>

            {(company.services || []).length > 0 && (
              <div className="p-3.5 rounded-xl bg-cream-50 border border-cream-200 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-lavender-700">
                  Selected Services (click star to set Primary)
                </div>
                <div className="flex flex-wrap gap-2">
                  {(company.services || []).map((svc, idx) => {
                    const isPrimary = Boolean(svc.isPrimary) || (idx === 0 && !(company.services || []).some((s) => s.isPrimary));
                    return (
                      <div
                        key={svc.slug || svc.name}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${
                          isPrimary
                            ? 'bg-rust-700 text-white border-rust-700'
                            : 'bg-white text-purple-950 border-cream-200'
                        }`}
                      >
                        <button
                          type="button"
                          title={isPrimary ? 'Primary service' : 'Set as primary service'}
                          onClick={() => {
                            const next = (company.services || []).map((item, i) => ({ ...item, isPrimary: i === idx }));
                            setCompany({ ...company, services: next });
                          }}
                          className="inline-flex items-center gap-1"
                        >
                          <Star className={`w-3.5 h-3.5 ${isPrimary ? 'fill-white text-white' : 'text-lavender-400 hover:text-amber-500'}`} />
                          <span>{svc.name}</span>
                          {isPrimary && <span className="text-[10px] uppercase tracking-wide opacity-90">· Primary</span>}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-4">
              {(taxonomy.serviceGroups || SERVICE_GROUPS).map((group) => (
                <div key={group.name}>
                  <div className="text-xs font-semibold text-purple-900 mb-2">{group.name}</div>
                  <div className="flex flex-wrap gap-2">
                    {group.items.map((name) => {
                      const slug = toSlug(name);
                      const existing = (company.services || []).find((s) => s.slug === slug || s.name === name);
                      const active = Boolean(existing);
                      const atLimit = !active && (company.services?.length || 0) >= SELECTION_LIMITS.services;
                      return (
                        <button
                          type="button"
                          key={name}
                          disabled={atLimit}
                          onClick={() => {
                            if (active) {
                              let next = (company.services || []).filter((s) => s.slug !== slug && s.name !== name);
                              if (next.length > 0 && !next.some((s) => s.isPrimary)) {
                                next = next.map((s, i) => ({ ...s, isPrimary: i === 0 }));
                              }
                              setCompany({ ...company, services: next });
                            } else {
                              if ((company.services?.length || 0) >= SELECTION_LIMITS.services) {
                                toast.error(`You can select up to ${SELECTION_LIMITS.services} services.`);
                                return;
                              }
                              const matchedCat = (taxonomy.serviceCategories || []).find((c) => c.slug === slug || c.name === name);
                              const next = [
                                ...(company.services || []),
                                {
                                  categoryId: matchedCat?._id,
                                  name,
                                  slug,
                                  isPrimary: (company.services?.length || 0) === 0
                                }
                              ];
                              setCompany({ ...company, services: next });
                            }
                          }}
                          className={`tag border transition-colors ${
                            active
                              ? 'bg-rust-700 text-sand-50 border-rust-700 shadow-sm'
                              : atLimit
                                ? 'bg-cream-50 text-lavender-400 border-cream-200 cursor-not-allowed opacity-60'
                                : 'bg-white text-purple-900 border-cream-200 hover:border-lavender-400'
                          }`}
                        >
                          {name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-semibold text-purple-950">Technology Stack</h2>
                <p className="text-xs text-lavender-700 mt-0.5">
                  Pick up to {SELECTION_LIMITS.technologies} core technologies and tools.
                </p>
              </div>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border tabular-nums ${
                (company.technologies?.length || 0) >= SELECTION_LIMITS.technologies
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-cream-50 text-purple-950 border-cream-200'
              }`}>
                {company.technologies?.length || 0} / {SELECTION_LIMITS.technologies} selected
              </span>
            </div>

            <div className="space-y-4">
              {(taxonomy.technologyGroups || TECHNOLOGY_GROUPS).map((group) => (
                <div key={group.name}>
                  <div className="text-xs font-semibold text-purple-900 mb-2">{group.name}</div>
                  <div className="flex flex-wrap gap-2">
                    {group.items.map((tech) => {
                      const active = company.technologies?.includes(tech);
                      const atLimit = !active && (company.technologies?.length || 0) >= SELECTION_LIMITS.technologies;
                      return (
                        <button
                          type="button"
                          key={tech}
                          disabled={atLimit}
                          onClick={() => {
                            if (active) {
                              setCompany({ ...company, technologies: company.technologies.filter((t) => t !== tech) });
                            } else {
                              if ((company.technologies?.length || 0) >= SELECTION_LIMITS.technologies) {
                                toast.error(`You can select up to ${SELECTION_LIMITS.technologies} core technologies.`);
                                return;
                              }
                              setCompany({ ...company, technologies: [...(company.technologies || []), tech] });
                            }
                          }}
                          className={`tag border transition-colors ${
                            active
                              ? 'bg-rust-700 text-sand-50 border-rust-700 shadow-sm'
                              : atLimit
                                ? 'bg-cream-50 text-lavender-400 border-cream-200 cursor-not-allowed opacity-60'
                                : 'bg-white text-purple-900 border-cream-200 hover:border-lavender-400'
                          }`}
                        >
                          {tech}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-2 border-t border-cream-200">
              <input
                type="text"
                placeholder="Add custom technology…"
                value={customTech}
                onChange={(e) => setCustomTech(e.target.value)}
                className={InputCls}
              />
              <Btn
                variant="ghost"
                disabled={(company.technologies?.length || 0) >= SELECTION_LIMITS.technologies}
                onClick={() => {
                  const val = customTech.trim();
                  if (!val) return;
                  if ((company.technologies?.length || 0) >= SELECTION_LIMITS.technologies) {
                    toast.error(`You can select up to ${SELECTION_LIMITS.technologies} core technologies.`);
                    return;
                  }
                  if (!company.technologies?.includes(val)) {
                    setCompany({ ...company, technologies: [...(company.technologies || []), val] });
                  }
                  setCustomTech('');
                }}
              >
                Add
              </Btn>
            </div>
          </Card>

          <Card id="sec-industries" className="p-6 scroll-mt-24 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-semibold text-purple-950">Industry Domains (Verticals)</h2>
                <p className="text-xs text-lavender-700 mt-0.5">
                  Pick up to {SELECTION_LIMITS.industries} primary industry verticals.
                </p>
              </div>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border tabular-nums ${
                (company.industries?.length || 0) >= SELECTION_LIMITS.industries
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-cream-50 text-purple-950 border-cream-200'
              }`}>
                {company.industries?.length || 0} / {SELECTION_LIMITS.industries} selected
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {(taxonomy.industries?.length ? taxonomy.industries : INDUSTRY_DOMAINS).map((ind) => {
                const active = company.industries?.includes(ind);
                const atLimit = !active && (company.industries?.length || 0) >= SELECTION_LIMITS.industries;
                return (
                  <button
                    type="button"
                    key={ind}
                    disabled={atLimit}
                    onClick={() => {
                      if (active) {
                        setCompany({ ...company, industries: company.industries.filter((i) => i !== ind) });
                      } else {
                        if ((company.industries?.length || 0) >= SELECTION_LIMITS.industries) {
                          toast.error(`You can select up to ${SELECTION_LIMITS.industries} industry domains.`);
                          return;
                        }
                        setCompany({ ...company, industries: [...(company.industries || []), ind] });
                      }
                    }}
                    className={`tag border transition-colors ${
                      active
                        ? 'bg-rust-700 text-sand-50 border-rust-700 shadow-sm'
                        : atLimit
                          ? 'bg-cream-50 text-lavender-400 border-cream-200 cursor-not-allowed opacity-60'
                          : 'bg-white text-ink-900 border-cream-200 hover:border-ink-400'
                    }`}
                  >
                    {ind}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2 pt-2 border-t border-cream-200">
              <input
                type="text"
                placeholder="Add custom industry…"
                value={customIndustry}
                onChange={(e) => setCustomIndustry(e.target.value)}
                className={InputCls}
              />
              <Btn
                variant="ghost"
                disabled={(company.industries?.length || 0) >= SELECTION_LIMITS.industries}
                onClick={() => {
                  const val = customIndustry.trim();
                  if (!val) return;
                  if ((company.industries?.length || 0) >= SELECTION_LIMITS.industries) {
                    toast.error(`You can select up to ${SELECTION_LIMITS.industries} industry domains.`);
                    return;
                  }
                  if (!taxonomy.industries.includes(val)) {
                    setTaxonomy((prev) => ({ ...prev, industries: [...prev.industries, val] }));
                  }
                  if (!company.industries?.includes(val)) {
                    setCompany({ ...company, industries: [...(company.industries || []), val] });
                  }
                  setCustomIndustry('');
                }}
              >
                Add
              </Btn>
            </div>
          </Card>

          <Card id="sec-project-client" className="p-6 scroll-mt-24">
            <h2 className="font-semibold text-purple-950 mb-4">Project & Client, Social Media & Tracking</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Min. Project Size</label>
                <input
                  type="text"
                  placeholder="e.g. $5,000+"
                  className={InputCls}
                  value={company.minProjectSize || ''}
                  onChange={(e) => setCompany({ ...company, minProjectSize: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Avg. Hourly Rate</label>
                <input
                  type="text"
                  placeholder="e.g. $25 - $49 / hr"
                  className={InputCls}
                  value={company.hourlyRate || ''}
                  onChange={(e) => setCompany({ ...company, hourlyRate: e.target.value })}
                />
              </div>
              {[
                ['linkedin', 'LinkedIn URL', 'https://linkedin.com/company/...'],
                ['facebook', 'Facebook URL', 'https://facebook.com/...'],
                ['twitter', 'X URL', 'https://x.com/...'],
                ['github', 'GitHub URL', 'https://github.com/...'],
                ['instagram', 'Instagram URL', 'https://instagram.com/...'],
              ].map(([key, label, placeholder]) => (
                <div key={key}>
                  <label className="block text-xs font-medium text-lavender-700 mb-1.5">{label}</label>
                  <input
                    type="url"
                    placeholder={placeholder}
                    className={InputCls}
                    value={company.socialLinks?.[key] || ''}
                    onChange={(e) => setCompany({ ...company, socialLinks: { ...(company.socialLinks || {}), [key]: e.target.value } })}
                  />
                </div>
              ))}
              {/* <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Customized URL / UTM Tracking</label>
                <input
                  type="text"
                  placeholder="e.g. ?utm_source=gsha"
                  className={InputCls}
                  value={company.utmTracking || ''}
                  onChange={(e) => setCompany({ ...company, utmTracking: e.target.value })}
                />
              </div> */}
              {/* <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Diversity Recognitions</label>
                <input
                  type="text"
                  placeholder="e.g. Women-owned, Youth-led"
                  className={InputCls}
                  value={company.diversityRecognition || ''}
                  onChange={(e) => setCompany({ ...company, diversityRecognition: e.target.value })}
                />
              </div> */}
            </div>
          </Card>

          {/* Meet the Team (up to 10 members) */}
          <Card id="sec-team" className="p-6 scroll-mt-24">
            <div className="flex items-start justify-between gap-4 mb-1">
              <h2 className="font-semibold text-purple-950">Meet the Team</h2>
              <span className="text-xs text-lavender-600">Optional</span>
            </div>
            <p className="text-xs text-lavender-700 mb-4">
              Add up to 10 team members to feature on your company profile.
            </p>

            <div className="space-y-4">
              {(company.teamMembers || []).length === 0 ? (
                <p className="text-sm text-lavender-700">No team members added yet.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {(company.teamMembers || []).map((member, idx) => {
                    const fullName = `${member.firstName || ''} ${member.lastName || ''}`.trim() || `Team Member ${idx + 1}`;
                    const initials = `${(member.firstName || fullName)[0] || 'T'}${(member.lastName || '')[0] || ''}`.toUpperCase();
                    const isEditing = editingMemberIdx === idx;
                    return (
                      <div
                        key={idx}
                        className={`border rounded-xl p-4 bg-white flex flex-col items-center text-center gap-3 ${isEditing ? 'border-purple-400 ring-2 ring-purple-100' : 'border-cream-200'}`}
                      >
                        <div className="w-20 h-20 rounded-full overflow-hidden bg-lavender-100 text-purple-900 font-semibold flex items-center justify-center shrink-0">
                          {member.photoUrl ? (
                            <img src={member.photoUrl} alt={fullName} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-lg">{initials}</span>
                          )}
                        </div>
                        <div className="min-w-0 w-full">
                          <div className="font-semibold text-sm text-purple-950 truncate">{fullName}</div>
                          <div className="text-xs text-lavender-700 mt-0.5 truncate">{member.role || 'Role not set'}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditingMemberIdx(isEditing ? null : idx)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-800 border border-cream-200 rounded-lg px-3 py-1.5 hover:bg-cream-50"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Edit
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {editingMemberIdx != null && (company.teamMembers || [])[editingMemberIdx] && (() => {
                const idx = editingMemberIdx;
                const member = company.teamMembers[idx];
                const fullName = `${member.firstName || ''} ${member.lastName || ''}`.trim() || `Team Member ${idx + 1}`;
                const bioText = member.bio || '';
                const updateMember = (patch) => {
                  const next = (company.teamMembers || []).map((m, i) => (i === idx ? { ...m, ...patch } : m));
                  setCompany({ ...company, teamMembers: next });
                };
                const addMemberTag = () => {
                  const value = memberTagInput.trim();
                  if (!value) return;
                  const current = member.tags || [];
                  if (current.length >= 10) { toast.error('Up to 10 tags are allowed.'); return; }
                  if (!current.includes(value)) updateMember({ tags: [...current, value] });
                  setMemberTagInput('');
                };
                const removeMember = () => {
                  const next = (company.teamMembers || []).filter((_, i) => i !== idx);
                  setCompany({ ...company, teamMembers: next });
                  setEditingMemberIdx(null);
                };
                const handlePhotoChange = (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
                  if (!allowedTypes.includes(file.type)) {
                    toast.error('Only PNG, JPG, or WEBP images are allowed.');
                    return;
                  }
                  if (file.size > 2 * 1024 * 1024) {
                    toast.error('Team member photo must be 2 MB or smaller.');
                    return;
                  }
                  const reader = new FileReader();
                  reader.onload = async () => {
                    const raw = String(reader.result || '');
                    try {
                      updateMember({ photoUrl: await compressImage(raw) });
                    } catch {
                      toast.error('That image could not be read. Please use a PNG, JPG or WEBP under 2 MB.');
                    }
                  };
                  reader.readAsDataURL(file);
                };

                return (
                  <div className="border border-cream-200 rounded-xl p-4 sm:p-5 bg-cream-50/40 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-semibold text-sm text-purple-950">Edit {fullName}</div>
                      <button
                        type="button"
                        onClick={() => setEditingMemberIdx(null)}
                        className="text-xs font-semibold text-purple-700 hover:text-purple-800"
                      >
                        Done
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      <div>
                        <label className="block text-xs font-medium text-lavender-700 mb-1">First Name</label>
                        <input
                          type="text"
                          placeholder="First Name"
                          className={InputCls}
                          value={member.firstName || ''}
                          onChange={(e) => updateMember({ firstName: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-lavender-700 mb-1">Last Name</label>
                        <input
                          type="text"
                          placeholder="Last Name"
                          className={InputCls}
                          value={member.lastName || ''}
                          onChange={(e) => updateMember({ lastName: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-lavender-700 mb-1">Role</label>
                        <input
                          type="text"
                          placeholder="e.g. Founder & QA Consultant"
                          className={InputCls}
                          value={member.role || ''}
                          onChange={(e) => updateMember({ role: e.target.value })}
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-medium text-lavender-700">Favorite Project</label>
                          <span className="text-[11px] text-lavender-600">Optional</span>
                        </div>
                        <select
                          className={InputCls}
                          value={member.favoriteProject || ''}
                          onChange={(e) => updateMember({ favoriteProject: e.target.value })}
                        >
                          <option value="">Select a Value</option>
                          {(company.portfolio || []).map((p, pIdx) => (
                            <option key={p.id || pIdx} value={p.title}>{p.title}</option>
                          ))}
                          {products.map((p) => (
                            <option key={p._id} value={p.name}>{p.name}</option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-medium text-lavender-700">Social links</label>
                          <span className="text-[11px] text-lavender-600">Optional</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {[
                            ['linkedin', 'LinkedIn'],
                            ['facebook', 'Facebook'],
                            ['twitter', 'X'],
                            ['github', 'GitHub'],
                            ['instagram', 'Instagram'],
                            ['website', 'Website'],
                          ].map(([key, label]) => (
                            <input
                              key={key}
                              type="url"
                              placeholder={`${label} URL`}
                              className={InputCls}
                              value={member.socialLinks?.[key] || ''}
                              onChange={(e) => updateMember({ socialLinks: { ...(member.socialLinks || {}), [key]: e.target.value } })}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
                      <div className="flex flex-col items-center justify-center">
                        <label className="relative w-24 h-24 rounded-full bg-purple-900 text-cream-50 font-semibold text-xl flex items-center justify-center shrink-0 overflow-hidden border-2 border-cream-200 cursor-pointer group">
                          {member.photoUrl ? (
                            <img src={member.photoUrl} alt={fullName} className="w-full h-full object-cover" />
                          ) : (
                            (member.firstName || fullName).slice(0, 2).toUpperCase()
                          )}
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Camera className="w-6 h-6 text-white" />
                          </div>
                          <span className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-ink-900 text-white border-2 border-white flex items-center justify-center shadow-sm">
                            <Camera className="w-3.5 h-3.5" />
                          </span>
                          <input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={handlePhotoChange} className="hidden" />
                        </label>
                        {member.photoUrl && (
                          <button
                            type="button"
                            onClick={() => updateMember({ photoUrl: '' })}
                            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:text-rose-800"
                          >
                            <Trash2 className="w-3 h-3" /> Remove
                          </button>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-medium text-lavender-700">Team Member Bio</label>
                          <span className="text-[11px] text-lavender-600 tabular-nums">{bioText.length}/250</span>
                        </div>
                        <textarea
                          rows={4}
                          maxLength={250}
                          placeholder="Short bio about this team member's background and expertise…"
                          className={InputCls}
                          value={bioText}
                          onChange={(e) => updateMember({ bio: e.target.value.slice(0, 250) })}
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-medium text-lavender-700">Long Bio (shown on the full profile page)</label>
                          <span className="text-[11px] text-lavender-600 tabular-nums">{(member.longBio || '').length}/2000</span>
                        </div>
                        <textarea
                          rows={6}
                          maxLength={2000}
                          placeholder="Full biography, experience, certifications…"
                          className={InputCls}
                          value={member.longBio || ''}
                          onChange={(e) => updateMember({ longBio: e.target.value.slice(0, 2000) })}
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-medium text-lavender-700">Expertise Tags</label>
                          <span className="text-[11px] text-lavender-600 tabular-nums">{(member.tags || []).length}/10</span>
                        </div>
                        {(member.tags || []).length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mb-2">
                            {(member.tags || []).map((tagText) => (
                              <span key={tagText} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cream-50 border border-cream-200 text-xs font-medium text-purple-900">
                                {tagText}
                                <button
                                  type="button"
                                  aria-label={`Remove ${tagText}`}
                                  onClick={() => updateMember({ tags: member.tags.filter((t) => t !== tagText) })}
                                  className="text-lavender-600 hover:text-rose-600"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                        <div className="flex gap-2">
                          <input
                            type="text"
                            maxLength={40}
                            className={InputCls}
                            placeholder="e.g. Manual testing"
                            value={memberTagInput}
                            onChange={(e) => setMemberTagInput(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addMemberTag(); } }}
                          />
                          <button type="button" onClick={addMemberTag} className="btn-press shrink-0 inline-flex items-center gap-1 px-3.5 rounded-xl border border-cream-200 bg-cream-50 text-sm font-semibold text-purple-900 hover:bg-cream-100">
                            <Plus className="w-3.5 h-3.5" /> Add
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-cream-200">
                      <label className="flex items-center gap-2.5 text-xs font-medium text-purple-950 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(member.featured)}
                          onChange={(e) => updateMember({ featured: e.target.checked })}
                          className="accent-purple-700 w-4 h-4"
                        />
                        <span>Feature in &apos;Overview by&apos; at the top of company profile</span>
                      </label>
                      <button
                        type="button"
                        onClick={removeMember}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:text-rose-800"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                );
              })()}

              {(company.teamMembers || []).length < 10 && (
                <button
                  type="button"
                  onClick={() => {
                    const next = [
                      ...(company.teamMembers || []),
                      { firstName: '', lastName: '', role: '', favoriteProject: '', photoUrl: '', bio: '', featured: false }
                    ];
                    setCompany({ ...company, teamMembers: next });
                    setEditingMemberIdx(next.length - 1);
                  }}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-purple-700 hover:text-purple-800 py-1"
                >
                  <UserPlus className="w-4 h-4" /> Add a Team Member
                </button>
              )}
            </div>
          </Card>

          {/* Awards & Client Reviews */}
          <Card className="p-6 space-y-5">
            <div>
              <h2 className="font-semibold text-purple-950 mb-1">Awards &amp; Recognitions</h2>
              <p className="text-xs text-lavender-700 mb-3">Add industry awards or certifications to display on your company profile.</p>
              <div className="space-y-2.5">
                {(company.awards || []).map((aw, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Award Title"
                      className={InputCls}
                      value={aw.title || ''}
                      onChange={(e) => {
                        const next = (company.awards || []).map((a, i) => (i === idx ? { ...a, title: e.target.value } : a));
                        setCompany({ ...company, awards: next });
                      }}
                    />
                    <input
                      type="text"
                      placeholder="Issuer (e.g. Clutch, PSEB)"
                      className={InputCls}
                      value={aw.issuer || ''}
                      onChange={(e) => {
                        const next = (company.awards || []).map((a, i) => (i === idx ? { ...a, issuer: e.target.value } : a));
                        setCompany({ ...company, awards: next });
                      }}
                    />
                    <input
                      type="text"
                      placeholder="Year"
                      className={InputCls}
                      value={aw.year || ''}
                      onChange={(e) => {
                        const next = (company.awards || []).map((a, i) => (i === idx ? { ...a, year: e.target.value } : a));
                        setCompany({ ...company, awards: next });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setCompany({ ...company, awards: (company.awards || []).filter((_, i) => i !== idx) })}
                      className="text-xs font-semibold text-rose-700 hover:text-rose-800 text-left sm:text-center"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setCompany({ ...company, awards: [...(company.awards || []), { title: '', issuer: '', year: '' }] })}
                  className="text-xs font-semibold text-purple-700 hover:text-purple-800"
                >
                  + Add Award
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-cream-200">
              <h2 className="font-semibold text-purple-950 mb-1">Client Reviews</h2>
              <p className="text-xs text-lavender-700 mb-3">Add verified client testimonials to showcase on your company profile.</p>
              <div className="space-y-3">
                {(company.reviews || []).map((rev, idx) => (
                  <div key={idx} className="border border-cream-200 rounded-xl p-3 space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        placeholder="Client Name"
                        className={InputCls}
                        value={rev.author || ''}
                        onChange={(e) => {
                          const next = (company.reviews || []).map((r, i) => (i === idx ? { ...r, author: e.target.value } : r));
                          setCompany({ ...company, reviews: next });
                        }}
                      />
                      <input
                        type="text"
                        placeholder="Role / Company"
                        className={InputCls}
                        value={rev.role || ''}
                        onChange={(e) => {
                          const next = (company.reviews || []).map((r, i) => (i === idx ? { ...r, role: e.target.value } : r));
                          setCompany({ ...company, reviews: next });
                        }}
                      />
                      <select
                        className={InputCls}
                        value={rev.rating || 5}
                        onChange={(e) => {
                          const next = (company.reviews || []).map((r, i) => (i === idx ? { ...r, rating: Number(e.target.value) } : r));
                          setCompany({ ...company, reviews: next });
                        }}
                      >
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>{n} Stars</option>
                        ))}
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Client review…"
                      className={InputCls}
                      value={rev.comment || ''}
                      onChange={(e) => {
                        const next = (company.reviews || []).map((r, i) => (i === idx ? { ...r, comment: e.target.value } : r));
                        setCompany({ ...company, reviews: next });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setCompany({ ...company, reviews: (company.reviews || []).filter((_, i) => i !== idx) })}
                      className="text-xs font-semibold text-rose-700 hover:text-rose-800"
                    >
                      Remove Review
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setCompany({ ...company, reviews: [...(company.reviews || []), { author: '', role: '', rating: 5, comment: '' }] })}
                  className="text-xs font-semibold text-purple-700 hover:text-purple-800"
                >
                  + Add Review
                </button>
              </div>
            </div>
          </Card>

          <Btn type="submit" variant="primary">Save Profile Changes</Btn>
        </form>

        <PasswordSettings className="mt-5" />
        </>
      )}

      {/* ── TAB: PRODUCTS ── */}
      {tab === 'products' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form noValidate onSubmit={addProduct} className="space-y-3">
            <Card className="p-5">
              <h2 className="font-semibold text-purple-950 mb-4 text-sm">Add Software Product</h2>
              {[['name','Product Name *','text',true],['demoLink','Demo URL','text',false]].map(([key,ph,type,req]) => (
                <div key={key} className="mb-3">
                  <input type={type} required={req} placeholder={ph} className={InputCls} value={newProd[key]}
                    onChange={e => setNewProd({...newProd,[key]:e.target.value})} />
                </div>
              ))}
              <select className={`${InputCls} mb-3`} value={newProd.categoryName}
                onChange={e => setNewProd({...newProd,categoryName:e.target.value})}>
                <option value="">Select Category</option>
                {taxonomy.productCategories.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
                <option value="__custom__">+ Add custom category…</option>
              </select>
              {newProd.categoryName === '__custom__' && (
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    placeholder="Enter new category name"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    className={InputCls}
                  />
                  <Btn
                    variant="ghost"
                    onClick={() => {
                      const val = customCategory.trim();
                      if (!val) return;
                      setTaxonomy((prev) => ({
                        ...prev,
                        productCategories: [...prev.productCategories, { _id: `custom-${Date.now()}`, name: val }],
                      }));
                      setNewProd({ ...newProd, categoryName: val });
                      setCustomCategory('');
                    }}
                  >
                    Add
                  </Btn>
                </div>
              )}
              <select className={`${InputCls} mb-3`} value={newProd.pricingModel}
                onChange={e => setNewProd({...newProd,pricingModel:e.target.value})}>
                {['Free','Freemium','Subscription','One-time','Custom'].map(m => <option key={m}>{m}</option>)}
              </select>
              <textarea rows={3} required placeholder="Product description *" className={`${InputCls} mb-4`}
                value={newProd.description} onChange={e => setNewProd({...newProd,description:e.target.value})} />
              <Btn type="submit" variant="primary" className="w-full">Add Product</Btn>
            </Card>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {products.length === 0 && (
              <Card className="p-10 text-center">
                <Package className="w-8 h-8 text-lavender-300 mx-auto mb-3" />
                <p className="text-sm text-lavender-700">No products listed yet.</p>
              </Card>
            )}
            {products.map(p => (
              <Card key={p._id} className="p-4 flex items-start justify-between gap-4">
                <div>
                  <div className="font-bold text-purple-950 flex items-center gap-2">
                    {p.name}
                    <span className="tag bg-cream-50 border border-cream-200 text-ink-900 text-[10px]">{p.pricingModel}</span>
                  </div>
                  {p.categoryName && <div className="text-xs text-purple-700 font-semibold mt-0.5 mb-1">{p.categoryName}</div>}
                  <p className="text-sm text-lavender-700 leading-relaxed">{p.description}</p>
                </div>
                <button onClick={() => deleteProduct(p._id)} className="text-lavender-400 hover:text-rose-600 transition-colors p-1 shrink-0">
                  <Trash2 className="w-4 h-4" />
                </button>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* ── TAB: INQUIRIES ── */}
      {tab === 'inquiries' && (
        <div className="space-y-4">
          {inquiries.length === 0 && (
            <Card className="p-12 text-center">
              <Inbox className="w-8 h-8 text-lavender-300 mx-auto mb-3" />
              <p className="text-sm text-lavender-700">No inquiries received yet.</p>
            </Card>
          )}
          {inquiries.map(inq => (
            <Card key={inq._id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                <div>
                  <h3 className="font-bold text-purple-950">{inq.subject}</h3>
                  <div className="text-xs text-lavender-700 mt-0.5">
                    <strong>{inq.buyerName}</strong> ({inq.buyerCountry}) · {inq.buyerEmail} · {inq.buyerPhone} · Prefers: <span className="font-semibold uppercase">{inq.preferredContactMethod}</span>
                  </div>
                </div>
                <select value={inq.status} onChange={e => updateInquiry(inq._id, e.target.value)}
                  className="border border-cream-200 rounded-xl px-3 py-1.5 text-xs font-semibold bg-white text-purple-900 focus:outline-none focus:ring-2 focus:ring-lavender-500">
                  {['new','contacted','won','lost'].map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
                </select>
              </div>
              <p className="text-sm text-purple-900 bg-cream-50 border border-cream-100 rounded-xl p-3 mb-3 leading-relaxed">{inq.message}</p>
              {inq.notes?.length > 0 && (
                <div className="space-y-1.5 mb-3">
                  {inq.notes.map((n, idx) => (
                    <div key={idx} className="text-xs text-ink-900 pl-3 border-l-2 border-ink-300">
                      <strong>{n.authorName || 'Team'}:</strong> {n.text}
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <input type="text" placeholder="Add internal note…" value={noteInputs[inq._id] || ''}
                  onChange={e => setNoteInputs({...noteInputs,[inq._id]:e.target.value})}
                  className="flex-1 border border-cream-200 rounded-xl px-3 py-2 text-xs text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500" />
                <Btn variant="ghost" onClick={() => updateInquiry(inq._id, inq.status, noteInputs[inq._id])} className="text-xs">Add Note</Btn>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ── TAB: JOBS ── */}
      {tab === 'jobs' && (
        <div className="space-y-5">
          {jobApplicants ? (
            <Card className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="font-semibold text-purple-950">Applicants for {jobApplicants.job.title}</h2>
                  <p className="text-xs text-lavender-700">{jobApplicants.applications.length} application(s) · one per candidate</p>
                </div>
                <button type="button" onClick={() => setJobApplicants(null)} className="text-xs font-semibold text-purple-700 hover:text-purple-600">← Back to jobs</button>
              </div>

              {jobApplicants.applications.length === 0 ? (
                <p className="text-sm text-lavender-700 py-6 text-center">No applications yet.</p>
              ) : (
                <div className="space-y-3">
                  {jobApplicants.applications.map((application) => {
                    const seeker = application.seeker || {};
                    return (
                      <div key={application._id} className="border border-cream-200 rounded-xl p-4 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="font-bold text-purple-950">{seeker.name || application.applicantName}</div>
                            <div className="text-xs text-lavender-700">
                              {seeker.currentRole || 'Candidate'}{seeker.yearsExperience != null ? ` · ${seeker.yearsExperience} yr(s) experience` : ''} · {application.applicantEmail}
                            </div>
                            <div className="text-xs text-lavender-700">
                              {[seeker.phone || application.applicantPhone, seeker.city].filter(Boolean).join(' · ') || 'Contact details not provided'}
                            </div>
                            {seeker.skills?.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1.5">
                                {seeker.skills.map((s) => <span key={s} className="px-2 py-0.5 rounded-full bg-cream-50 border border-cream-200 text-[10px] font-semibold text-purple-900">{s}</span>)}
                              </div>
                            )}
                          </div>
                          <span className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${APPLICATION_STATUS_CLS[application.status] || APPLICATION_STATUS_CLS.applied}`}>
                            {applicationStatusLabel(application.status)}
                          </span>
                        </div>

                        {application.note && <p className="text-xs text-purple-900 bg-cream-50 border border-cream-100 rounded-lg p-2.5">Candidate note: {application.note}</p>}

                        <div className="flex flex-wrap items-center gap-2">
                          <button type="button" onClick={() => downloadCv(application)} className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-cream-200 rounded-lg text-xs font-semibold text-purple-900 hover:bg-cream-50 transition-colors">
                            <Download className="w-3.5 h-3.5" /> CV
                          </button>
                          {seeker.linkedinUrl && (
                            <a href={seeker.linkedinUrl} target="_blank" rel="noreferrer" className="px-2.5 py-1 border border-cream-200 rounded-lg text-xs font-semibold text-purple-900 hover:bg-cream-50 transition-colors">LinkedIn ↗</a>
                          )}
                          {APPLICATION_STATUS_OPTIONS.filter(([value]) => value !== 'applied').map(([value, label]) => (
                            <button
                              key={value}
                              type="button"
                              disabled={application.status === value}
                              onClick={() => updateApplicant(application._id, { status: value })}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors disabled:opacity-40 ${
                                value === 'shortlisted' ? 'bg-sage-600 hover:bg-sage-700 text-white'
                                  : value === 'not_selected' ? 'bg-rose-700 hover:bg-rose-800 text-white'
                                    : value === 'hired' ? 'bg-ink-900 hover:bg-ink-800 text-sand-50'
                                      : 'border border-cream-200 text-purple-900 hover:bg-cream-50'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>

                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Private note (only your company sees this)…"
                            value={applicantNote[application._id] ?? application.privateNote ?? ''}
                            onChange={(e) => setApplicantNote({ ...applicantNote, [application._id]: e.target.value })}
                            className="flex-1 border border-cream-200 rounded-xl px-3 py-2 text-xs text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500"
                          />
                          <button
                            type="button"
                            onClick={() => updateApplicant(application._id, { privateNote: applicantNote[application._id] ?? application.privateNote ?? '' })}
                            className="px-3 py-1.5 rounded-lg bg-purple-700 hover:bg-purple-600 text-white text-xs font-semibold transition-colors"
                          >
                            Save note
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          ) : jobForm ? (
            <Card className="p-6">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h2 className="font-semibold text-purple-950">{jobForm._id ? 'Edit job' : 'Post a job'}</h2>
                <button type="button" onClick={() => setJobForm(null)} className="text-xs font-semibold text-purple-700 hover:text-purple-600">Cancel</button>
              </div>
              <form onSubmit={submitJob} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-lavender-700 mb-1.5">Job title *</label>
                  <input required maxLength={140} className={InputCls} value={jobForm.title} onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-lavender-700 mb-1.5">Category</label>
                  <select className={InputCls} value={jobForm.category} onChange={(e) => setJobForm({ ...jobForm, category: e.target.value })}>
                    {JOB_CATEGORIES.map((option) => <option key={option}>{option}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-lavender-700 mb-1.5">Job type</label>
                  <select className={InputCls} value={jobForm.jobType} onChange={(e) => setJobForm({ ...jobForm, jobType: e.target.value })}>
                    {JOB_TYPE_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-lavender-700 mb-1.5">Work mode</label>
                  <select className={InputCls} value={jobForm.workMode} onChange={(e) => setJobForm({ ...jobForm, workMode: e.target.value })}>
                    {WORK_MODE_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-lavender-700 mb-1.5">Experience level</label>
                  <select className={InputCls} value={jobForm.experienceLevel} onChange={(e) => setJobForm({ ...jobForm, experienceLevel: e.target.value })}>
                    {EXPERIENCE_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-lavender-700 mb-1.5">Location</label>
                  <input className={InputCls} value={jobForm.location} onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-lavender-700 mb-1.5">Application deadline *</label>
                  <input type="date" required className={InputCls} value={jobForm.deadline} onChange={(e) => setJobForm({ ...jobForm, deadline: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-lavender-700 mb-1.5">Salary min (PKR, optional)</label>
                  <input type="number" min={0} className={InputCls} value={jobForm.salaryMin} onChange={(e) => setJobForm({ ...jobForm, salaryMin: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-lavender-700 mb-1.5">Salary max (PKR, optional)</label>
                  <input type="number" min={0} className={InputCls} value={jobForm.salaryMax} onChange={(e) => setJobForm({ ...jobForm, salaryMax: e.target.value })} />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-lavender-700 mb-1.5">Skills (comma separated)</label>
                  <input className={InputCls} placeholder="React, Node.js, MongoDB" value={jobForm.skills} onChange={(e) => setJobForm({ ...jobForm, skills: e.target.value })} />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-lavender-700 mb-1.5">Description *</label>
                  <textarea required rows={7} className={InputCls} value={jobForm.description} onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })} />
                  <p className="text-[11px] text-lavender-600 mt-1">Do not include contact details, and never ask candidates for any fee - such jobs are rejected in review.</p>
                </div>
                <div className="md:col-span-2 flex flex-wrap gap-2">
                  <button type="submit" disabled={jobBusy} className="px-4 py-2 bg-rust-700 hover:bg-rust-600 text-sand-50 text-sm font-semibold rounded-xl transition-colors disabled:opacity-40">
                    {jobBusy ? 'Saving…' : jobForm._id ? 'Save job' : 'Submit for review'}
                  </button>
                </div>
              </form>
            </Card>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-purple-950">My jobs</h2>
                  <p className="text-xs text-lavender-700">Only active GSHA members can post jobs. Live jobs expire after 30 days.</p>
                </div>
                <Btn onClick={() => openJobForm()}>
                  <Plus className="w-4 h-4" /> Post a job
                </Btn>
              </div>

              <Card className="overflow-hidden">
                {jobs.length === 0 ? (
                  <div className="p-10 text-center text-sm text-lavender-700">No jobs yet. Post your first job to reach candidates.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] text-sm text-left">
                      <thead className="text-xs uppercase text-lavender-700 border-b border-cream-200">
                        <tr>
                          <th className="py-2.5 px-4">Title</th>
                          <th className="py-2.5 pr-4">Status</th>
                          <th className="py-2.5 pr-4">Applicants</th>
                          <th className="py-2.5 pr-4">Deadline</th>
                          <th className="py-2.5 pr-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-cream-100">
                        {jobs.map((job) => (
                          <tr key={job._id} className="hover:bg-cream-50/60 transition-colors">
                            <td className="py-3 px-4">
                              <div className="font-semibold text-purple-950">{job.title}</div>
                              <div className="text-xs text-lavender-700">{job.location} · {jobTypeLabel(job.jobType)}</div>
                              {job.status === 'changes_requested' && job.reviewReason && (
                                <div className="text-[11px] text-rust-700 mt-1">Reviewer: {job.reviewReason}</div>
                              )}
                            </td>
                            <td className="py-3 pr-4">
                              <span className={`inline-flex px-2 py-0.5 rounded-full border text-[11px] font-semibold ${JOB_STATUS_CLS[job.status] || ''}`}>
                                {JOB_STATUS_LABELS[job.status] || job.status}
                              </span>
                            </td>
                            <td className="py-3 pr-4 tabular-nums">{job.applicantsCount || 0}</td>
                            <td className="py-3 pr-4 text-xs text-lavender-700">{job.deadline ? new Date(job.deadline).toLocaleDateString() : '—'}</td>
                            <td className="py-3 pr-4">
                              <div className="flex flex-wrap justify-end gap-1.5">
                                <button type="button" onClick={() => viewApplicants(job)} className="px-2.5 py-1 border border-cream-200 rounded-lg text-xs font-semibold text-purple-900 hover:bg-cream-50 transition-colors">Applicants</button>
                                <button type="button" onClick={() => openJobForm(job)} className="px-2.5 py-1 border border-cream-200 rounded-lg text-xs font-semibold text-purple-900 hover:bg-cream-50 transition-colors">Edit</button>
                                {['live', 'paused'].includes(job.status) && (
                                  <button type="button" onClick={() => closeJob(job)} className="px-2.5 py-1 border border-rose-200 rounded-lg text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors">Close</button>
                                )}
                                {['expired', 'closed', 'paused'].includes(job.status) && (
                                  <button type="button" onClick={() => renewJob(job)} className="px-2.5 py-1 bg-rust-700 hover:bg-rust-600 rounded-lg text-xs font-semibold text-sand-50 transition-colors">Renew</button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </>
          )}
        </div>
      )}

      {/* ── TAB: VERIFICATION ── */}
      {tab === 'verification' && (
        <div className="space-y-6">
          <CompanyVerificationPanel
            company={company}
            onUpdated={(v) => {
              setVerifyStatus(v || null);
              setCompany((prev) => (prev ? {
                ...prev,
                verificationScore: v?.score ?? prev.verificationScore,
                verificationStatus: v?.overallStatus || prev.verificationStatus
              } : prev));
            }}
          />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form noValidate onSubmit={uploadVerification}>
            <Card className="p-6 space-y-4 h-fit">
              <h2 className="font-semibold text-purple-950 flex items-center gap-2 text-sm">
                <Upload className="w-4 h-4 text-purple-700" /> Submit Business Document
              </h2>
              <p className="text-xs text-lavender-700 leading-relaxed">
                Stored in restricted access storage only — never publicly visible. 2-year retention limit.
              </p>
              <select className={InputCls} value={docType} onChange={e => setDocType(e.target.value)}>
                <option value="ntn">FBR NTN Certificate</option>
                <option value="secp">SECP Incorporation Certificate</option>
                <option value="pseb">PSEB Registration</option>
                <option value="utility_bill">Gujranwala Office Utility Bill</option>
              </select>
              <input type="text" placeholder="Registration / NTN Number" className={InputCls} value={docNumber} onChange={e => setDocNumber(e.target.value)} />
              <input type="file" accept=".pdf,.png,.jpg,.jpeg" required onChange={e => setDocFile(e.target.files?.[0]||null)} className="text-xs text-purple-900" />
              <Btn type="submit" variant="primary">Upload for Moderator Review</Btn>

              {verifications.length > 0 && (
                <div className="pt-4 border-t border-cream-200 space-y-2">
                  <div className="text-xs font-medium text-lavender-600">Submitted Records</div>
                  {verifications.map(v => (
                    <div key={v._id} className="flex justify-between items-center p-3 border border-cream-200 rounded-xl text-xs">
                      <div>
                        <div className="font-semibold uppercase text-purple-950">{v.documentType} — {v.originalName}</div>
                        <div className="text-lavender-700">Status: <span className="font-semibold">{v.status}</span> {v.reason ? `· ${v.reason}` : ''}</div>
                      </div>
                      <div className="text-lavender-600 shrink-0">Retained until {new Date(v.retentionExpiresAt).toLocaleDateString()}</div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </form>

          <Card className="p-6 space-y-4">
            <h2 className="font-semibold text-purple-950 text-sm">Reports &amp; Takedown Appeals</h2>
            {reports.length === 0 ? (
              <p className="text-xs text-lavender-700">No reports or takedowns against your listing.</p>
            ) : (
              reports.map(r => (
                <div key={r._id} className="border border-cream-200 rounded-xl p-4 space-y-2">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="uppercase text-rose-700">{r.reason}</span>
                    <span className="text-lavender-700">Status: {r.status}</span>
                  </div>
                  <p className="text-xs text-purple-900">{r.details}</p>
                  {r.status !== 'appealed' && r.status !== 'dismissed' && (
                    <button onClick={() => { const t = window.prompt('Enter your appeal explanation:'); if(t) submitAppeal(r._id,t); }}
                      className="text-xs font-semibold text-purple-700 underline underline-offset-2">
                      Submit Governance Appeal
                    </button>
                  )}
                </div>
              )))
            }
          </Card>
          </div>
        </div>
      )}

      {/* ── TAB: SETTINGS ── */}
      {tab === 'settings' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Card className="p-6 space-y-4">
            <h2 className="font-semibold text-purple-950 text-sm">Email Notifications</h2>
            {[
              ['emailOnInquiry', 'Email me immediately on new buyer inquiries'],
              ['emailOnModeration', 'Email me on moderation and verification updates'],
              ['weeklyDigest', 'Weekly sector digest email'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-3 text-sm text-purple-900 cursor-pointer">
                <input type="checkbox" checked={notifPrefs[key]}
                  onChange={e => setNotifPrefs({...notifPrefs,[key]:e.target.checked})}
                  className="w-4 h-4 accent-purple-700" />
                {label}
              </label>
            ))}
            <Btn onClick={saveNotifPrefs} variant="primary">Save Preferences</Btn>
          </Card>

          <Card className="p-6 space-y-4">
            <h2 className="font-semibold text-purple-950 text-sm">Privacy & Data Rights</h2>
            <p className="text-xs text-lavender-700 leading-relaxed">
              You can export your account and company data in full, or submit a data deletion request at any time per GSHA privacy rules.
            </p>
            <div className="flex flex-wrap gap-3">
              <Btn onClick={exportMyData} variant="ghost">
                <Download className="w-4 h-4" /> Export Data (JSON)
              </Btn>
              <Btn onClick={() => setShowDeleteConfirm(true)} variant="danger" className="text-xs">
                Request Account Deletion
              </Btn>
            </div>
          </Card>

          <PasswordSettings className="md:col-span-2" />
        </div>
      )}

      {/* ── TAB: ANALYTICS ── */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-5">
              <div className="text-xs text-lavender-700 font-medium">Profile Completeness</div>
              <div className="text-2xl font-semibold text-purple-950 mt-1 tabular-nums">{profilePercent}%</div>
            </Card>
            <Card className="p-5">
              <div className="text-xs text-lavender-700 font-medium">Total Inquiries</div>
              <div className="text-2xl font-semibold text-purple-950 mt-1 tabular-nums">{inquiries.length}</div>
            </Card>
            <Card className="p-5">
              <div className="text-xs text-lavender-700 font-medium">Listed Products</div>
              <div className="text-2xl font-semibold text-purple-950 mt-1 tabular-nums">{products.length}</div>
            </Card>
            <Card className="p-5">
              <div className="text-xs text-lavender-700 font-medium">Profile Views</div>
              <div className="text-2xl font-semibold text-purple-950 mt-1 tabular-nums">{company.viewsCount ?? 0}</div>
            </Card>
          </div>
          <Card className="p-6">
            <h2 className="font-semibold text-purple-950 mb-2">Visibility & Lead Summary</h2>
            <p className="text-sm text-lavender-700 leading-relaxed">
              Keep your services, portfolio case studies, and verification documents up to date to maximize buyer discovery in the Gujranwala Software Houses Directory.
            </p>
          </Card>
        </div>
      )}

      {/* ── TAB: PORTFOLIO ── */}
      {tab === 'portfolio' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form
            noValidate
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newPortfolio.title.trim()) {
                setMsg({ type: 'error', text: 'Project title is required.' });
                return;
              }
              if ((company.portfolio?.length || 0) >= SELECTION_LIMITS.portfolio) {
                setMsg({ type: 'error', text: `You can add up to ${SELECTION_LIMITS.portfolio} portfolio case studies.` });
                return;
              }
              const nextPortfolio = [...(company.portfolio || []), { ...newPortfolio, id: Date.now() }];
              const updated = { ...company, portfolio: nextPortfolio };
              setCompany(updated);
              setNewPortfolio({ title: '', client: '', summary: '', url: '' });
              try {
                await apiFetch('/companies/me/profile', { method: 'PUT', body: JSON.stringify(updated) });
                setMsg({ type: 'success', text: 'Case study added to portfolio.' });
              } catch (err) {
                setMsg({ type: 'error', text: err.message });
              }
            }}
            className="space-y-3"
          >
            <Card className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold text-purple-950 text-sm">Add Case Study</h2>
                <span className="text-[11px] font-semibold text-lavender-700 tabular-nums">
                  {company.portfolio?.length || 0} / {SELECTION_LIMITS.portfolio}
                </span>
              </div>
              <input
                type="text"
                placeholder="Project Title *"
                className={InputCls}
                value={newPortfolio.title}
                onChange={(e) => setNewPortfolio({ ...newPortfolio, title: e.target.value })}
              />
              <input
                type="text"
                placeholder="Client Name (optional)"
                className={InputCls}
                value={newPortfolio.client}
                onChange={(e) => setNewPortfolio({ ...newPortfolio, client: e.target.value })}
              />
              <input
                type="url"
                placeholder="Project / Live URL (optional)"
                className={InputCls}
                value={newPortfolio.url}
                onChange={(e) => setNewPortfolio({ ...newPortfolio, url: e.target.value })}
              />
              <textarea
                rows={3}
                placeholder="Deliverables, tech stack, and outcome…"
                className={InputCls}
                value={newPortfolio.summary}
                onChange={(e) => setNewPortfolio({ ...newPortfolio, summary: e.target.value })}
              />
              <Btn type="submit" variant="primary" disabled={(company.portfolio?.length || 0) >= SELECTION_LIMITS.portfolio} className="w-full">
                {(company.portfolio?.length || 0) >= SELECTION_LIMITS.portfolio
                  ? `Limit reached (${SELECTION_LIMITS.portfolio} max)`
                  : 'Add Case Study'}
              </Btn>
            </Card>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {(!company.portfolio || company.portfolio.length === 0) ? (
              <Card className="p-8 text-center">
                <Briefcase className="w-8 h-8 text-lavender-300 mx-auto mb-2" />
                <p className="text-sm text-lavender-700">No portfolio case studies added yet.</p>
              </Card>
            ) : (
              company.portfolio.map((item, idx) => (
                <Card key={item.id || idx} className="p-5 flex items-start justify-between gap-4">
                  <div>
                    <div className="font-semibold text-purple-950">{item.title}</div>
                    {item.client && <div className="text-xs text-lavender-700 mt-0.5">Client: {item.client}</div>}
                    {item.summary && <p className="text-sm text-purple-900 mt-2">{item.summary}</p>}
                    {item.url && (
                      <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-block text-xs text-purple-700 underline mt-2">
                        View Project →
                      </a>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const nextPortfolio = company.portfolio.filter((_, i) => i !== idx);
                      const updated = { ...company, portfolio: nextPortfolio };
                      setCompany(updated);
                      try {
                        await apiFetch('/companies/me/profile', { method: 'PUT', body: JSON.stringify(updated) });
                        toast('Case study removed.');
                      } catch (err) {
                        setMsg({ type: 'error', text: err.message });
                      }
                    }}
                    className="p-2 text-lavender-500 hover:text-rose-600 rounded-lg"
                    aria-label="Remove case study"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </Card>
              )))
            }
          </div>
        </div>
      )}

      {/* ── TAB: BADGES & WIDGETS ── */}
      {tab === 'badges' && (() => {
        const profileUrl = `${window.location.origin}/company/${company.slug}`;
        const embedCode = `<a href="${profileUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border-radius:10px;background:#042436;color:#fdfaf5;font-family:Inter,sans-serif;font-size:13px;font-weight:600;text-decoration:none;">Verified on GSHA Directory →</a>`;
        return (
          <Card className="p-6 space-y-5">
            <div>
              <h2 className="font-semibold text-purple-950 mb-1">GSHA Profile Badge & Widget</h2>
              <p className="text-sm text-lavender-700">
                Embed this badge on your company website to showcase your verified GSHA Directory listing.
              </p>
            </div>
            <div className="p-5 bg-cream-50 border border-cream-200 rounded-xl flex items-center justify-center">
              <a
                href={profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-ink-900 text-sand-50 text-xs font-semibold"
              >
                <Award className="w-4 h-4 text-rust-400" />
                <span>Verified on GSHA Directory →</span>
              </a>
            </div>
            <div>
              <label className="block text-xs font-medium text-lavender-700 mb-1.5">HTML Embed Code</label>
              <textarea readOnly rows={3} value={embedCode} className={`${InputCls} font-mono text-xs`} />
              <Btn
                variant="ghost"
                className="mt-3 text-xs"
                onClick={() => {
                  navigator.clipboard.writeText(embedCode);
                  toast.success('Embed code copied to clipboard.');
                }}
              >
                <Copy className="w-3.5 h-3.5" /> Copy Embed Code
              </Btn>
            </div>
          </Card>
        );
      })()}

        </div>
      </div>

      {/* Account Deletion Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-purple-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100] animate-backdrop">
          <div className="bg-white border border-cream-200 rounded-2xl max-w-md w-full p-6 shadow-xl animate-modal">
            <div className="flex items-center gap-2.5 text-rose-700 mb-2">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-lg font-semibold text-purple-950">Request Account Deletion?</h3>
            </div>
            <p className="text-sm text-lavender-700 mb-6 leading-relaxed">
              Are you sure you want to request account deletion? This will submit a deletion request to the GSHA administrators to permanently remove your account.
            </p>
            <div className="flex items-center justify-end gap-3">
              <Btn variant="ghost" onClick={() => setShowDeleteConfirm(false)}>
                Cancel
              </Btn>
              <Btn
                variant="danger"
                onClick={async () => {
                  setShowDeleteConfirm(false);
                  await requestDeletion();
                }}
              >
                Confirm Deletion
              </Btn>
            </div>
          </div>
        </div>
      )}
    </div>
    </div>
  );
}
