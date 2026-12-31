import React, { useEffect, useState } from 'react';
import {
  Shield, Users, Layers, FileUp, BarChart3, History, FileText, KeyRound, AlertTriangle, CheckCircle2,
  LayoutGrid, Building2, PenLine, ShieldCheck, Flag, UserMinus, Search, ExternalLink, Sun, Moon, UserPlus, Trash2, MoreVertical, Inbox, Briefcase, ChevronDown, Settings, Megaphone
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiFetch, getToken, apiUrl } from '../utils/api';
import { toast } from 'sonner';
import { useAuth } from '../context/useAuth';
import AdminVerificationPanel from '../components/AdminVerificationPanel';
import AdminCommitteePanel from '../components/AdminCommitteePanel';

/* ─── Shared styled primitives ─── */
const Card = ({ children, className = '' }) => (
  <div className={`bg-white border border-cream-200 rounded-2xl shadow-card ${className}`}>{children}</div>
);

const formatEnum = (val) => {
  if (!val) return '—';
  if (val === 'na') return 'N/A';
  return String(val)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const formatLocation = (loc, fallbackCity = '') => {
  const city = String(loc?.city || fallbackCity || '').trim();
  const area = String(loc?.area || '').trim();
  const rawAddress = String(loc?.address || '').trim();

  // Split address segments, dedupe case-insensitively, and remove city so it always appears at the end
  const seen = new Set();
  const parts = [];
  const pushUnique = (val) => {
    const clean = String(val || '').trim();
    if (!clean) return;
    const key = clean.toLowerCase().replace(/\./g, '');
    if (seen.has(key)) return;
    seen.add(key);
    parts.push(clean);
  };

  if (rawAddress) {
    rawAddress.split(',').forEach((seg) => {
      const s = seg.trim();
      if (!s) return;
      if (city && s.toLowerCase() === city.toLowerCase()) return;
      pushUnique(s);
    });
  }
  if (area && !(city && area.toLowerCase() === city.toLowerCase())) {
    pushUnique(area);
  }
  if (city) {
    pushUnique(city);
  }
  return parts.join(', ') || '—';
};

const InputCls = 'w-full border border-cream-200 rounded-xl px-3.5 py-2.5 text-sm bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500 focus:border-transparent placeholder-lavender-400';

const TEAM_SIZE_OPTIONS = ['1-10', '11-50', '51-200', '201-500', '500+'];
const LISTING_STATUS_OPTIONS = ['draft', 'pending_review', 'approved', 'rejected', 'more_info_requested', 'suspended'];
const VERIFICATION_OPTIONS = ['unverified', 'email_verified', 'business_verified', 'association_member'];
const INQUIRY_STATUS_CLS = {
  new: 'bg-rust-500/15 text-rust-300 border-rust-500/30',
  contacted: 'bg-lavender-500/15 text-lavender-300 border-lavender-500/30',
  won: 'bg-sage-500/15 text-sage-200 border-sage-500/30',
  lost: 'bg-rose-500/15 text-rose-300 border-rose-500/30'
};

// Stable field wrapper for the admin company edit form (defined at module level
// so inputs keep focus while typing).
const DetailField = ({ label, full = false, children }) => (
  <label className={`block ${full ? 'md:col-span-2' : ''}`}>
    <span className="block text-ink-200 mb-1.5">{label}</span>
    {children}
  </label>
);

// Human-readable labels for the audit log entries.
const AUDIT_ACTION_LABELS = {
  PLATFORM_SEEDED: 'Platform seeded',
  COMPANY_REGISTERED: 'Company registered',
  COMPANY_DELETED: 'Company deleted',
  COMPANY_PROFILE_UPDATED: 'Company profile updated',
  COMPANY_UPDATED_BY_ADMIN: 'Company edited by admin',
  LISTING_APPROVE: 'Listing approved',
  LISTING_REJECT: 'Listing rejected',
  LISTING_MORE_INFO: 'More information requested',
  LISTING_APPROVE_EDITS: 'Profile edits approved',
  LISTING_REJECT_EDITS: 'Profile edits rejected',
  MEMBERSHIP_SYNCED: 'Membership updated',
  REPORT_DISMISS: 'Report dismissed',
  REPORT_TAKEDOWN: 'Report takedown enforced',
  REPORT_RESTORE_APPEAL: 'Appeal upheld, listing restored',
  REPORT_UPHOLD_APPEAL: 'Appeal rejected',
  CATEGORY_CREATED: 'Category created',
  CATEGORY_UPDATED: 'Category updated',
  CATEGORY_MERGED: 'Categories merged',
  CATEGORY_RETIRED: 'Category removed',
  CATEGORY_FROZEN: 'Category frozen',
  CATEGORY_UNFROZEN: 'Category unfrozen',
  CONTROLLED_LIST_ADDED: 'List item added',
  TEAM_MEMBER_ADDED: 'Team member added',
  TEAM_MEMBER_UPDATED: 'Team member updated',
  TEAM_MEMBER_REMOVED: 'Team member removed',
  USER_DELETED: 'User account deleted',
  JOB_POSTED: 'Job posted',
  JOB_UPDATED: 'Job updated',
  JOB_APPROVED: 'Job approved',
  JOB_REJECTED: 'Job rejected',
  JOB_CHANGES_REQUESTED: 'Job changes requested',
  JOB_CLOSED: 'Job closed',
  JOB_RENEWED: 'Job renewed',
  JOB_REPORTED: 'Job reported',
  JOB_APPLICATION_UPDATED: 'Applicant status updated',
  JOB_SEEKER_SUSPENDED: 'Job seeker suspended',
  JOB_SEEKER_REINSTATED: 'Job seeker reinstated',
  VERIFICATION_APPROVED: 'Verification approved',
  VERIFICATION_REJECTED: 'Verification rejected'
};

const auditActionLabel = (action) => AUDIT_ACTION_LABELS[action] || formatEnum(String(action || '').toLowerCase());

const ROLE_TABS = {
  super_admin: ['overview', 'moderation', 'memberships', 'taxonomy', 'import', 'analytics', 'inquiries', 'jobs', 'audit', 'content', 'team', 'committee', 'users', 'deletions', 'settings'],
  moderator: ['overview', 'moderation', 'taxonomy', 'analytics', 'inquiries', 'jobs', 'audit', 'committee', 'deletions', 'settings'],
  governance_committee: ['overview', 'moderation', 'analytics', 'inquiries', 'jobs', 'audit', 'committee', 'deletions', 'settings'],
  membership_officer: ['overview', 'memberships', 'import', 'analytics', 'settings'],
  content_editor: ['overview', 'content', 'team', 'committee', 'taxonomy', 'settings'],
  auditor: ['overview', 'audit', 'analytics', 'inquiries', 'jobs', 'settings'],
};

const ALL_TABS = [
  { id: 'overview', label: 'Overview', Icon: LayoutGrid },
  { id: 'moderation', label: 'Moderation Queue', Icon: Shield },
  { id: 'memberships', label: 'Memberships', Icon: Users },
  { id: 'taxonomy', label: 'Taxonomy', Icon: Layers },
  { id: 'import', label: 'Bulk CSV Import', Icon: FileUp },
  { id: 'analytics', label: 'Sector Analytics', Icon: BarChart3 },
  { id: 'inquiries', label: 'Company Inquiries', Icon: Inbox },
  { id: 'jobs', label: 'Jobs & Job Seekers', Icon: Briefcase },
  { id: 'audit', label: 'Audit Log', Icon: History },
  { id: 'content', label: 'Legal & Policies', Icon: FileText },
  { id: 'team', label: 'Team Members', Icon: UserPlus },
  { id: 'committee', label: 'Website Committee', Icon: Megaphone },
  { id: 'users', label: 'Roles & MFA', Icon: KeyRound },
  { id: 'deletions', label: 'Deletion Requests', Icon: Users },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

// Sidebar structure for the console shell.
const NAV_GROUPS = [
  { label: null, items: [{ id: 'overview', label: 'Overview', Icon: LayoutGrid }] },
  {
    label: 'Review',
    items: [
      { id: 'moderation', filter: 'listings', label: 'Listings', Icon: Building2, badge: 'pendingListings' },
      { id: 'moderation', filter: 'edits', label: 'Profile edits', Icon: PenLine, badge: 'pendingEdits' },
      { id: 'moderation', filter: 'verification', label: 'Verification', Icon: ShieldCheck, badge: 'pendingVerifications' },
      { id: 'moderation', filter: 'reports', label: 'Reports', Icon: Flag, badge: 'reports' },
      { id: 'jobs', label: 'Jobs', Icon: Briefcase, badge: 'pendingJobs' },
    ],
  },
  { label: 'Members', items: [{ id: 'memberships', label: 'Companies and fees', Icon: Users }] },
  {
    label: 'Content',
    items: [
      { id: 'taxonomy', label: 'Taxonomy', Icon: Layers },
      { id: 'import', label: 'Bulk import', Icon: FileUp },
      { id: 'content', label: 'Legal and policies', Icon: FileText },
      { id: 'team', label: 'Team members', Icon: UserPlus },
      { id: 'committee', label: 'Website Committee', Icon: Megaphone },
    ],
  },
  {
    label: 'Insights and security',
    items: [
      { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
      { id: 'inquiries', label: 'Company inquiries', Icon: Inbox },
      { id: 'audit', label: 'Audit log', Icon: History },
      { id: 'users', label: 'Roles and MFA', Icon: KeyRound },
      { id: 'deletions', label: 'Deletion requests', Icon: UserMinus },
    ],
  },
];

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const allowedTabIds = ROLE_TABS[user?.role] || [];
  const tabs = ALL_TABS.filter((t) => allowedTabIds.includes(t.id));
  const [tab, setTab] = useState(() => (ROLE_TABS[user?.role]?.[0] || 'moderation'));
  const [msg, setMsgState] = useState({ type: '', text: '' });

  function setMsg(next) {
    setMsgState(next);
    if (next?.text) {
      if (next.type === 'success') toast.success(next.text);
      else if (next.type === 'error') toast.error(next.text);
      else toast(next.text);
    }
  }

  const [queue, setQueue] = useState({ pendingListings: [], pendingEdits: [], pendingVerifications: [], reports: [] });
  const [memberships, setMemberships] = useState([]);
  const [taxonomy, setTaxonomy] = useState({ categories: [], controlledLists: [] });
  const [analytics, setAnalytics] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [contentPages, setContentPages] = useState([]);
  const [selectedPage, setSelectedPage] = useState(null);
  const [usersList, setUsersList] = useState([]);

  // Taxonomy & CSV forms
  const [newCat, setNewCat] = useState({ name: '', type: 'service', parentId: '' });
  const [mergeForm, setMergeForm] = useState({ sourceId: '', targetId: '' });
  const [csvText, setCsvText] = useState('name,email,city,website,teamSizeBand,membershipStatus\nRavi Tech Solutions,hello@ravitech.pk,Gujranwala,https://ravitech.pk,11-50,non_member');

  // MFA Setup
  const [mfaSetup, setMfaSetup] = useState(null);
  const [mfaCode, setMfaCode] = useState('');
  const [deletionRequests, setDeletionRequests] = useState([]);
  const [expandedModId, setExpandedModId] = useState(null);
  const [modFilter, setModFilter] = useState('all');
  const [companySearch, setCompanySearch] = useState('');
  const [teamMembers, setTeamMembers] = useState([]);
  const [editingTeamId, setEditingTeamId] = useState(null);
  const EMPTY_TEAM_FORM = {
    name: '', role: '', company: '', description: '', photoUrl: '',
    socialLinks: { linkedin: '', facebook: '', twitter: '', github: '', instagram: '', website: '' }
  };
  const [teamForm, setTeamForm] = useState(EMPTY_TEAM_FORM);
  const [teamBusy, setTeamBusy] = useState(false);
  const [companyDetail, setCompanyDetail] = useState(null);
  const [modMenuId, setModMenuId] = useState(null);
  const [memberMenu, setMemberMenu] = useState(null);
  const [decisionModal, setDecisionModal] = useState(null);
  const [decisionReason, setDecisionReason] = useState('');
  const [taxMenu, setTaxMenu] = useState(null);
  const [taxonomyEdit, setTaxonomyEdit] = useState(null);
  const [companyEdit, setCompanyEdit] = useState(null);
  const [companySaving, setCompanySaving] = useState(false);
  const [inquiriesData, setInquiriesData] = useState(null);
  const [openInquiryId, setOpenInquiryId] = useState(null);
  const [jobsQueue, setJobsQueue] = useState({ pending: [], changesRequested: [], stats: null });
  const [jobSeekers, setJobSeekers] = useState([]);
  const [jobSeekerSearch, setJobSeekerSearch] = useState('');

  async function openCompanyDetail(id) {
    setMemberMenu(null);
    setCompanyDetail({ loading: true });
    try {
      const d = await apiFetch(`/admin/companies/${id}`);
      setCompanyDetail(d);
      if (d?.company) startCompanyEdit(d.company);
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
      setCompanyDetail(null);
      setCompanyEdit(null);
    }
  }

  async function removeCompany(company) {
    if (!window.confirm(`Remove ${company.name} and its linked login accounts? This cannot be undone.`)) return;
    try {
      const res = await apiFetch(`/admin/companies/${company._id}`, { method: 'DELETE' });
      setMemberships((prev) => prev.filter((item) => item._id !== company._id));
      setCompanyDetail(null);
      setMsg({ type: 'success', text: res.message });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  function startCompanyEdit(c) {
    setCompanyEdit({
      name: c.name || '',
      ceoName: c.ceoName || '',
      tagline: c.tagline || '',
      description: c.description || '',
      email: c.email || '',
      phone: c.phone || '',
      whatsapp: c.whatsapp || '',
      website: c.website || '',
      city: c.locations?.[0]?.city || '',
      area: c.locations?.[0]?.area || '',
      address: c.locations?.[0]?.address || '',
      foundingYear: c.foundingYear ?? '',
      teamSizeBand: c.teamSizeBand || '1-10',
      languages: (c.languages || []).join(', '),
      industries: (c.industries || []).join(', '),
      technologies: (c.technologies || []).join(', '),
      minProjectSize: c.minProjectSize || '',
      hourlyRate: c.hourlyRate || '',
      listingStatus: c.listingStatus || 'pending_review',
      verificationLevel: c.verificationLevel || 'unverified',
      linkedin: c.socialLinks?.linkedin || '',
      github: c.socialLinks?.github || '',
      twitter: c.socialLinks?.twitter || '',
      facebook: c.socialLinks?.facebook || '',
      instagram: c.socialLinks?.instagram || '',
      teamMembers: (c.teamMembers || []).map((m) => ({
        firstName: m.firstName || '',
        lastName: m.lastName || '',
        role: m.role || '',
        favoriteProject: m.favoriteProject || '',
        photoUrl: m.photoUrl || '',
        bio: m.bio || '',
        longBio: m.longBio || '',
        tags: Array.isArray(m.tags) ? m.tags : [],
        featured: Boolean(m.featured),
        socialLinks: {
          linkedin: m.socialLinks?.linkedin || '',
          facebook: m.socialLinks?.facebook || '',
          twitter: m.socialLinks?.twitter || '',
          github: m.socialLinks?.github || '',
          instagram: m.socialLinks?.instagram || '',
          website: m.socialLinks?.website || ''
        }
      }))
    });
  }

  function setEditField(field, value) {
    setCompanyEdit((prev) => (prev ? { ...prev, [field]: value } : prev));
  }

  function updateTeamMember(index, field, value) {
    setCompanyEdit((prev) => {
      if (!prev) return prev;
      const next = [...(prev.teamMembers || [])];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, teamMembers: next };
    });
  }

  function updateTeamMemberSocial(index, network, value) {
    setCompanyEdit((prev) => {
      if (!prev) return prev;
      const next = [...(prev.teamMembers || [])];
      next[index] = {
        ...next[index],
        socialLinks: { ...(next[index].socialLinks || {}), [network]: value }
      };
      return { ...prev, teamMembers: next };
    });
  }

  function addCompanyTeamMember() {
    setCompanyEdit((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        teamMembers: [
          ...(prev.teamMembers || []),
          {
            firstName: '',
            lastName: '',
            role: '',
            favoriteProject: '',
            photoUrl: '',
            bio: '',
            longBio: '',
            tags: [],
            featured: false,
            socialLinks: { linkedin: '', facebook: '', twitter: '', github: '', instagram: '', website: '' }
          }
        ]
      };
    });
  }

  function removeCompanyTeamMember(index) {
    setCompanyEdit((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        teamMembers: (prev.teamMembers || []).filter((_, i) => i !== index)
      };
    });
  }

  async function saveCompanyEdit(e) {
    e.preventDefault();
    if (!companyDetail?.company?._id || !companyEdit) return;
    setCompanySaving(true);
    try {
      const toList = (value) => String(value || '').split(',').map((item) => item.trim()).filter(Boolean);
      await apiFetch(`/admin/companies/${companyDetail.company._id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: companyEdit.name,
          ceoName: companyEdit.ceoName,
          tagline: companyEdit.tagline,
          description: companyEdit.description,
          email: companyEdit.email,
          phone: companyEdit.phone,
          whatsapp: companyEdit.whatsapp,
          website: companyEdit.website,
          foundingYear: companyEdit.foundingYear === '' ? null : Number(companyEdit.foundingYear),
          teamSizeBand: companyEdit.teamSizeBand,
          languages: toList(companyEdit.languages),
          industries: toList(companyEdit.industries),
          technologies: toList(companyEdit.technologies),
          minProjectSize: companyEdit.minProjectSize,
          hourlyRate: companyEdit.hourlyRate,
          listingStatus: companyEdit.listingStatus,
          verificationLevel: companyEdit.verificationLevel,
          primaryLocation: { city: companyEdit.city, area: companyEdit.area, address: companyEdit.address },
          socialLinks: {
            linkedin: companyEdit.linkedin,
            github: companyEdit.github,
            twitter: companyEdit.twitter,
            facebook: companyEdit.facebook,
            instagram: companyEdit.instagram
          },
          teamMembers: companyEdit.teamMembers || []
        })
      });
      setMsg({ type: 'success', text: 'Company details updated.' });
      await openCompanyDetail(companyDetail.company._id);
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setCompanySaving(false);
    }
  }
  const [adminTheme, setAdminTheme] = useState(() => (localStorage.getItem('gsha_admin_theme') === 'light' ? 'light' : 'dark'));
  const [openNavGroups, setOpenNavGroups] = useState({ Review: true });
  const toggleNavGroup = (label) => {
    setOpenNavGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  };
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdBusy, setPwdBusy] = useState(false);

  function toggleAdminTheme() {
    const next = adminTheme === 'dark' ? 'light' : 'dark';
    setAdminTheme(next);
    localStorage.setItem('gsha_admin_theme', next);
  }

  async function changePassword(e) {
    e.preventDefault();
    if (pwdForm.newPassword.length < 8) {
      setMsg({ type: 'error', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setMsg({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }
    setPwdBusy(true);
    try {
      const res = await apiFetch('/auth/change-password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword: pwdForm.currentPassword, newPassword: pwdForm.newPassword })
      });
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setMsg({ type: 'success', text: res.message });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setPwdBusy(false);
    }
  }

  function selectTab(id, filter) {
    setCompanyDetail(null);
    setModMenuId(null);
    setMemberMenu(null);
    setTab(id);
    if (id === 'moderation') setModFilter(filter || 'all');
  }

  const isConflict = (companyId) => {
    if (!user) return false;
    if (user.companyId && String(user.companyId) === String(companyId)) return true;
    return user.affiliatedCompanyIds?.some((id) => String(id) === String(companyId));
  };

  async function loadTab(activeTab) {
    setMsg({ type: '', text: '' });
    try {
      if (activeTab === 'overview') {
        const [q, logs, mem] = await Promise.allSettled([
          apiFetch('/admin/moderation-queue'),
          apiFetch('/admin/audit-logs'),
          apiFetch('/admin/memberships')
        ]);
        if (q.status === 'fulfilled') setQueue(q.value);
        if (logs.status === 'fulfilled') setAuditLogs(logs.value.logs || []);
        if (mem.status === 'fulfilled') setMemberships(mem.value.companies || []);
        if ([q, logs, mem].every((r) => r.status === 'rejected')) {
          setMsg({ type: 'error', text: 'Could not load the overview. Open a queue from the sidebar instead.' });
        }
      } else if (activeTab === 'moderation') {
        const d = await apiFetch('/admin/moderation-queue');
        setQueue(d);
      } else if (activeTab === 'memberships') {
        const d = await apiFetch('/admin/memberships');
        setMemberships(d.companies || []);
      } else if (activeTab === 'taxonomy') {
        const [d, adminCats] = await Promise.all([
          apiFetch('/taxonomy'),
          apiFetch('/taxonomy/categories')
        ]);
        setTaxonomy({ ...d, categories: adminCats.categories || [] });
      } else if (activeTab === 'analytics') {
        const d = await apiFetch('/admin/analytics');
        setAnalytics(d);
      } else if (activeTab === 'inquiries') {
        const d = await apiFetch('/admin/inquiries');
        setInquiriesData(d);
      } else if (activeTab === 'jobs') {
        const [jobsData, seekersData] = await Promise.all([
          apiFetch('/admin/jobs'),
          apiFetch(`/admin/job-seekers${jobSeekerSearch ? `?q=${encodeURIComponent(jobSeekerSearch)}` : ''}`)
        ]);
        setJobsQueue(jobsData);
        setJobSeekers(seekersData.seekers || []);
      } else if (activeTab === 'deletions') {
        const d = await apiFetch('/admin/deletion-requests');
        setDeletionRequests(d.requests || []);
      } else if (activeTab === 'audit') {
        const d = await apiFetch('/admin/audit-logs');
        setAuditLogs(d.logs || []);
      } else if (activeTab === 'content') {
        const d = await apiFetch('/content');
        setContentPages(d.pages || []);
      } else if (activeTab === 'users') {
        const d = await apiFetch('/admin/users');
        setUsersList(d.users || []);
      } else if (activeTab === 'team') {
        const d = await apiFetch('/admin/team');
        setTeamMembers(d.members || []);
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  useEffect(() => {
    if (allowedTabIds.length > 0 && !allowedTabIds.includes(tab)) {
      setTab(allowedTabIds[0]);
    }
  }, [user?.role, tab, allowedTabIds]);

  useEffect(() => {
    document.title = 'Admin & Governance — Gujranwala Software House Association';
    if (allowedTabIds.includes(tab)) {
      loadTab(tab);
    }
  }, [tab, user?.role]);

  const DECISION_COPY = {
    reject: { title: 'Reject listing', confirmLabel: 'Reject listing', tone: 'danger' },
    more_info: { title: 'Request more information', confirmLabel: 'Request info', tone: 'warn' },
    reject_edits: { title: 'Reject profile edits', confirmLabel: 'Reject edits', tone: 'danger' }
  };

  async function decideListing(id, decision) {
    if (DECISION_COPY[decision]) {
      setDecisionReason('');
      setDecisionModal({
        target: 'listing',
        id,
        decision,
        ...DECISION_COPY[decision],
        description: 'The reason is emailed to the company and kept in the admin-only moderation history.'
      });
      return;
    }
    try {
      await apiFetch(`/admin/listings/${id}/decide`, {
        method: 'POST',
        body: JSON.stringify({ decision, reason: '' })
      });
      setMsg({ type: 'success', text: `Action "${decision}" recorded in audit log.` });
      loadTab('moderation');
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  async function submitDecision(e) {
    e.preventDefault();
    const reason = decisionReason.trim();
    if (!reason || !decisionModal) return;
    const modal = decisionModal;
    setDecisionModal(null);
    setDecisionReason('');
    try {
      if (modal.target === 'listing') {
        await apiFetch(`/admin/listings/${modal.id}/decide`, { method: 'POST', body: JSON.stringify({ decision: modal.decision, reason }) });
        setMsg({ type: 'success', text: `Action "${modal.decision}" recorded in audit log.` });
        loadTab('moderation');
      } else {
        await apiFetch(`/admin/jobs/${modal.id}/decide`, { method: 'POST', body: JSON.stringify({ decision: modal.decision, reason }) });
        setMsg({ type: 'success', text: `Job ${modal.decision === 'reject' ? 'rejected' : 'returned for changes'}.` });
        loadTab('jobs');
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  async function decideVerification(id, decision) {
    const reason = decision === 'approved' ? 'Verified' : window.prompt('Enter reason:') || '';
    try {
      await apiFetch(`/admin/verifications/${id}/decide`, {
        method: 'POST',
        body: JSON.stringify({ decision, reason })
      });
      setMsg({ type: 'success', text: `Verification ${decision}.` });
      loadTab('moderation');
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  async function decideReport(id, action) {
    const resolutionNote = window.prompt('Enter resolution note:') || '';
    try {
      await apiFetch(`/admin/reports/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ action, resolutionNote })
      });
      setMsg({ type: 'success', text: `Report updated (${action}).` });
      loadTab('moderation');
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  async function decideJob(id, decision) {
    if (decision !== 'approve') {
      setDecisionReason('');
      setDecisionModal({
        target: 'job',
        id,
        decision,
        title: decision === 'reject' ? 'Reject job' : 'Request changes',
        confirmLabel: decision === 'reject' ? 'Reject job' : 'Request changes',
        tone: decision === 'reject' ? 'danger' : 'warn',
        description: 'The reason is emailed to the company and recorded in the audit log.'
      });
      return;
    }
    try {
      await apiFetch(`/admin/jobs/${id}/decide`, { method: 'POST', body: JSON.stringify({ decision, reason: '' }) });
      setMsg({ type: 'success', text: 'Job approved and now live.' });
      loadTab('jobs');
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  async function toggleSeekerSuspend(seeker) {
    try {
      const res = await apiFetch(`/admin/job-seekers/${seeker._id}/suspend`, {
        method: 'PATCH',
        body: JSON.stringify({ suspended: !seeker.jobSeekerSuspended })
      });
      setJobSeekers((prev) => prev.map((s) => (s._id === seeker._id ? { ...s, jobSeekerSuspended: res.user.jobSeekerSuspended } : s)));
      setMsg({ type: 'success', text: `${seeker.name || seeker.email} ${res.user.jobSeekerSuspended ? 'suspended' : 'reinstated'}.` });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  async function searchJobSeekers(e) {
    e.preventDefault();
    try {
      const d = await apiFetch(`/admin/job-seekers?q=${encodeURIComponent(jobSeekerSearch)}`);
      setJobSeekers(d.seekers || []);
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  async function updateMembership(companyId, membershipStatus, membershipFeeStatus) {
    try {
      await apiFetch(`/admin/memberships/${companyId}`, {
        method: 'PATCH',
        body: JSON.stringify({ membershipStatus, membershipFeeStatus })
      });
      setMsg({ type: 'success', text: 'Membership & verification badge synced.' });
      loadTab('memberships');
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  async function createCategory(e) {
    e.preventDefault();
    try {
      const res = await apiFetch('/taxonomy/categories', { method: 'POST', body: JSON.stringify(newCat) });
      if (res?.category) {
        setTaxonomy((prev) => ({
          ...prev,
          categories: [res.category, ...(prev.categories || [])],
        }));
      }
      setNewCat({ name: '', type: 'service', parentId: '' });
      setMsg({ type: 'success', text: 'Category added.' });
      await loadTab('taxonomy');
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  async function mergeCategories(e) {
    e.preventDefault();
    try {
      const res = await apiFetch('/taxonomy/categories/merge', { method: 'POST', body: JSON.stringify(mergeForm) });
      setMsg({ type: 'success', text: res.message });
      loadTab('taxonomy');
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  async function retireCategory(category) {
    if (!window.confirm(`Remove "${category.name}" from the taxonomy? It will no longer be selectable, but existing companies keep it.`)) return;
    try {
      const res = await apiFetch(`/taxonomy/categories/${category._id}/retire`, { method: 'POST' });
      setMsg({ type: 'success', text: res.message || 'Category removed.' });
      loadTab('taxonomy');
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  async function freezeCategory(category) {
    try {
      const res = await apiFetch(`/taxonomy/categories/${category._id}/freeze`, {
        method: 'PATCH',
        body: JSON.stringify({ isFrozen: !category.isFrozen })
      });
      setMsg({
        type: 'success',
        text: res.category.isFrozen
          ? `"${res.category.name}" is frozen and hidden from public lists.`
          : `"${res.category.name}" is active again.`
      });
      loadTab('taxonomy');
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  async function saveCategoryEdit(e) {
    e.preventDefault();
    if (!taxonomyEdit) return;
    try {
      const res = await apiFetch(`/taxonomy/categories/${taxonomyEdit._id}`, {
        method: 'PUT',
        body: JSON.stringify({ name: taxonomyEdit.name, description: taxonomyEdit.description })
      });
      setMsg({ type: 'success', text: `Category "${res.category.name}" updated.` });
      setTaxonomyEdit(null);
      loadTab('taxonomy');
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  async function removeUser(target) {
    if (!window.confirm(`Remove ${target.name || target.email}? This cannot be undone.`)) return;
    try {
      const res = await apiFetch(`/admin/users/${target._id}`, { method: 'DELETE' });
      setMsg({ type: 'success', text: res.message });
      loadTab('users');
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  function startEditTeamMember(m) {
    setEditingTeamId(m._id);
    setTeamForm({
      name: m.name || '',
      role: m.role || '',
      company: m.company || '',
      description: m.description || '',
      photoUrl: m.photoUrl || '',
      socialLinks: {
        linkedin: m.socialLinks?.linkedin || '',
        facebook: m.socialLinks?.facebook || '',
        twitter: m.socialLinks?.twitter || '',
        github: m.socialLinks?.github || '',
        instagram: m.socialLinks?.instagram || '',
        website: m.socialLinks?.website || ''
      }
    });
  }

  function cancelEditTeamMember() {
    setEditingTeamId(null);
    setTeamForm(EMPTY_TEAM_FORM);
  }

  async function addTeamMember(e) {
    e.preventDefault();
    setTeamBusy(true);
    try {
      if (editingTeamId) {
        const res = await apiFetch(`/admin/team/${editingTeamId}`, { method: 'PUT', body: JSON.stringify(teamForm) });
        setTeamMembers((prev) => prev.map((m) => (m._id === editingTeamId ? res.member : m)));
        setEditingTeamId(null);
        setTeamForm(EMPTY_TEAM_FORM);
        setMsg({ type: 'success', text: `${res.member.name} updated.` });
      } else {
        const res = await apiFetch('/admin/team', { method: 'POST', body: JSON.stringify(teamForm) });
        setTeamMembers((prev) => [...prev, res.member]);
        setTeamForm(EMPTY_TEAM_FORM);
        setMsg({ type: 'success', text: `${res.member.name} added to the About Us team section.` });
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setTeamBusy(false);
    }
  }

  async function removeTeamMember(member) {
    if (!window.confirm(`Remove ${member.name} from the team section?`)) return;
    try {
      const res = await apiFetch(`/admin/team/${member._id}`, { method: 'DELETE' });
      setTeamMembers((prev) => prev.filter((m) => m._id !== member._id));
      setMsg({ type: 'success', text: res.message });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  async function handleTeamPhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setMsg({ type: 'error', text: 'Only PNG, JPG or WEBP photos are allowed.' });
      return;
    }
    try {
      const { compressImage } = await import('../utils/image');
      const small = await compressImage(file, { maxDimension: 256, quality: 0.8 });
      setTeamForm((prev) => ({ ...prev, photoUrl: small }));
    } catch {
      setMsg({ type: 'error', text: 'That image could not be read. Please use a PNG, JPG or WEBP.' });
    }
  }

  async function runCsvImport() {
    try {
      const res = await apiFetch('/admin/import-csv', { method: 'POST', body: JSON.stringify({ csvText }) });
      setMsg({ type: 'success', text: `Imported ${res.importedCount ?? 0} companies. Errors: ${res.errors?.length || 0}` });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  async function openPageEditor(slug) {
    const d = await apiFetch(`/content/${slug}`);
    setSelectedPage(d.page);
  }

  async function saveContentPage(e) {
    e.preventDefault();
    const d = await apiFetch(`/content/${selectedPage.slug}`, {
      method: 'PUT',
      body: JSON.stringify({ title: selectedPage.title, content: selectedPage.content })
    });
    setSelectedPage(d.page);
    setMsg({ type: 'success', text: `Saved ${d.page.title} (v${d.page.version}).` });
    loadTab('content');
  }

  async function changeUserRole(userId, role) {
    try {
      await apiFetch(`/admin/users/${userId}/role`, { method: 'PATCH', body: JSON.stringify({ role }) });
      setMsg({ type: 'success', text: 'User role updated.' });
      loadTab('users');
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  async function setupMfa() {
    const d = await apiFetch('/auth/mfa/setup', { method: 'POST' });
    setMfaSetup(d);
  }

  async function enableMfa() {
    try {
      await apiFetch('/auth/mfa/enable', { method: 'POST', body: JSON.stringify({ totpCode: mfaCode }) });
      setMsg({ type: 'success', text: 'MFA enabled on your admin account!' });
      setMfaSetup(null);
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  }

  function renderUserTable(title, list) {
    return (
      <Card className="p-6 overflow-x-auto">
        <div className="flex items-baseline justify-between gap-3 mb-4">
          <h2 className="font-semibold text-purple-950">{title}</h2>
          <span className="text-xs font-semibold text-lavender-700 tabular-nums">{list.length}</span>
        </div>
        {list.length === 0 ? (
          <p className="text-sm text-lavender-700">No accounts in this group.</p>
        ) : (
          <table className="w-full text-xs text-left">
            <thead className="uppercase text-lavender-700 border-b border-cream-200">
              <tr>
                <th className="py-2.5 pr-3">Name</th>
                <th className="py-2.5 pr-3">Email</th>
                <th className="py-2.5 pr-3">Company</th>
                <th className="py-2.5 pr-3">Role</th>
                <th className="py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-100">
              {list.map((u) => (
                <tr key={u._id}>
                  <td className="py-2.5 pr-3 font-semibold text-purple-950">{u.name}</td>
                  <td className="py-2.5 pr-3 text-ink-900">{u.email}</td>
                  <td className="py-2.5 pr-3 text-ink-900">{u.companyId?.name || '—'}</td>
                  <td className="py-2.5 pr-3">
                    <select
                      value={u.role}
                      onChange={(e) => changeUserRole(u._id, e.target.value)}
                      className="border border-cream-200 rounded-lg px-2 py-1 bg-white text-purple-900 focus:outline-none focus:ring-2 focus:ring-lavender-500"
                    >
                      {['buyer', 'company_user', 'moderator', 'membership_officer', 'content_editor', 'auditor', 'governance_committee', 'super_admin'].map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() => removeUser(u)}
                      className="px-2.5 py-1 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-lg transition-colors"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    );
  }

  const queueCounts = {
    pendingListings: queue.pendingListings.length,
    pendingEdits: queue.pendingEdits.length,
    pendingVerifications: queue.pendingVerifications.length,
    reports: queue.reports.length,
    pendingJobs: queue.jobStats?.pendingJobs ?? 0
  };

  const navGroups = NAV_GROUPS
    .map((group) => ({ ...group, items: group.items.filter((item) => allowedTabIds.includes(item.id)) }))
    .filter((group) => group.items.length > 0);

  const activeTabMeta = ALL_TABS.find((t) => t.id === tab);
  const activeTitle = tab === 'overview'
    ? 'Overview'
    : (tab === 'moderation' && modFilter !== 'all'
      ? (NAV_GROUPS[1].items.find((i) => i.filter === modFilter)?.label || activeTabMeta?.label)
      : activeTabMeta?.label) || 'Console';

  const filteredMemberships = memberships.filter((c) => {
    const q = companySearch.trim().toLowerCase();
    return !q || `${c.name || ''} ${c.email || ''}`.toLowerCase().includes(q);
  });
  const filteredInquiryCompanies = (inquiriesData?.byCompany || []).filter((row) => {
    const q = companySearch.trim().toLowerCase();
    return !q || `${row.name || ''} ${row.email || ''}`.toLowerCase().includes(q);
  });
  const paidMembers = memberships.filter((c) => c.membershipFeeStatus === 'paid').length;
  const emailVerifiedCompanies = memberships.filter((c) => c.verificationLevel && c.verificationLevel !== 'unverified').length;

  if (!user || allowedTabIds.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center animate-fadein">
        <Card className="p-8">
          <Shield className="w-10 h-10 text-ink-900 mx-auto mb-3" strokeWidth={1.5} />
          <h1 className="text-xl font-semibold text-purple-950 mb-2">Staff Access Required</h1>
          <p className="text-sm text-lavender-700">
            Your current account role does not have access to the GSHA Governance Console.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className={`admin-console ${adminTheme === 'dark' ? 'admin-dark' : 'admin-light'} min-h-screen bg-ink-950 text-sand-50`}>
      <div className="mx-auto max-w-[1600px] lg:flex">
        {/* Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-72 shrink-0 bg-ink-900 border-r border-white/10 h-screen sticky top-0 overflow-y-auto px-4 py-6">
          <div className="px-2 mb-7 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <img
                src={adminTheme === 'dark' ? '/gsha-logo-footer.png' : '/gsha-logo.png'}
                alt="Gujranwala Software House Association"
                className="h-9 w-auto max-w-[10.5rem] object-contain object-left"
              />
              <div className="text-xs text-ink-200/70 mt-1.5">Admin console</div>
            </div>
            <button
              type="button"
              onClick={toggleAdminTheme}
              aria-label={adminTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={adminTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="p-2 rounded-lg border border-white/10 text-ink-200 hover:text-sand-50 hover:bg-white/5 transition-colors shrink-0"
            >
              {adminTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          <nav className="flex-1 space-y-2">
            {navGroups.map((group, gi) => {
              const isCollapsible = Boolean(group.label);
              const hasActiveItem = group.items.some((item) => tab === item.id && (item.id !== 'moderation' || modFilter === (item.filter || 'all')));
              const isOpen = !isCollapsible || Boolean(openNavGroups[group.label]) || hasActiveItem;
              const groupCount = group.items.reduce((sum, item) => sum + (item.badge ? (queueCounts[item.badge] || 0) : 0), 0);

              return (
                <div key={`${group.label || 'main'}-${gi}`}>
                  {isCollapsible && (
                    <button
                      type="button"
                      onClick={() => toggleNavGroup(group.label)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[11px] font-semibold uppercase tracking-wider text-ink-200/60 hover:text-sand-50 hover:bg-white/5 transition-colors"
                    >
                      <span className="truncate">{group.label}</span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {!isOpen && groupCount > 0 && (
                          <span className="min-w-[1.15rem] h-4 px-1 rounded-full bg-rust-700 text-sand-50 text-[10px] font-bold flex items-center justify-center tabular-nums">
                            {groupCount}
                          </span>
                        )}
                        <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                      </span>
                    </button>
                  )}
                  {isOpen && (
                    <div className={`space-y-0.5 ${isCollapsible ? 'mt-0.5 pl-1' : ''}`}>
                      {group.items.map((item) => {
                        const active = tab === item.id && (item.id !== 'moderation' || modFilter === (item.filter || 'all'));
                        const count = item.badge ? queueCounts[item.badge] : 0;
                        const Icon = item.Icon;
                        return (
                          <button
                            key={`${item.id}-${item.filter || 'main'}`}
                            type="button"
                            onClick={() => selectTab(item.id, item.filter)}
                            aria-current={active ? 'page' : undefined}
                            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-left ${
                              active ? 'bg-white/10 text-sand-50' : 'text-ink-200/80 hover:bg-white/5 hover:text-sand-50'
                            }`}
                          >
                            <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-rust-400' : 'text-ink-200/60'}`} />
                            <span className="flex-1 min-w-0 truncate">{item.label}</span>
                            {count > 0 && (
                              <span className="admin-count-badge shrink-0 min-w-[1.25rem] h-5 px-1.5 rounded-full bg-rust-700 text-sand-50 text-[11px] font-bold flex items-center justify-center tabular-nums">{count}</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="mt-4 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={() => selectTab('settings')}
              aria-current={tab === 'settings' ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-left ${
                tab === 'settings' ? 'bg-white/10 text-sand-50' : 'text-ink-200/80 hover:bg-white/5 hover:text-sand-50'
              }`}
            >
              <Settings className={`w-4 h-4 shrink-0 ${tab === 'settings' ? 'text-rust-400' : 'text-ink-200/60'}`} />
              <span>Settings</span>
            </button>
          </div>

          <Link
            to="/profile"
            className="mt-3 pt-4 border-t border-white/10 flex items-center gap-3 px-2 py-2 -mx-1 rounded-xl hover:bg-white/5 transition-colors"
            title="Open profile settings"
          >
            <div className="w-9 h-9 rounded-full bg-rust-700 text-sand-50 font-bold flex items-center justify-center shrink-0">
              {(user?.name || 'G').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold truncate">{user?.name}</div>
              <div className="text-xs text-ink-200/60 truncate">{formatEnum(user?.role)}</div>
            </div>
          </Link>
        </aside>

        {/* Main */}
        <div className="flex-1 min-w-0">
          <div className="px-4 sm:px-6 lg:px-10 py-5 lg:py-8">
            {/* Top bar */}
            <div className="flex flex-wrap items-center gap-3 lg:gap-5 mb-6">
              <h1 className="text-2xl sm:text-3xl font-bold text-sand-50 flex-1 min-w-0 truncate">{activeTitle}</h1>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-ink-200/50 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={companySearch}
                  onChange={(e) => setCompanySearch(e.target.value)}
                  placeholder="Search companies or emails"
                  aria-label="Search companies or emails"
                  className="w-full bg-transparent border border-white/15 rounded-lg pl-9 pr-3 py-2 text-sm text-sand-50 placeholder:text-ink-200/40 focus:outline-none focus:border-rust-500"
                />
              </div>
              <a href="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-200/80 hover:text-sand-50 whitespace-nowrap">
                View public site <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={toggleAdminTheme}
                aria-label={adminTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                title={adminTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                className="lg:hidden p-2 rounded-lg border border-white/10 text-ink-200 hover:text-sand-50 hover:bg-white/5 transition-colors shrink-0"
              >
                {adminTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>

            {/* Mobile nav */}
            <div className="lg:hidden -mx-4 sm:-mx-6 px-4 sm:px-6 mb-5 overflow-x-auto no-scrollbar">
              <div className="flex gap-2 w-max pb-1">
                {navGroups.flatMap((group) => group.items).map((item) => {
                  const active = tab === item.id && (item.id !== 'moderation' || modFilter === (item.filter || 'all'));
                  const Icon = item.Icon;
                  return (
                    <button
                      key={`m-${item.id}-${item.filter || 'main'}`}
                      type="button"
                      onClick={() => selectTab(item.id, item.filter)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border whitespace-nowrap transition-colors ${
                        active ? 'bg-rust-700 text-sand-50 border-rust-700' : 'bg-ink-900 text-ink-200 border-white/15 hover:text-sand-50'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" /> {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {msg.text && (
              <div
                className={`p-3.5 rounded-xl text-sm mb-6 flex items-center gap-2 border ${
                  msg.type === 'success' ? 'bg-sage-50 text-sage-800 border-sage-200' : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}
              >
                {msg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                <span>{msg.text}</span>
              </div>
            )}

            <div className="admin-tab-content pb-10" data-detail={companyDetail ? 'true' : 'false'}>

      {/* OVERVIEW */}
      {tab === 'overview' && (() => {
        const pendingListingsCount = queueCounts.pendingListings ?? 0;
        const pendingVerificationsCount = queueCounts.pendingVerifications ?? 0;
        const pendingEditsCount = queueCounts.pendingEdits ?? 0;
        const reportsCount = queueCounts.reports ?? 0;
        const pendingJobsCount = queue.jobStats?.pendingJobs ?? 0;
        const totalWaiting = pendingListingsCount + pendingVerificationsCount + pendingEditsCount + reportsCount + pendingJobsCount;

        // Real oldest waiting age across pending queues
        const waitingDates = [
          ...(queue.pendingListings || []).map((c) => c.createdAt),
          ...(queue.pendingVerifications || []).map((v) => v.createdAt),
          ...(queue.reports || []).map((r) => r.createdAt)
        ]
          .filter(Boolean)
          .map((d) => new Date(d).getTime())
          .filter((t) => Number.isFinite(t));
        const oldestDays = waitingDates.length
          ? Math.max(0, Math.floor((Date.now() - Math.min(...waitingDates)) / (1000 * 60 * 60 * 24)))
          : null;

        // Real moderation decisions in the last 7 days from audit logs
        const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
        const reviewedThisWeek = (auditLogs || []).filter((log) => {
          const ts = new Date(log.createdAt || log.timestamp || 0).getTime();
          return ts >= weekAgo && /^(LISTING_|VERIFICATION_|REPORT_|JOB_)/.test(String(log.action || ''));
        }).length;

        const totalCompanies = memberships.length;
        const verifiedCompanies = memberships.filter((c) =>
          ['business_verified', 'association_member'].includes(c.verificationLevel) || c.verificationStatus === 'verified'
        ).length;
        const monthAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
        const newCompanies30d = memberships.filter((c) => {
          const ts = new Date(c.createdAt || 0).getTime();
          return Number.isFinite(ts) && ts >= monthAgo;
        }).length;
        const totalInquiries = queue.inquiriesCount ?? analytics?.totalInquiries ?? 0;

        const queueChips = [
          { label: 'Listings', count: pendingListingsCount, onClick: () => selectTab('moderation', 'listings') },
          { label: 'Verification', count: pendingVerificationsCount, onClick: () => selectTab('moderation', 'verification') },
          { label: 'Edits', count: pendingEditsCount, onClick: () => selectTab('moderation', 'edits') },
          { label: 'Reports', count: reportsCount, onClick: () => selectTab('moderation', 'reports') },
          { label: 'Jobs', count: pendingJobsCount, onClick: () => selectTab('jobs') }
        ];

        const firstActiveQueue = () => {
          if (pendingListingsCount > 0) return selectTab('moderation', 'listings');
          if (pendingVerificationsCount > 0) return selectTab('moderation', 'verification');
          if (pendingEditsCount > 0) return selectTab('moderation', 'edits');
          if (reportsCount > 0) return selectTab('moderation', 'reports');
          if (pendingJobsCount > 0) return selectTab('jobs');
          return selectTab('moderation', 'all');
        };

        return (
          <div className="space-y-4">
            {/* Row 1: Needs your review (2 cols) + Oldest waiting + Reviewed this week */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
              <div className="lg:col-span-2 bg-ink-900 border border-white/15 rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-sm text-ink-200/80">
                    {totalWaiting > 0 && <span className="w-2 h-2 rounded-full bg-rust-500 shrink-0" />}
                    <span>Needs your review</span>
                  </div>
                  <div className="flex flex-wrap items-baseline gap-2.5 mt-2">
                    <span className="text-4xl font-bold text-sand-50 tabular-nums leading-none">{totalWaiting}</span>
                    <span className="text-sm text-ink-200/70">
                      {totalWaiting === 1 ? 'item waiting across all queues' : 'items waiting across all queues'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-4">
                    {queueChips.map((chip) => (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={chip.onClick}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                          chip.count > 0
                            ? 'border-rust-500/80 text-sand-50 bg-rust-700/10 hover:bg-rust-700/20'
                            : 'border-white/15 text-ink-200/70 hover:text-sand-50 hover:border-white/30'
                        }`}
                      >
                        <span>{chip.label}</span>
                        <span className={`font-semibold tabular-nums ${chip.count > 0 ? 'text-rust-300' : 'text-ink-200/50'}`}>
                          {chip.count}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={firstActiveQueue}
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-rust-700 hover:bg-rust-600 text-white text-sm font-semibold transition-colors shadow-sm"
                  >
                    Start reviewing
                  </button>
                </div>
              </div>

              <div className="bg-ink-900 border border-white/15 rounded-2xl p-5 flex flex-col justify-between">
                <div>
                  <div className="text-sm text-ink-200/80">Oldest waiting</div>
                  <div className="text-3xl font-bold text-sand-50 mt-2 tabular-nums">
                    {oldestDays === null ? 'All clear' : oldestDays === 0 ? 'Today' : `${oldestDays} ${oldestDays === 1 ? 'day' : 'days'}`}
                  </div>
                </div>
                <div className="text-xs text-ink-200/60 mt-4">Aim to decide within 2 working days</div>
              </div>

              <div className="bg-ink-900 border border-white/15 rounded-2xl p-5 flex flex-col justify-between">
                <div>
                  <div className="text-sm text-ink-200/80">Reviewed this week</div>
                  <div className="text-3xl font-bold text-sand-50 mt-2 tabular-nums">{reviewedThisWeek}</div>
                </div>
                <div className="text-xs text-ink-200/60 mt-4">Moderation decisions in the last 7 days</div>
              </div>
            </div>

            {/* Row 2: 4 KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <button
                type="button"
                onClick={() => selectTab('memberships')}
                className="text-left bg-ink-900 border border-white/15 rounded-2xl p-5 hover:border-rust-500/60 transition-colors"
              >
                <div className="text-sm text-ink-200/80">Verified by GSHA</div>
                <div className="text-3xl font-bold text-sand-50 mt-2 tabular-nums">
                  {verifiedCompanies} <span className="text-xl font-semibold text-ink-200/60">of {totalCompanies}</span>
                </div>
                <div className="text-xs text-ink-200/60 mt-1.5">{emailVerifiedCompanies} have verified email</div>
              </button>

              <button
                type="button"
                onClick={() => selectTab('memberships')}
                className="text-left bg-ink-900 border border-white/15 rounded-2xl p-5 hover:border-rust-500/60 transition-colors"
              >
                <div className="text-sm text-ink-200/80">Paid members</div>
                <div className="text-3xl font-bold text-sand-50 mt-2 tabular-nums">
                  {paidMembers} <span className="text-xl font-semibold text-ink-200/60">of {totalCompanies}</span>
                </div>
                <div className="text-xs text-ink-200/60 mt-1.5">Active GSHA membership</div>
              </button>

              <button
                type="button"
                onClick={() => selectTab('inquiries')}
                className="text-left bg-ink-900 border border-white/15 rounded-2xl p-5 hover:border-rust-500/60 transition-colors"
              >
                <div className="text-sm text-ink-200/80">Buyer inquiries</div>
                <div className="text-3xl font-bold text-sand-50 mt-2 tabular-nums">{totalInquiries}</div>
                <div className="text-xs text-ink-200/60 mt-1.5">Total directory inquiries</div>
              </button>

              <button
                type="button"
                onClick={() => selectTab('memberships')}
                className="text-left bg-ink-900 border border-white/15 rounded-2xl p-5 hover:border-rust-500/60 transition-colors"
              >
                <div className="text-sm text-ink-200/80">New companies</div>
                <div className="text-3xl font-bold text-sand-50 mt-2 tabular-nums">{newCompanies30d}</div>
                <div className="text-xs text-ink-200/60 mt-1.5">Last 30 days</div>
              </button>
            </div>

            {/* Row 3: Compact Jobs Summary Strip */}
            <button
              type="button"
              onClick={() => selectTab('jobs')}
              className="w-full text-left bg-ink-900 border border-white/15 rounded-2xl px-5 py-3.5 hover:border-rust-500/60 transition-colors flex flex-wrap items-center gap-x-6 gap-y-2 text-sm"
            >
              <span className="text-ink-200/70 font-medium">Jobs</span>
              <span className="text-sand-50 font-semibold tabular-nums">{queue.jobStats?.liveJobs ?? 0} live</span>
              <span className="text-sand-50 font-semibold tabular-nums">{queue.jobStats?.applicationsThisWeek ?? 0} applications this week</span>
              <span className="text-sand-50 font-semibold tabular-nums">
                {queue.jobStats?.jobSeekers ?? 0} {(queue.jobStats?.jobSeekers ?? 0) === 1 ? 'job seeker' : 'job seekers'}
              </span>
            </button>

            <section className="bg-ink-900 border border-white/15 rounded-2xl">
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
              <h2 className="font-semibold text-sand-50">Needs attention</h2>
              <button type="button" onClick={() => selectTab('moderation', 'all')} className="text-sm font-medium text-rust-400 hover:text-rust-300 whitespace-nowrap">Open all queues</button>
            </div>
            <div className="divide-y divide-white/10">
              {queue.pendingListings[0] && (
                <div className="flex flex-wrap items-center gap-3 px-5 py-4">
                  <span className="px-2.5 py-0.5 rounded-full border border-white/20 text-xs text-ink-200 whitespace-nowrap">New listing</span>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sand-50 truncate">{queue.pendingListings[0].name}</div>
                    <div className="text-xs text-ink-200/70 truncate">
                      {[queue.pendingListings[0].city, queue.pendingListings[0].email, queue.pendingListings[0].website].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                  <button onClick={() => selectTab('moderation', 'listings')} className="px-4 py-1.5 rounded-lg border border-white/25 text-sm font-semibold text-sand-50 hover:bg-white/5 whitespace-nowrap">Review</button>
                </div>
              )}
              {queue.reports[0] && (
                <div className="flex flex-wrap items-center gap-3 px-5 py-4">
                  <span className="px-2.5 py-0.5 rounded-full border border-rust-500/40 text-xs text-rust-300 whitespace-nowrap capitalize">{String(queue.reports[0].reason || 'report').replace(/_/g, ' ')}</span>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sand-50 truncate">{queue.reports[0].companyId?.name || 'Company report'}</div>
                    <div className="text-xs text-ink-200/70 line-clamp-2">{queue.reports[0].details}</div>
                  </div>
                  <button onClick={() => selectTab('moderation', 'reports')} className="px-4 py-1.5 rounded-lg border border-white/25 text-sm font-semibold text-sand-50 hover:bg-white/5 whitespace-nowrap">Review</button>
                </div>
              )}
              {!queue.pendingListings.length && !queue.reports.length && (
                <div className="px-5 py-8 text-center text-sm text-ink-200/60">Nothing needs your attention right now.</div>
              )}
            </div>
          </section>

          <section className="bg-ink-900 border border-white/10 rounded-2xl">
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
              <h2 className="font-semibold text-sand-50">Recent activity</h2>
              <button type="button" onClick={() => selectTab('audit')} className="text-sm font-medium text-rust-400 hover:text-rust-300 whitespace-nowrap">View audit log</button>
            </div>
            <div className="divide-y divide-white/10">
              {auditLogs.slice(0, 4).map((log) => (
                <div key={log._id} className="flex flex-wrap items-start justify-between gap-2 px-5 py-3.5">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-sand-50">{auditActionLabel(log.action)}</div>
                    <div className="text-xs text-ink-200/70 truncate">{log.actorEmail}</div>
                  </div>
                  <div className="text-xs text-ink-200/60 whitespace-nowrap shrink-0">
                    {new Date(log.createdAt).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              ))}
              {!auditLogs.length && <div className="px-5 py-8 text-center text-sm text-ink-200/60">No recent activity.</div>}
            </div>
          </section>
        </div>
        );
      })()}

      {/* MODERATION QUEUE */}
      {tab === 'moderation' && (
        <div className="space-y-6">
          <Card className={`p-6 ${modFilter === 'all' || modFilter === 'listings' ? '' : 'hidden'}`}>
            <h2 className="font-semibold text-purple-950 mb-4">Pending Company Listings ({queue.pendingListings.length})</h2>
            {queue.pendingListings.length === 0 ? (
              <p className="text-xs text-lavender-700">No pending listings.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-cream-200 text-xs font-semibold uppercase tracking-wider text-lavender-700">
                      <th className="py-3 pr-4">Company Name</th>
                      <th className="py-3 pr-4">Date</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream-100">
                    {queue.pendingListings.map((c) => {
                      const conflict = isConflict(c._id);
                      const createdDate = c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '—';
                      const statusCls = c.listingStatus === 'more_info_requested'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : c.listingStatus === 'rejected'
                          ? 'bg-rose-50 text-rose-800 border-rose-200'
                          : 'bg-lavender-100 text-purple-900 border-lavender-200';
                      return (
                        <tr
                          key={c._id}
                          onClick={() => openCompanyDetail(c._id)}
                          className="cursor-pointer hover:bg-cream-50/60 transition-colors"
                        >
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-full bg-purple-900 text-cream-50 font-semibold text-xs flex items-center justify-center shrink-0 overflow-hidden">
                                {c.logoUrl ? (
                                  <img src={c.logoUrl} alt={c.name} className="w-full h-full object-cover" />
                                ) : (
                                  (c.name || 'C').slice(0, 2).toUpperCase()
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="font-semibold text-purple-950 truncate">{c.name}</div>
                                <div className="text-xs text-lavender-700 truncate">{c.city || '—'}{c.email ? ` · ${c.email}` : ''}</div>
                                {conflict && <div className="text-[11px] text-rose-700 font-semibold">Conflict of interest</div>}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-xs text-lavender-700 whitespace-nowrap tabular-nums">
                            {createdDate}
                          </td>
                          <td className="py-3 pr-4 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusCls}`}>
                              {formatEnum(c.listingStatus || 'pending_review')}
                            </span>
                          </td>
                          <td className="py-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <div className="relative inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openCompanyDetail(c._id)}
                                className="px-3 py-1.5 rounded-lg border border-cream-200 text-xs font-semibold text-purple-950 hover:bg-cream-50 transition-colors"
                              >
                                View
                              </button>
                              <button
                                type="button"
                                aria-label={`Actions for ${c.name}`}
                                aria-expanded={modMenuId === `listing-${c._id}`}
                                onClick={() => setModMenuId(modMenuId === `listing-${c._id}` ? null : `listing-${c._id}`)}
                                className="p-1.5 rounded-lg border border-cream-200 text-purple-900 hover:bg-cream-50 transition-colors"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>
                              {modMenuId === `listing-${c._id}` && (
                                <div className="absolute right-0 top-full mt-1 w-52 bg-white border border-cream-200 rounded-xl shadow-lg py-1 z-30 text-sm text-left">
                                  <button type="button" onClick={() => { setModMenuId(null); window.open(`/company/${c.slug}`, '_blank'); }} className="w-full text-left px-4 py-2 text-purple-950 hover:bg-cream-50">View company page ↗</button>
                                  <button type="button" onClick={() => { setModMenuId(null); openCompanyDetail(c._id); }} className="w-full text-left px-4 py-2 text-purple-950 hover:bg-cream-50">View details</button>
                                  <div className="my-1 border-t border-cream-100" />
                                  <button type="button" disabled={conflict} onClick={() => { setModMenuId(null); decideListing(c._id, 'approve'); }} className="w-full text-left px-4 py-2 text-sage-800 hover:bg-sage-50 disabled:opacity-40">Approve</button>
                                  <button type="button" disabled={conflict} onClick={() => { setModMenuId(null); decideListing(c._id, 'more_info'); }} className="w-full text-left px-4 py-2 text-purple-900 hover:bg-cream-50 disabled:opacity-40">Request info</button>
                                  <button type="button" disabled={conflict} onClick={() => { setModMenuId(null); decideListing(c._id, 'reject'); }} className="w-full text-left px-4 py-2 text-rose-700 hover:bg-rose-50 disabled:opacity-40">Reject</button>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card className={`p-6 ${modFilter === 'all' || modFilter === 'edits' ? '' : 'hidden'}`}>
            <h2 className="font-semibold text-purple-950 mb-3">Pending Material Edits ({queue.pendingEdits.length})</h2>
            {queue.pendingEdits.length === 0 ? (
              <p className="text-xs text-lavender-700">No pending material edits.</p>
            ) : (
              <div className="space-y-3">
                {queue.pendingEdits.map((c) => {
                  const conflict = isConflict(c._id);
                  return (
                    <div
                      key={c._id}
                      onClick={() => openCompanyDetail(c._id)}
                      className="border border-cream-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 cursor-pointer transition-colors hover:border-rust-500/50 hover:bg-cream-50/40"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-purple-950">{c.name}</div>
                        <div className="text-xs text-lavender-700">Changed fields: {Object.keys(c.pendingEdits || {}).join(', ')}</div>
                        {conflict && <div className="text-xs text-rose-700 font-semibold mt-1">Conflict of Interest: Another moderator must review.</div>}
                      </div>
                      <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          aria-label={`Actions for ${c.name}`}
                          aria-expanded={modMenuId === `edit-${c._id}`}
                          onClick={() => setModMenuId(modMenuId === `edit-${c._id}` ? null : `edit-${c._id}`)}
                          className="p-2 rounded-lg border border-cream-200 text-purple-900 hover:bg-cream-50 transition-colors"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                        {modMenuId === `edit-${c._id}` && (
                          <div className="absolute right-0 top-full mt-1 w-48 bg-white border border-cream-200 rounded-xl shadow-lg py-1 z-30 text-sm">
                            <button type="button" onClick={() => { setModMenuId(null); openCompanyDetail(c._id); }} className="w-full text-left px-4 py-2 text-purple-950 hover:bg-cream-50">View details</button>
                            <div className="my-1 border-t border-cream-100" />
                            <button type="button" disabled={conflict} onClick={() => { setModMenuId(null); decideListing(c._id, 'approve_edits'); }} className="w-full text-left px-4 py-2 text-sage-800 hover:bg-sage-50 disabled:opacity-40">Approve edits</button>
                            <button type="button" disabled={conflict} onClick={() => { setModMenuId(null); decideListing(c._id, 'reject_edits'); }} className="w-full text-left px-4 py-2 text-rose-700 hover:bg-rose-50 disabled:opacity-40">Reject edits</button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {(modFilter === 'all' || modFilter === 'verification') && (
            <AdminVerificationPanel isConflict={isConflict} />
          )}

          <Card className={`p-6 ${modFilter === 'all' || modFilter === 'verification' ? '' : 'hidden'}`}>
            <h2 className="font-semibold text-purple-950 mb-3">Business Verification Queue ({queue.pendingVerifications.length})</h2>
            {queue.pendingVerifications.length === 0 ? (
              <p className="text-xs text-lavender-700">No pending verification documents.</p>
            ) : (
              <div className="space-y-3">
                {queue.pendingVerifications.map((v) => {
                  const conflict = isConflict(v.companyId?._id);
                  return (
                    <div
                      key={v._id}
                      onClick={() => v.companyId?._id && openCompanyDetail(v.companyId._id)}
                      className={`border border-cream-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 transition-colors ${v.companyId?._id ? 'cursor-pointer hover:border-rust-500/50 hover:bg-cream-50/40' : ''}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-purple-900 text-cream-50 text-xs font-bold flex items-center justify-center shrink-0 overflow-hidden">
                          {v.companyId?.logoUrl
                            ? <img src={v.companyId.logoUrl} alt={v.companyId.name} className="w-full h-full object-cover" />
                            : (v.companyId?.name || 'C').slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                        <div className="font-bold text-purple-950">{v.companyId?.name} — <span className="uppercase">{v.documentType}</span></div>
                        <div className="text-xs text-lavender-700">
                          Doc #: {v.documentNumber || 'N/A'} · Domain match: {v.domainMatchChecked ? 'Yes' : 'No'} ·{' '}
                          <a
                            href={apiUrl(`/verification/document/${v._id}`)}
                            onClick={async (e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              const res = await fetch(apiUrl(`/verification/document/${v._id}`), { headers: { Authorization: `Bearer ${getToken()}` } });
                              const blob = await res.blob();
                              window.open(URL.createObjectURL(blob), '_blank');
                            }}
                            className="text-purple-700 hover:text-purple-600 underline font-semibold"
                          >
                            View Restricted Document
                          </a>
                        </div>
                        </div>
                      </div>
                      <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          aria-label={`Actions for ${v.companyId?.name || 'verification'}`}
                          aria-expanded={modMenuId === `ver-${v._id}`}
                          onClick={() => setModMenuId(modMenuId === `ver-${v._id}` ? null : `ver-${v._id}`)}
                          className="p-2 rounded-lg border border-cream-200 text-purple-900 hover:bg-cream-50 transition-colors"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                        {modMenuId === `ver-${v._id}` && (
                          <div className="absolute right-0 top-full mt-1 w-48 bg-white border border-cream-200 rounded-xl shadow-lg py-1 z-30 text-sm">
                            <button type="button" disabled={!v.companyId?._id} onClick={() => { setModMenuId(null); openCompanyDetail(v.companyId._id); }} className="w-full text-left px-4 py-2 text-purple-950 hover:bg-cream-50 disabled:opacity-40">View details</button>
                            <div className="my-1 border-t border-cream-100" />
                            <button type="button" disabled={conflict} onClick={() => { setModMenuId(null); decideVerification(v._id, 'approved'); }} className="w-full text-left px-4 py-2 text-sage-800 hover:bg-sage-50 disabled:opacity-40">Approve</button>
                            <button type="button" disabled={conflict} onClick={() => { setModMenuId(null); decideVerification(v._id, 'rejected'); }} className="w-full text-left px-4 py-2 text-rose-700 hover:bg-rose-50 disabled:opacity-40">Reject</button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card className={`p-6 ${modFilter === 'all' || modFilter === 'reports' ? '' : 'hidden'}`}>
            <h2 className="font-semibold text-purple-950 mb-3">Abuse Reports & Appeals ({queue.reports.length})</h2>
            {queue.reports.length === 0 ? (
              <p className="text-xs text-lavender-700">No open reports.</p>
            ) : (
              <div className="space-y-3">
                {queue.reports.map((r) => {
                  const conflict = isConflict(r.companyId?._id);
                  return (
                    <div
                      key={r._id}
                      onClick={() => r.companyId?._id && openCompanyDetail(r.companyId._id)}
                      className={`border border-cream-200 rounded-xl p-4 space-y-2 transition-colors ${r.companyId?._id ? 'cursor-pointer hover:border-rust-500/50 hover:bg-cream-50/40' : ''}`}
                    >
                      <div className="flex flex-wrap justify-between gap-2 text-sm">
                        <div className="min-w-0">
                          <strong className="text-purple-950">{r.companyId?.name}</strong> — <span className="uppercase text-rose-700 text-xs font-bold">{r.reason}</span> <span className="text-lavender-700 text-xs">({r.status})</span>
                        </div>
                        <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            aria-label={`Actions for report on ${r.companyId?.name || 'company'}`}
                            aria-expanded={modMenuId === `report-${r._id}`}
                            onClick={() => setModMenuId(modMenuId === `report-${r._id}` ? null : `report-${r._id}`)}
                            className="p-2 rounded-lg border border-cream-200 text-purple-900 hover:bg-cream-50 transition-colors"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>
                          {modMenuId === `report-${r._id}` && (
                            <div className="absolute right-0 top-full mt-1 w-52 bg-white border border-cream-200 rounded-xl shadow-lg py-1 z-30 text-sm">
                              <button type="button" disabled={!r.companyId?._id} onClick={() => { setModMenuId(null); openCompanyDetail(r.companyId._id); }} className="w-full text-left px-4 py-2 text-purple-950 hover:bg-cream-50 disabled:opacity-40">View details</button>
                              <div className="my-1 border-t border-cream-100" />
                              <button type="button" disabled={conflict} onClick={() => { setModMenuId(null); decideReport(r._id, 'dismiss'); }} className="w-full text-left px-4 py-2 text-purple-900 hover:bg-cream-50 disabled:opacity-40">Dismiss</button>
                              <button type="button" disabled={conflict} onClick={() => { setModMenuId(null); decideReport(r._id, 'takedown'); }} className="w-full text-left px-4 py-2 text-rose-700 hover:bg-rose-50 disabled:opacity-40">Enforce takedown</button>
                              {r.status === 'appealed' && (
                                <button type="button" disabled={conflict} onClick={() => { setModMenuId(null); decideReport(r._id, 'restore_appeal'); }} className="w-full text-left px-4 py-2 text-sage-800 hover:bg-sage-50 disabled:opacity-40">Uphold appeal &amp; restore</button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-purple-900/80">{r.details}</p>
                      {r.appealText && <p className="text-xs bg-lavender-100 border border-lavender-200 p-2.5 rounded-lg text-purple-900"><strong>Company Appeal:</strong> {r.appealText}</p>}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* JOBS & JOB SEEKERS */}
      {tab === 'jobs' && (
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="font-semibold text-purple-950 mb-1">Pending job reviews ({jobsQueue.pending.length})</h2>
            <p className="text-xs text-lavender-700 mb-4">A reason is required when requesting changes or rejecting.</p>
            {jobsQueue.pending.length === 0 ? (
              <p className="text-xs text-lavender-700">No jobs waiting for review.</p>
            ) : (
              <div className="space-y-3">
                {jobsQueue.pending.map((job) => (
                  <div key={job._id} className="border border-cream-200 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-bold text-purple-950 break-words">{job.title}</div>
                        <div className="text-xs text-lavender-700 break-words">
                          {job.companyId?.name || 'Company'} · {job.companyId?.email || ''} · {job.category} · {job.location}
                        </div>
                        <div className="text-xs text-lavender-700 mt-0.5">
                          Posted {new Date(job.createdAt).toLocaleDateString()} · Deadline {job.deadline ? new Date(job.deadline).toLocaleDateString() : '—'}
                          {(job.salaryMin != null || job.salaryMax != null) ? ` · Rs ${job.salaryMin ?? 0} - ${job.salaryMax ?? '…'}` : ''}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 shrink-0">
                        <button onClick={() => decideJob(job._id, 'approve')} className="px-3 py-1.5 bg-sage-600 hover:bg-sage-700 text-white text-xs font-semibold rounded-lg transition-colors">Approve</button>
                        <button onClick={() => decideJob(job._id, 'request_changes')} className="px-3 py-1.5 bg-rust-700 hover:bg-rust-600 text-white text-xs font-semibold rounded-lg transition-colors">Request changes</button>
                        <button onClick={() => decideJob(job._id, 'reject')} className="px-3 py-1.5 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-lg transition-colors">Reject</button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs bg-cream-50/60 border border-cream-200 rounded-lg p-3">
                      {[
                        ['Company is an active member', job.checklist?.companyActiveMember],
                        ['No fees charged to candidates', job.checklist?.noCandidateFees],
                        ['No contact details in the description', job.checklist?.noContactDetails],
                        ['No discriminatory wording', job.checklist?.noDiscriminatoryWording]
                      ].map(([label, ok]) => (
                        <div key={label} className={`flex items-center gap-1.5 ${ok ? 'text-sage-800' : 'text-rose-700 font-semibold'}`}>
                          {ok ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
                          {label}
                        </div>
                      ))}
                    </div>
                    <details className="text-xs text-purple-900">
                      <summary className="cursor-pointer font-semibold text-purple-700">View description</summary>
                      <p className="mt-2 whitespace-pre-line bg-cream-50 border border-cream-100 rounded-lg p-3">{job.description}</p>
                    </details>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {jobsQueue.changesRequested.length > 0 && (
            <Card className="p-6">
              <h2 className="font-semibold text-purple-950 mb-3">Awaiting company changes ({jobsQueue.changesRequested.length})</h2>
              <div className="space-y-2 text-sm">
                {jobsQueue.changesRequested.map((job) => (
                  <div key={job._id} className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-100 pb-2 last:border-0">
                    <span className="text-purple-900 min-w-0 truncate">{job.title} <span className="text-xs text-lavender-700">· {job.companyId?.name}</span></span>
                    <span className="text-xs text-rust-700">{job.reviewReason}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <Card className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-semibold text-purple-950">Job seekers ({jobSeekers.length})</h2>
                <p className="text-xs text-lavender-700">Search candidates and suspend abusive accounts.</p>
              </div>
              <form onSubmit={searchJobSeekers} className="flex gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-lavender-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input type="search" value={jobSeekerSearch} onChange={(e) => setJobSeekerSearch(e.target.value)} placeholder="Name, email, city or skill" className="border border-cream-200 rounded-xl pl-9 pr-3 py-2 text-sm bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500" />
                </div>
                <button type="submit" className="px-3.5 py-2 bg-rust-700 hover:bg-rust-600 text-white text-xs font-semibold rounded-xl transition-colors">Search</button>
              </form>
            </div>
            {jobSeekers.length === 0 ? (
              <p className="text-xs text-lavender-700">No job seekers found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-sm text-left">
                  <thead className="text-xs uppercase text-lavender-700 border-b border-cream-200">
                    <tr>
                      <th className="py-2.5 pr-4">Candidate</th>
                      <th className="py-2.5 pr-4">Location</th>
                      <th className="py-2.5 pr-4">Current role</th>
                      <th className="py-2.5 pr-4">Applications</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream-100">
                    {jobSeekers.map((seeker) => (
                      <tr key={seeker._id}>
                        <td className="py-3 pr-4">
                          <div className="font-semibold text-purple-950">{seeker.name}</div>
                          <div className="text-xs text-lavender-700">{seeker.email}</div>
                        </td>
                        <td className="py-3 pr-4 text-xs">{seeker.city || '—'}</td>
                        <td className="py-3 pr-4 text-xs">{seeker.currentRole || '—'}{seeker.yearsExperience != null ? ` (${seeker.yearsExperience} yrs)` : ''}</td>
                        <td className="py-3 pr-4 text-xs tabular-nums">{seeker.applicationsCount || 0}</td>
                        <td className="py-3 pr-4">
                          <span className={`inline-flex px-2 py-0.5 rounded-full border text-[11px] font-semibold ${seeker.jobSeekerSuspended ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-sage-50 text-sage-800 border-sage-200'}`}>
                            {seeker.jobSeekerSuspended ? 'Suspended' : 'Active'}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => toggleSeekerSuspend(seeker)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${seeker.jobSeekerSuspended ? 'bg-sage-600 hover:bg-sage-700 text-white' : 'border border-rose-200 text-rose-700 hover:bg-rose-50'}`}
                          >
                            {seeker.jobSeekerSuspended ? 'Reinstate' : 'Suspend'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* MEMBERSHIPS */}
      {tab === 'memberships' && !companyDetail && (
        <Card className="p-4 sm:p-6 min-w-0">
          <h2 className="font-semibold text-purple-950 mb-4">Association Membership & Fee Sync</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-sm text-left">
            <thead className="text-xs uppercase text-lavender-700 border-b border-cream-200">
              <tr>
                <th className="py-2.5 pr-4">Company</th>
                <th className="py-2.5 pr-4">Verification</th>
                <th className="py-2.5 pr-4">Membership</th>
                <th className="py-2.5 pr-4">Fee Status</th>
                <th className="py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-100">
              {filteredMemberships.map((c) => (
                <tr
                  key={c._id}
                  onClick={() => openCompanyDetail(c._id)}
                  className="cursor-pointer transition-colors hover:bg-cream-50"
                >
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-purple-900 text-cream-50 text-[10px] font-bold flex items-center justify-center shrink-0 overflow-hidden">
                        {c.logoUrl ? <img src={c.logoUrl} alt={c.name} className="w-full h-full object-cover" /> : (c.name || 'C').slice(0, 2).toUpperCase()}
                      </div>
                      <span className="font-semibold text-purple-950 truncate">{c.name}</span>
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-xs text-ink-900">{formatEnum(c.verificationLevel)}</td>
                  <td className="py-3 pr-4">
                    <span className={`inline-flex px-2 py-0.5 rounded-full border text-[11px] font-semibold ${
                      c.membershipStatus === 'member'
                        ? 'bg-sage-50 text-sage-800 border-sage-200'
                        : c.membershipStatus === 'lapsed'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-cream-50 text-lavender-700 border-cream-200'
                    }`}>
                      {formatEnum(c.membershipStatus)}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-xs text-ink-900">{formatEnum(c.membershipFeeStatus)}</td>
                  <td className="py-3" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      aria-label={`Actions for ${c.name}`}
                      aria-expanded={memberMenu?.company?._id === c._id}
                      onClick={(e) => {
                        if (memberMenu?.company?._id === c._id) {
                          setMemberMenu(null);
                          return;
                        }
                        const rect = e.currentTarget.getBoundingClientRect();
                        const width = 192;
                        setMemberMenu({
                          company: c,
                          top: Math.min(rect.bottom + 6, window.innerHeight - 220),
                          left: Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8))
                        });
                      }}
                      className="p-2 rounded-lg border border-cream-200 text-purple-900 hover:bg-cream-50 transition-colors"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>

          {memberMenu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setMemberMenu(null)} />
              <div
                className="fixed z-50 w-48 bg-white border border-cream-200 rounded-xl shadow-lg py-1 text-sm"
                style={{ top: memberMenu.top, left: memberMenu.left }}
              >
                <button
                  type="button"
                  onClick={() => { const company = memberMenu.company; setMemberMenu(null); openCompanyDetail(company._id); }}
                  className="w-full text-left px-4 py-2 text-purple-950 hover:bg-cream-50"
                >
                  View details
                </button>
                <div className="my-1 border-t border-cream-100" />
                <button
                  type="button"
                  onClick={() => { const company = memberMenu.company; setMemberMenu(null); updateMembership(company._id, 'member', 'paid'); }}
                  className="w-full text-left px-4 py-2 text-sage-800 hover:bg-sage-50"
                >
                  Set as Member (Paid)
                </button>
                <button
                  type="button"
                  onClick={() => { const company = memberMenu.company; setMemberMenu(null); updateMembership(company._id, 'non_member', 'na'); }}
                  className="w-full text-left px-4 py-2 text-purple-900 hover:bg-cream-50"
                >
                  Set as Non-Member
                </button>
                <div className="my-1 border-t border-cream-100" />
                <button
                  type="button"
                  onClick={() => { const company = memberMenu.company; setMemberMenu(null); removeCompany(company); }}
                  className="w-full text-left px-4 py-2 text-rose-700 hover:bg-rose-50"
                >
                  Remove company
                </button>
              </div>
            </>
          )}
        </Card>
      )}

      {/* COMPANY DETAIL (opened from any queue) */}
      {companyDetail && (
        <div className="company-detail space-y-5">
          <button type="button" onClick={() => setCompanyDetail(null)} className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-200 hover:text-sand-50">
            ← Back
          </button>

          {companyDetail.loading ? (
            <div className="space-y-3"><div className="skeleton h-24 rounded-2xl" /><div className="skeleton h-48 rounded-2xl" /></div>
          ) : (() => {
            const c = companyDetail.company || {};
            const ceoMember = (c.teamMembers || []).find((m) => /ceo|chief executive|founder|owner|chair/i.test(m.role || '')) || (c.teamMembers || [])[0];
            const ceoFromTeam = ceoMember ? `${ceoMember.firstName || ''} ${ceoMember.lastName || ''}`.trim() : '';
            const ceoDisplay = (c.ceoName || '').trim() || ceoFromTeam;
            const Stat = ({ label, value }) => (
              <div className="bg-ink-900 border border-white/10 rounded-2xl p-4">
                <div className="text-xs text-ink-200">{label}</div>
                <div className="text-xl font-bold text-sand-50 mt-1 break-words">{value}</div>
              </div>
            );
            const Row = ({ label, value }) => (
              <div className="grid grid-cols-[7.5rem_1fr] gap-2 text-sm">
                <span className="text-ink-200 text-xs">{label}</span>
                <span className="text-sand-50 break-words">{value || '—'}</span>
              </div>
            );
            return (
              <>
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
                  <div className="bg-ink-900 border border-white/10 rounded-2xl p-5">
                    <div className="w-16 h-16 rounded-full bg-rust-700 text-sand-50 font-bold text-xl flex items-center justify-center overflow-hidden mb-3">
                      {c.logoUrl ? <img src={c.logoUrl} alt={c.name} className="w-full h-full object-cover" /> : (c.name || 'C').slice(0, 2).toUpperCase()}
                    </div>
                    <h2 className="text-xl font-bold text-sand-50 break-words">{c.name}</h2>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {[formatEnum(c.listingStatus), formatEnum(c.verificationLevel), formatEnum(c.membershipStatus)].map((v) => (
                        <span key={v} className="px-2 py-0.5 rounded-full border border-white/15 text-[11px] font-semibold text-ink-200">{v}</span>
                      ))}
                    </div>
                    <div className="mt-4 space-y-1.5 text-xs text-ink-200 break-words">
                      <div>Email: {c.email || '—'}</div>
                      <div>Phone: {c.phone || '—'}</div>
                      <div>Location: {formatLocation(c.locations?.[0], c.city)}</div>
                      <div>Website: {c.website || '—'}</div>
                      <div>Joined: {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '—'}</div>
                      <div>Owner: {ceoDisplay || '---'}</div>
                    </div>
                  </div>

                  <div className="xl:col-span-2 grid grid-cols-2 lg:grid-cols-3 gap-3">
                    <Stat label="Listing status" value={formatEnum(c.listingStatus)} />
                    <Stat label="Membership" value={formatEnum(c.membershipStatus)} />
                    <Stat label="Fee status" value={formatEnum(c.membershipFeeStatus)} />
                    <Stat label="Verification" value={formatEnum(c.verificationLevel)} />
                    <Stat label="Products" value={companyDetail.products?.length ?? 0} />
                    <Stat label="Inquiries" value={companyDetail.inquiriesCount ?? 0} />
                    <Stat label="Reports" value={companyDetail.reports?.length ?? 0} />
                    <Stat label="Team members" value={c.teamMembers?.length ?? 0} />
                    <Stat label="Profile views" value={c.viewsCount ?? 0} />
                  </div>
                </div>

                {companyEdit && (
                  <form onSubmit={saveCompanyEdit} className="bg-ink-900 border border-white/10 rounded-2xl p-5 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-sand-50">Company details</h3>
                        <p className="text-xs text-ink-200/70">Edit any field directly below and click Save changes. Saved changes are recorded in the audit log.</p>
                      </div>
                      <button type="submit" disabled={companySaving} className="px-4 py-2 bg-rust-700 hover:bg-rust-600 text-sand-50 text-xs font-semibold rounded-lg transition-colors disabled:opacity-40 shrink-0">
                        {companySaving ? 'Saving…' : 'Save changes'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <DetailField label="Company name" full>
                        <input value={companyEdit.name} onChange={(e) => setEditField('name', e.target.value)} required maxLength={120} className={InputCls} />
                      </DetailField>
                      <DetailField label="CEO name">
                        <input value={companyEdit.ceoName} onChange={(e) => setEditField('ceoName', e.target.value)} maxLength={120} placeholder="e.g. Muhammad Ali" className={InputCls} />
                      </DetailField>
                      <DetailField label="Tagline" full>
                        <input value={companyEdit.tagline} onChange={(e) => setEditField('tagline', e.target.value)} maxLength={120} className={InputCls} />
                      </DetailField>
                      <DetailField label="Description" full>
                        <textarea rows={4} value={companyEdit.description} onChange={(e) => setEditField('description', e.target.value)} className={InputCls} />
                      </DetailField>
                      <DetailField label="Email">
                        <input type="email" value={companyEdit.email} onChange={(e) => setEditField('email', e.target.value)} className={InputCls} />
                      </DetailField>
                      <DetailField label="Phone">
                        <input value={companyEdit.phone} onChange={(e) => setEditField('phone', e.target.value)} className={InputCls} />
                      </DetailField>
                      <DetailField label="WhatsApp">
                        <input value={companyEdit.whatsapp} onChange={(e) => setEditField('whatsapp', e.target.value)} className={InputCls} />
                      </DetailField>
                      <DetailField label="Website">
                        <input value={companyEdit.website} onChange={(e) => setEditField('website', e.target.value)} className={InputCls} />
                      </DetailField>
                      <DetailField label="City">
                        <input value={companyEdit.city} onChange={(e) => setEditField('city', e.target.value)} className={InputCls} />
                      </DetailField>
                      <DetailField label="Area">
                        <input value={companyEdit.area} onChange={(e) => setEditField('area', e.target.value)} className={InputCls} />
                      </DetailField>
                      <DetailField label="Address" full>
                        <input value={companyEdit.address} onChange={(e) => setEditField('address', e.target.value)} className={InputCls} />
                      </DetailField>
                      <DetailField label="Team size">
                        <select value={companyEdit.teamSizeBand} onChange={(e) => setEditField('teamSizeBand', e.target.value)} className={InputCls}>
                          {TEAM_SIZE_OPTIONS.map((option) => <option key={option} value={option}>{option} employees</option>)}
                        </select>
                      </DetailField>
                      <DetailField label="Business since">
                        <input type="number" min={1980} max={2030} value={companyEdit.foundingYear} onChange={(e) => setEditField('foundingYear', e.target.value)} className={InputCls} />
                      </DetailField>
                      <DetailField label="Listing status">
                        <select value={companyEdit.listingStatus} onChange={(e) => setEditField('listingStatus', e.target.value)} className={InputCls}>
                          {LISTING_STATUS_OPTIONS.map((option) => <option key={option} value={option}>{formatEnum(option)}</option>)}
                        </select>
                      </DetailField>
                      <DetailField label="Verification">
                        <select value={companyEdit.verificationLevel} onChange={(e) => setEditField('verificationLevel', e.target.value)} className={InputCls}>
                          {VERIFICATION_OPTIONS.map((option) => <option key={option} value={option}>{formatEnum(option)}</option>)}
                        </select>
                      </DetailField>
                      <DetailField label="Languages (comma separated)" full>
                        <input value={companyEdit.languages} onChange={(e) => setEditField('languages', e.target.value)} className={InputCls} />
                      </DetailField>
                      <DetailField label="Industries (comma separated)" full>
                        <input value={companyEdit.industries} onChange={(e) => setEditField('industries', e.target.value)} className={InputCls} />
                      </DetailField>
                      <DetailField label="Technologies (comma separated)" full>
                        <input value={companyEdit.technologies} onChange={(e) => setEditField('technologies', e.target.value)} className={InputCls} />
                      </DetailField>
                      <DetailField label="Min. project size">
                        <input value={companyEdit.minProjectSize} onChange={(e) => setEditField('minProjectSize', e.target.value)} className={InputCls} />
                      </DetailField>
                      <DetailField label="Hourly rate">
                        <input value={companyEdit.hourlyRate} onChange={(e) => setEditField('hourlyRate', e.target.value)} className={InputCls} />
                      </DetailField>
                      <DetailField label="LinkedIn">
                        <input value={companyEdit.linkedin} onChange={(e) => setEditField('linkedin', e.target.value)} className={InputCls} />
                      </DetailField>
                      <DetailField label="GitHub">
                        <input value={companyEdit.github} onChange={(e) => setEditField('github', e.target.value)} className={InputCls} />
                      </DetailField>
                      <DetailField label="X">
                        <input value={companyEdit.twitter} onChange={(e) => setEditField('twitter', e.target.value)} className={InputCls} />
                      </DetailField>
                      <DetailField label="Facebook">
                        <input value={companyEdit.facebook} onChange={(e) => setEditField('facebook', e.target.value)} className={InputCls} />
                      </DetailField>
                      <DetailField label="Instagram">
                        <input value={companyEdit.instagram} onChange={(e) => setEditField('instagram', e.target.value)} className={InputCls} />
                      </DetailField>
                    </div>

                    {/* Editable Team Members Section */}
                    <div className="pt-5 border-t border-white/10 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="font-semibold text-sand-50">Team Members ({(companyEdit.teamMembers || []).length})</h4>
                          <p className="text-xs text-ink-200/70">Add, edit, or remove team member profiles shown under Meet Our Team.</p>
                        </div>
                        <button
                          type="button"
                          onClick={addCompanyTeamMember}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-xs font-semibold text-sand-50 hover:bg-white/10 transition-colors"
                        >
                          <UserPlus className="w-3.5 h-3.5" /> Add team member
                        </button>
                      </div>

                      {(companyEdit.teamMembers || []).length === 0 ? (
                        <p className="text-xs text-ink-200/70">No team members yet.</p>
                      ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          {(companyEdit.teamMembers || []).map((member, idx) => (
                            <div key={idx} className="border border-white/10 rounded-xl p-4 bg-white/5 space-y-3 text-xs">
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="w-11 h-11 rounded-full bg-rust-700 text-sand-50 font-bold text-xs flex items-center justify-center overflow-hidden shrink-0">
                                    {member.photoUrl ? (
                                      <img src={member.photoUrl} alt={member.firstName || 'Member'} className="w-full h-full object-cover object-top" />
                                    ) : (
                                      `${(member.firstName || 'T')[0]}${(member.lastName || 'M')[0]}`.toUpperCase()
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-semibold text-sand-50 truncate">
                                      {`${member.firstName || ''} ${member.lastName || ''}`.trim() || `Team Member #${idx + 1}`}
                                    </div>
                                    <div className="text-[11px] text-ink-200/70 truncate">{member.role || 'Role not set'}</div>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => removeCompanyTeamMember(idx)}
                                  className="inline-flex items-center gap-1 text-rose-400 hover:text-rose-300 text-[11px] font-semibold shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" /> Remove
                                </button>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <DetailField label="First name">
                                  <input value={member.firstName} onChange={(e) => updateTeamMember(idx, 'firstName', e.target.value)} className={InputCls} />
                                </DetailField>
                                <DetailField label="Last name">
                                  <input value={member.lastName} onChange={(e) => updateTeamMember(idx, 'lastName', e.target.value)} className={InputCls} />
                                </DetailField>
                                <DetailField label="Role / Title">
                                  <input value={member.role} onChange={(e) => updateTeamMember(idx, 'role', e.target.value)} placeholder="e.g. Co-Founder & CEO" className={InputCls} />
                                </DetailField>
                                <DetailField label="Favorite project">
                                  <input value={member.favoriteProject} onChange={(e) => updateTeamMember(idx, 'favoriteProject', e.target.value)} className={InputCls} />
                                </DetailField>
                                <DetailField label="Photo URL" full>
                                  <input value={member.photoUrl} onChange={(e) => updateTeamMember(idx, 'photoUrl', e.target.value)} placeholder="https://..." className={InputCls} />
                                </DetailField>
                                <DetailField label="LinkedIn URL" full>
                                  <input value={member.socialLinks?.linkedin || ''} onChange={(e) => updateTeamMemberSocial(idx, 'linkedin', e.target.value)} placeholder="https://linkedin.com/in/..." className={InputCls} />
                                </DetailField>
                                <DetailField label="Short bio" full>
                                  <textarea rows={2} value={member.bio} onChange={(e) => updateTeamMember(idx, 'bio', e.target.value)} className={InputCls} />
                                </DetailField>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                      <button type="submit" disabled={companySaving} className="px-5 py-2.5 bg-rust-700 hover:bg-rust-600 text-sand-50 text-xs font-semibold rounded-lg transition-colors disabled:opacity-40">
                        {companySaving ? 'Saving…' : 'Save changes'}
                      </button>
                    </div>
                  </form>
                )}

                <div className="bg-ink-900 border border-white/10 rounded-2xl p-5 space-y-2">
                  <h3 className="font-semibold text-sand-50 mb-3">Services, Products &amp; Documents</h3>
                  <Row label="Services" value={(c.services || []).map((s) => s.name).join(', ')} />
                  <Row label="Products" value={(companyDetail.products || []).map((p) => p.name).join(', ')} />
                  <Row label="Documents" value={(companyDetail.verifications || []).map((v) => `${v.documentType} (${v.status})`).join(', ')} />
                </div>
                {c.moderationHistory?.length > 0 && (
                  <div className="bg-ink-900 border border-white/10 rounded-2xl p-5">
                    <h3 className="font-semibold text-sand-50 mb-3">
                      Moderation history <span className="text-xs font-normal text-ink-200">(admin only)</span>
                    </h3>
                    <div className="space-y-2.5">
                      {[...c.moderationHistory].reverse().map((entry, idx) => (
                        <div key={idx} className="text-xs border-l-2 border-rust-500/60 pl-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-sand-50">{formatEnum(entry.action)}</span>
                            {entry.createdAt && <span className="text-ink-200/60">{new Date(entry.createdAt).toLocaleString()}</span>}
                            {entry.actorEmail && <span className="text-ink-200/60">by {entry.actorEmail}</span>}
                          </div>
                          {entry.reason && <p className="text-ink-200 mt-0.5 break-words">{entry.reason}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </>
            );
          })()}
        </div>
      )}

      {/* TAXONOMY */}
      {tab === 'taxonomy' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-5">
              <form onSubmit={createCategory} className="space-y-3 text-sm">
                <h2 className="font-semibold text-purple-950">Add Category</h2>
                <input type="text" required placeholder="Category Name" value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} className={InputCls} />
                <select value={newCat.type} onChange={(e) => setNewCat({ ...newCat, type: e.target.value })} className={InputCls}>
                  <option value="service">Service Line</option>
                  <option value="product">Product Category</option>
                </select>
                <button type="submit" className="bg-rust-700 hover:bg-rust-600 text-white font-semibold px-4 py-2 rounded-xl transition-colors">Create Category</button>
              </form>
            </Card>

            <Card className="p-5">
              <form onSubmit={mergeCategories} className="space-y-3 text-sm">
                <h2 className="font-semibold text-purple-950">Merge Categories</h2>
                <select value={mergeForm.sourceId} onChange={(e) => setMergeForm({ ...mergeForm, sourceId: e.target.value })} className={InputCls}>
                  <option value="">Source Category (will be retired)</option>
                  {taxonomy.categories.map((c) => <option key={c._id} value={c._id}>{c.name} ({c.type})</option>)}
                </select>
                <select value={mergeForm.targetId} onChange={(e) => setMergeForm({ ...mergeForm, targetId: e.target.value })} className={InputCls}>
                  <option value="">Target Category</option>
                  {taxonomy.categories.map((c) => <option key={c._id} value={c._id}>{c.name} ({c.type})</option>)}
                </select>
                <button type="submit" className="bg-lavender-600 hover:bg-lavender-700 text-white font-semibold px-4 py-2 rounded-xl transition-colors">Merge & Retire Source</button>
              </form>
            </Card>
          </div>

          <Card className="p-5 min-w-0">
            <h2 className="font-semibold text-purple-950 mb-3">Active Categories ({taxonomy.categories.length})</h2>

            {taxonomyEdit && (
              <form onSubmit={saveCategoryEdit} className="mb-4 p-3 border border-cream-200 rounded-xl bg-cream-50/60 space-y-2 text-sm">
                <input
                  type="text"
                  required
                  value={taxonomyEdit.name}
                  onChange={(e) => setTaxonomyEdit({ ...taxonomyEdit, name: e.target.value })}
                  placeholder="Category name"
                  className={InputCls}
                />
                <input
                  type="text"
                  value={taxonomyEdit.description}
                  onChange={(e) => setTaxonomyEdit({ ...taxonomyEdit, description: e.target.value })}
                  placeholder="Description (optional)"
                  className={InputCls}
                />
                <div className="flex gap-2">
                  <button type="submit" className="bg-purple-700 hover:bg-purple-600 text-white font-semibold px-3.5 py-2 rounded-xl transition-colors">Save changes</button>
                  <button type="button" onClick={() => setTaxonomyEdit(null)} className="bg-lavender-600 hover:bg-lavender-700 text-white font-semibold px-3.5 py-2 rounded-xl transition-colors">Cancel</button>
                </div>
              </form>
            )}

            <div className="overflow-auto max-h-[28rem]">
              <table className="w-full min-w-[480px] text-sm text-left">
                <thead className="sticky top-0 z-10 bg-white text-xs uppercase text-lavender-700 border-b border-cream-200">
                  <tr>
                    <th className="py-2.5 pr-3 font-semibold">Category</th>
                    <th className="py-2.5 pr-3 w-24 font-semibold">Type</th>
                    <th className="py-2.5 pr-3 w-56 font-semibold hidden md:table-cell">Slug</th>
                    <th className="py-2.5 w-16 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-100">
                  {taxonomy.categories.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-xs text-lavender-700">No active categories.</td>
                    </tr>
                  )}
                  {taxonomy.categories.map((c) => (
                    <tr key={c._id} className={`transition-colors hover:bg-cream-50 ${c.isFrozen ? 'opacity-60' : ''}`}>
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-semibold text-purple-950 truncate">{c.name}</span>
                          {c.isFrozen && <span className="shrink-0 px-1.5 py-0.5 rounded-full border border-amber-200 bg-amber-50 text-[10px] font-bold uppercase text-amber-800">frozen</span>}
                        </div>
                        {c.description && <div className="text-xs text-lavender-700 truncate max-w-[22rem]">{c.description}</div>}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className={`inline-flex px-2 py-0.5 rounded-full border text-[11px] font-semibold ${
                          c.type === 'service'
                            ? 'bg-lavender-100 text-lavender-700 border-lavender-200'
                            : 'bg-cream-50 text-purple-900 border-cream-200'
                        }`}>
                          {formatEnum(c.type)}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 hidden md:table-cell">
                        <span className="font-mono text-xs text-lavender-600 whitespace-nowrap">/{c.slug}</span>
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          aria-label={`Actions for ${c.name}`}
                          aria-expanded={taxMenu?.category?._id === c._id}
                          onClick={(e) => {
                            if (taxMenu?.category?._id === c._id) {
                              setTaxMenu(null);
                              return;
                            }
                            const rect = e.currentTarget.getBoundingClientRect();
                            const width = 176;
                            setTaxMenu({
                              category: c,
                              top: Math.min(rect.bottom + 6, window.innerHeight - 170),
                              left: Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8))
                            });
                          }}
                          className="p-2 rounded-lg border border-cream-200 text-purple-900 hover:bg-cream-50 transition-colors"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {taxMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setTaxMenu(null)} />
                <div
                  className="fixed z-50 w-44 bg-white border border-cream-200 rounded-xl shadow-lg py-1 text-sm"
                  style={{ top: taxMenu.top, left: taxMenu.left }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setTaxonomyEdit({ _id: taxMenu.category._id, name: taxMenu.category.name, description: taxMenu.category.description || '' });
                      setTaxMenu(null);
                    }}
                    className="w-full text-left px-4 py-2 text-purple-950 hover:bg-cream-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => { const cat = taxMenu.category; setTaxMenu(null); freezeCategory(cat); }}
                    className="w-full text-left px-4 py-2 text-purple-900 hover:bg-cream-50"
                  >
                    {taxMenu.category.isFrozen ? 'Unfreeze' : 'Freeze'}
                  </button>
                  <div className="my-1 border-t border-cream-100" />
                  <button
                    type="button"
                    onClick={() => { const cat = taxMenu.category; setTaxMenu(null); retireCategory(cat); }}
                    className="w-full text-left px-4 py-2 text-rose-700 hover:bg-rose-50"
                  >
                    Remove
                  </button>
                </div>
              </>
            )}
          </Card>
        </div>
      )}

      {/* BULK CSV IMPORT */}
      {tab === 'import' && (
        <Card className="p-6 space-y-4 text-sm">
          <h2 className="font-semibold text-purple-950">Bulk Import Software Houses (CSV)</h2>
          <p className="text-xs text-lavender-700">Required columns: <code className="font-mono bg-cream-100 px-1.5 py-0.5 rounded">name,email</code>. Optional: <code className="font-mono bg-cream-100 px-1.5 py-0.5 rounded">city,website,teamSizeBand,membershipStatus,tagline</code></p>
          <textarea rows={6} value={csvText} onChange={(e) => setCsvText(e.target.value)} className={`${InputCls} font-mono text-xs`} />
          <button onClick={runCsvImport} className="bg-rust-700 hover:bg-rust-600 text-white font-semibold px-5 py-2.5 rounded-xl transition-colors">Validate & Import CSV</button>
        </Card>
      )}

      {/* SECTOR ANALYTICS */}
      {tab === 'analytics' && analytics && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {Object.entries(analytics.summary).map(([k, v]) => (
              <Card key={k} className="p-4">
                <div className="text-xs text-lavender-700 capitalize">{k.replace(/([A-Z])/g, ' $1')}</div>
                <div className="text-2xl font-semibold text-ink-900 mt-1 tabular-nums">{v}</div>
              </Card>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="p-5">
              <h3 className="font-semibold text-purple-950 mb-3 text-sm">Verification Funnel</h3>
              {analytics.verificationBreakdown.map((item) => (
                <div key={item._id} className="flex justify-between text-sm py-2 border-b border-cream-100 last:border-0">
                  <span className="capitalize text-purple-900">{String(item._id).replace(/_/g, ' ')}</span>
                  <span className="font-bold text-purple-950">{item.count}</span>
                </div>
              ))}
            </Card>
            <Card className="p-5">
              <h3 className="font-semibold text-purple-950 mb-3 text-sm">Team Size Distribution</h3>
              {analytics.teamSizeBreakdown.map((item) => (
                <div key={item._id} className="flex justify-between text-sm py-2 border-b border-cream-100 last:border-0">
                  <span className="text-purple-900">{item._id} employees</span>
                  <span className="font-bold text-purple-950">{item.count}</span>
                </div>
              ))}
            </Card>
          </div>
        </div>
      )}

      {/* COMPANY INQUIRIES MONITOR */}
      {tab === 'inquiries' && (
        <div className="space-y-6">
          {!inquiriesData ? (
            <div className="space-y-3"><div className="skeleton h-24 rounded-2xl" /><div className="skeleton h-48 rounded-2xl" /></div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
                {[
                  { label: 'Total inquiries', value: inquiriesData.total },
                  ...['new', 'contacted', 'won', 'lost'].map((status) => ({
                    label: formatEnum(status),
                    value: inquiriesData.statusBreakdown.find((s) => s._id === status)?.count || 0
                  }))
                ].map((stat) => (
                  <div key={stat.label} className="bg-ink-900 border border-white/10 rounded-2xl p-4">
                    <div className="text-xs text-ink-200">{stat.label}</div>
                    <div className="text-2xl font-bold text-sand-50 mt-1 tabular-nums">{stat.value}</div>
                  </div>
                ))}
              </div>

              <section className="bg-ink-900 border border-white/10 rounded-2xl">
                <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
                  <h2 className="font-semibold text-sand-50">Inquiries by company</h2>
                  <span className="text-xs text-ink-200/70">{filteredInquiryCompanies.length} of {inquiriesData.byCompany.length}</span>
                </div>
                {filteredInquiryCompanies.length === 0 ? (
                  <div className="px-5 py-8 text-center text-sm text-ink-200/60">No companies match your search.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] text-sm text-left">
                      <thead className="text-xs uppercase text-ink-200/70 border-b border-white/10">
                        <tr>
                          <th className="py-2.5 pl-5 pr-4">Company</th>
                          <th className="py-2.5 pr-4">Inquiries</th>
                          <th className="py-2.5 pr-4">New</th>
                          <th className="py-2.5 pr-4">Won</th>
                          <th className="py-2.5 pr-5">Last received</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        {filteredInquiryCompanies.map((row) => (
                          <tr
                            key={row.companyId}
                            onClick={() => openCompanyDetail(row.companyId)}
                            className="cursor-pointer transition-colors hover:bg-white/5"
                          >
                            <td className="py-3 pl-5 pr-4">
                              <div className="font-semibold text-sand-50">{row.name}</div>
                              <div className="text-xs text-ink-200/70">{row.email || '—'}</div>
                            </td>
                            <td className="py-3 pr-4 font-semibold text-sand-50 tabular-nums">{row.count}</td>
                            <td className="py-3 pr-4 text-ink-200 tabular-nums">{row.newCount}</td>
                            <td className="py-3 pr-4 text-ink-200 tabular-nums">{row.wonCount}</td>
                            <td className="py-3 pr-5 text-xs text-ink-200/70">
                              {row.lastAt ? new Date(row.lastAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="bg-ink-900 border border-white/10 rounded-2xl">
                <div className="px-5 py-4 border-b border-white/10">
                  <h2 className="font-semibold text-sand-50">Recent inquiries</h2>
                </div>
                <div className="divide-y divide-white/10">
                  {inquiriesData.inquiries.map((inq) => (
                    <div key={inq._id}>
                      <button
                        type="button"
                        onClick={() => setOpenInquiryId(openInquiryId === inq._id ? null : inq._id)}
                        className="w-full text-left px-5 py-3.5 hover:bg-white/5 transition-colors"
                      >
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="font-semibold text-sand-50 text-sm">{inq.subject}</span>
                          <span className="text-xs text-ink-200/70">{inq.companyId?.name || 'Removed company'} · {inq.buyerName} ({inq.buyerEmail})</span>
                          <span className={`ml-auto px-2 py-0.5 rounded-full border text-[11px] font-semibold ${INQUIRY_STATUS_CLS[inq.status] || 'border-white/20 text-ink-200'}`}>
                            {formatEnum(inq.status)}
                          </span>
                          <span className="text-xs text-ink-200/60 w-full sm:w-auto sm:ml-2">
                            {new Date(inq.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                          </span>
                        </div>
                      </button>
                      {openInquiryId === inq._id && (
                        <div className="px-5 pb-4 text-sm space-y-2">
                          <p className="text-ink-200 whitespace-pre-line">{inq.message}</p>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-200/70">
                            <span>Phone: {inq.buyerPhone}</span>
                            <span>Country: {inq.buyerCountry}</span>
                            <span>Preferred contact: {formatEnum(inq.preferredContactMethod)}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  {!inquiriesData.inquiries.length && <div className="px-5 py-8 text-center text-sm text-ink-200/60">No inquiries received yet.</div>}
                </div>
              </section>
            </>
          )}
        </div>
      )}

      {/* IMMUTABLE AUDIT LOG */}
      {tab === 'audit' && (
        <Card className="p-6 overflow-x-auto">
          <h2 className="font-semibold text-purple-950 mb-4">Immutable Governance Audit Trail</h2>
          <table className="w-full text-xs text-left">
            <thead className="uppercase text-lavender-700 border-b border-cream-200">
              <tr>
                <th className="py-2.5 pr-3">Timestamp</th>
                <th className="py-2.5 pr-3">Actor</th>
                <th className="py-2.5 pr-3">Action</th>
                <th className="py-2.5 pr-3">Target</th>
                <th className="py-2.5">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-100">
              {auditLogs.map((log) => (
                <tr key={log._id}>
                  <td className="py-2.5 pr-3 whitespace-nowrap text-lavender-700">{new Date(log.createdAt).toLocaleString()}</td>
                  <td className="py-2.5 pr-3 text-purple-900">{log.actorEmail} ({formatEnum(log.actorRole)})</td>
                  <td className="py-2.5 pr-3 font-semibold text-purple-700">{auditActionLabel(log.action)}</td>
                  <td className="py-2.5 pr-3 text-purple-900">{log.targetType}</td>
                  <td className="py-2.5 text-lavender-800">{log.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* EDITABLE CONTENT PAGES */}
      {tab === 'content' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-5 space-y-2 h-fit">
            <h2 className="font-semibold text-purple-950 mb-2 text-sm">Editable Policy Pages</h2>
            {contentPages.map((p) => (
              <button
                key={p.slug}
                onClick={() => openPageEditor(p.slug)}
                className={`w-full text-left px-3 py-2 rounded-xl text-sm font-medium flex justify-between transition-colors ${
                  selectedPage?.slug === p.slug ? 'bg-lavender-100 text-purple-900' : 'hover:bg-cream-50 text-purple-900'
                }`}
              >
                <span>{p.title}</span>
                <span className="text-xs text-lavender-600">v{p.version}</span>
              </button>
            ))}
          </Card>
          <Card className="md:col-span-2 p-6">
            {!selectedPage ? (
              <p className="text-sm text-lavender-700">Select a policy page on the left to edit.</p>
            ) : (
              <form onSubmit={saveContentPage} className="space-y-4 text-sm">
                <input
                  type="text"
                  value={selectedPage.title}
                  onChange={(e) => setSelectedPage({ ...selectedPage, title: e.target.value })}
                  className={`${InputCls} font-bold`}
                />
                <textarea
                  rows={12}
                  value={selectedPage.content}
                  onChange={(e) => setSelectedPage({ ...selectedPage, content: e.target.value })}
                  className={`${InputCls} font-mono text-xs`}
                />
                <button type="submit" className="bg-purple-700 hover:bg-purple-600 text-white font-semibold px-5 py-2.5 rounded-xl transition-colors">
                  Publish New Version
                </button>
              </form>
            )}
          </Card>
        </div>
      )}

      {/* TEAM MEMBERS (About Us) */}
      {tab === 'team' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <h2 className="font-semibold text-purple-950 mb-1">
              {editingTeamId ? 'Edit team member' : 'Add team member'}
            </h2>
            <p className="text-xs text-lavender-700 mb-4">
              Shown in the &quot;Meet our team&quot; section on the About Us page. The section stays hidden until someone is added.
            </p>
            <form onSubmit={addTeamMember} className="space-y-3">
              <div className="flex flex-wrap items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-purple-900 text-cream-50 font-semibold flex items-center justify-center shrink-0 overflow-hidden">
                  {teamForm.photoUrl ? <img src={teamForm.photoUrl} alt="" className="w-full h-full object-cover" /> : (teamForm.name.slice(0, 2).toUpperCase() || 'TM')}
                </div>
                <label className="text-xs font-semibold text-purple-800 border border-cream-200 rounded-lg px-3 py-1.5 cursor-pointer hover:bg-cream-50">
                  Upload photo
                  <input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={handleTeamPhoto} className="hidden" />
                </label>
                {teamForm.photoUrl && (
                  <button type="button" onClick={() => setTeamForm({ ...teamForm, photoUrl: '' })} className="text-xs font-semibold text-rose-700">Remove photo</button>
                )}
              </div>
              <input type="text" required maxLength={80} placeholder="Full name" className={InputCls} value={teamForm.name} onChange={e => setTeamForm({ ...teamForm, name: e.target.value })} />
              <input type="text" maxLength={120} placeholder="Role (e.g. Chairperson)" className={InputCls} value={teamForm.role} onChange={e => setTeamForm({ ...teamForm, role: e.target.value })} />
              <input type="text" maxLength={120} placeholder="Company (optional)" className={InputCls} value={teamForm.company} onChange={e => setTeamForm({ ...teamForm, company: e.target.value })} />
              <textarea rows={3} maxLength={300} placeholder="Short description" className={InputCls} value={teamForm.description} onChange={e => setTeamForm({ ...teamForm, description: e.target.value })} />
              <div className="pt-2 border-t border-cream-200 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-lavender-700">Social Accounts (optional)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input type="text" placeholder="LinkedIn URL" className={InputCls} value={teamForm.socialLinks?.linkedin || ''} onChange={e => setTeamForm({ ...teamForm, socialLinks: { ...(teamForm.socialLinks || {}), linkedin: e.target.value } })} />
                  <input type="text" placeholder="Facebook URL" className={InputCls} value={teamForm.socialLinks?.facebook || ''} onChange={e => setTeamForm({ ...teamForm, socialLinks: { ...(teamForm.socialLinks || {}), facebook: e.target.value } })} />
                  <input type="text" placeholder="X / Twitter URL" className={InputCls} value={teamForm.socialLinks?.twitter || ''} onChange={e => setTeamForm({ ...teamForm, socialLinks: { ...(teamForm.socialLinks || {}), twitter: e.target.value } })} />
                  <input type="text" placeholder="Instagram URL" className={InputCls} value={teamForm.socialLinks?.instagram || ''} onChange={e => setTeamForm({ ...teamForm, socialLinks: { ...(teamForm.socialLinks || {}), instagram: e.target.value } })} />
                  <input type="text" placeholder="GitHub URL" className={InputCls} value={teamForm.socialLinks?.github || ''} onChange={e => setTeamForm({ ...teamForm, socialLinks: { ...(teamForm.socialLinks || {}), github: e.target.value } })} />
                  <input type="text" placeholder="Website URL" className={InputCls} value={teamForm.socialLinks?.website || ''} onChange={e => setTeamForm({ ...teamForm, socialLinks: { ...(teamForm.socialLinks || {}), website: e.target.value } })} />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="submit" disabled={teamBusy} className="bg-rust-700 hover:bg-rust-600 text-sand-50 text-xs font-semibold px-4 py-2 rounded-xl transition-colors disabled:opacity-40">
                  {teamBusy ? (editingTeamId ? 'Saving…' : 'Adding…') : (editingTeamId ? 'Save changes' : 'Add to team section')}
                </button>
                {editingTeamId && (
                  <button type="button" onClick={cancelEditTeamMember} className="px-4 py-2 rounded-xl border border-cream-200 hover:bg-cream-50 text-purple-950 text-xs font-semibold transition-colors">
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </Card>

          <Card className="p-6">
            <h2 className="font-semibold text-purple-950 mb-4">Team on About Us ({teamMembers.length})</h2>
            {teamMembers.length === 0 ? (
              <p className="text-sm text-lavender-700">No team members yet. The section is hidden on the public page until you add one.</p>
            ) : (
              <div className="space-y-3">
                {teamMembers.map((m) => (
                  <div
                    key={m._id}
                    className={`flex items-center gap-3 border rounded-xl p-3 transition-colors ${editingTeamId === m._id ? 'border-rust-500 bg-rust-50/30' : 'border-cream-200 hover:border-lavender-300'}`}
                  >
                    <div className="w-11 h-11 rounded-full bg-purple-900 text-cream-50 text-xs font-bold flex items-center justify-center shrink-0 overflow-hidden">
                      {m.photoUrl ? <img src={m.photoUrl} alt={m.name} className="w-full h-full object-cover object-top" /> : m.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1 cursor-pointer" onClick={() => startEditTeamMember(m)}>
                      <div className="font-semibold text-sm text-purple-950 truncate">{m.name}</div>
                      <div className="text-xs text-lavender-700 truncate">
                        {[m.role || 'Team member', m.company].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    <button type="button" onClick={() => startEditTeamMember(m)} aria-label={`Edit ${m.name}`} title="Edit member" className="p-2 text-purple-800 hover:bg-cream-100 rounded-lg shrink-0">
                      <PenLine className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => removeTeamMember(m)} aria-label={`Remove ${m.name}`} title="Remove member" className="p-2 text-rose-700 hover:bg-rose-50 rounded-lg shrink-0">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* WEBSITE COMMITTEE (Announcements, Events & Attendance) */}
      {tab === 'committee' && <AdminCommitteePanel />}

      {/* SETTINGS */}
      {tab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6 space-y-4">
            <h2 className="font-semibold text-purple-950">Appearance</h2>
            <p className="text-xs text-lavender-700">Switch between Dark and Light mode for the admin console.</p>
            <button
              type="button"
              onClick={toggleAdminTheme}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rust-700 hover:bg-rust-600 text-sand-50 text-xs font-semibold transition-colors"
            >
              {adminTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              {adminTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            </button>
          </Card>

          <Card className="p-6 space-y-4">
            <h2 className="font-semibold text-purple-950">Security &amp; MFA</h2>
            <p className="text-xs text-lavender-700">Signed in as <strong>{user?.email}</strong> ({formatEnum(user?.role)}).</p>
            {allowedTabIds.includes('users') && (
              <button
                type="button"
                onClick={() => selectTab('users')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-cream-200 hover:bg-cream-50 text-purple-950 text-xs font-semibold transition-colors"
              >
                <KeyRound className="w-4 h-4 text-rust-700" /> Open Roles &amp; MFA
              </button>
            )}
          </Card>

          <Card className="p-6 lg:col-span-2 space-y-4">
            <h2 className="font-semibold text-purple-950">Change Password</h2>
            <form onSubmit={changePassword} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="password"
                required
                placeholder="Current password"
                className={InputCls}
                value={pwdForm.currentPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
              />
              <input
                type="password"
                required
                minLength={8}
                placeholder="New password (min 8 chars)"
                className={InputCls}
                value={pwdForm.newPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
              />
              <input
                type="password"
                required
                minLength={8}
                placeholder="Confirm new password"
                className={InputCls}
                value={pwdForm.confirmPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
              />
              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={pwdBusy}
                  className="bg-rust-700 hover:bg-rust-600 text-sand-50 text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors disabled:opacity-40"
                >
                  {pwdBusy ? 'Updating…' : 'Update password'}
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* USERS & MFA */}
      {tab === 'users' && (
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="font-semibold text-purple-950 mb-2">Administrator MFA Security</h2>
            {!mfaSetup ? (
              <button onClick={setupMfa} className="bg-purple-700 hover:bg-purple-600 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-colors">
                {user?.mfaEnabled ? 'Reconfigure TOTP MFA' : 'Enable TOTP MFA'}
              </button>
            ) : (
              <div className="flex flex-col sm:flex-row items-start gap-4 mt-3">
                <img src={mfaSetup.qrDataUrl} alt="MFA QR Code" className="w-36 h-36 border border-cream-200 rounded-xl" />
                <div className="space-y-2 text-xs text-purple-900">
                  <p>Scan with Google Authenticator / Authy, or enter secret: <code className="font-mono bg-cream-100 px-1.5 py-0.5 rounded">{mfaSetup.secret}</code></p>
                  <div className="flex gap-2">
                    <input type="text" placeholder="6-digit code" value={mfaCode} onChange={(e) => setMfaCode(e.target.value)} className="border border-cream-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-lavender-500" />
                    <button onClick={enableMfa} className="bg-purple-700 hover:bg-purple-600 text-white px-4 py-1.5 rounded-lg font-semibold transition-colors">Verify & Enable</button>
                  </div>
                </div>
              </div>
            )}
          </Card>

          <Card className="p-6">
            <h2 className="font-semibold text-purple-950 mb-1">Change Password</h2>
            <p className="text-xs text-lavender-700 mb-4">Update the password used to sign in to your admin account.</p>
            <form onSubmit={changePassword} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Current Password</label>
                <input type="password" required autoComplete="current-password" className={InputCls}
                  value={pwdForm.currentPassword}
                  onChange={e => setPwdForm({ ...pwdForm, currentPassword: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">New Password</label>
                <input type="password" required minLength={8} autoComplete="new-password" className={InputCls}
                  value={pwdForm.newPassword}
                  onChange={e => setPwdForm({ ...pwdForm, newPassword: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Confirm New Password</label>
                <input type="password" required minLength={8} autoComplete="new-password" className={InputCls}
                  value={pwdForm.confirmPassword}
                  onChange={e => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })} />
              </div>
              <div className="sm:col-span-3">
                <button type="submit" disabled={pwdBusy} className="bg-rust-700 hover:bg-rust-600 text-sand-50 text-xs font-semibold px-4 py-2 rounded-xl transition-colors disabled:opacity-40">
                  {pwdBusy ? 'Updating…' : 'Update Password'}
                </button>
              </div>
            </form>
          </Card>

          {renderUserTable('Company accounts', usersList.filter((u) => u.companyId || u.role === 'company_user'))}
          {renderUserTable('Buyer accounts', usersList.filter((u) => !u.companyId && u.role === 'buyer'))}
          {renderUserTable('Job seeker accounts', usersList.filter((u) => !u.companyId && u.role === 'job_seeker'))}
          {renderUserTable('GSHA staff', usersList.filter((u) => !u.companyId && !['buyer', 'company_user', 'job_seeker'].includes(u.role)))}
        </div>
      )}

      {/* DELETION REQUESTS */}
      {tab === 'deletions' && (
        <Card className="p-4 sm:p-6">
          <h2 className="font-semibold text-purple-950 mb-4">Account Deletion Requests</h2>
          {deletionRequests.length === 0 ? (
            <p className="text-sm text-lavender-700">No pending account deletion requests.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm text-left">
                <thead className="text-xs uppercase text-lavender-700 border-b border-cream-200">
                  <tr>
                    <th className="py-2.5 pr-4">User</th>
                    <th className="py-2.5 pr-4">Role</th>
                    <th className="py-2.5 pr-4">Requested At</th>
                    <th className="py-2.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-100">
                  {deletionRequests.map((u) => (
                    <tr key={u._id}>
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-purple-950">{u.name}</div>
                        <div className="text-xs text-lavender-700">{u.email}</div>
                      </td>
                      <td className="py-3 pr-4 text-xs">{formatEnum(u.role)}</td>
                      <td className="py-3 pr-4 text-xs text-lavender-700">
                        {u.deletionRequestedAt ? new Date(u.deletionRequestedAt).toLocaleString() : '—'}
                      </td>
                      <td className="py-3">
                        <button
                          onClick={async () => {
                            try {
                              const res = await apiFetch(`/admin/deletion-requests/${u._id}`, { method: 'DELETE' });
                              setDeletionRequests((prev) => prev.filter((item) => item._id !== u._id));
                              setMsg({ type: 'success', text: res.message });
                            } catch (err) {
                              setMsg({ type: 'error', text: err.message });
                            }
                          }}
                          className="px-3 py-1.5 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-lg transition-colors"
                        >
                          Delete Account
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
            </div>

            {decisionModal && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm" onClick={() => setDecisionModal(null)} aria-hidden="true" />
                <form
                  onSubmit={submitDecision}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="decision-modal-title"
                  className="relative w-full max-w-md bg-white border border-cream-200 rounded-2xl shadow-xl p-6 space-y-4 text-left"
                >
                  <div>
                    <h2 id="decision-modal-title" className="text-lg font-semibold text-purple-950">{decisionModal.title}</h2>
                    <p className="text-xs text-lavender-700 mt-1">{decisionModal.description}</p>
                  </div>
                  <div>
                    <label htmlFor="decision-reason" className="block text-xs font-semibold text-purple-900 mb-1.5">
                      Reason <span className="text-rose-600">*</span>
                    </label>
                    <textarea
                      id="decision-reason"
                      autoFocus
                      required
                      rows={4}
                      maxLength={500}
                      value={decisionReason}
                      onChange={(e) => setDecisionReason(e.target.value)}
                      placeholder="Explain clearly so the company understands what to fix…"
                      className={InputCls}
                    />
                    <div className="text-right text-[11px] text-lavender-600 mt-1 tabular-nums">{decisionReason.length}/500</div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setDecisionModal(null)} className="px-4 py-2 rounded-xl bg-lavender-600 hover:bg-lavender-700 text-sm font-semibold text-white transition-colors">
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!decisionReason.trim()}
                      className={`px-4 py-2 rounded-xl text-sm font-semibold text-white transition-colors disabled:opacity-40 ${decisionModal.tone === 'danger' ? 'bg-rose-700 hover:bg-rose-800' : 'bg-rust-700 hover:bg-rust-600'}`}
                    >
                      {decisionModal.confirmLabel}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
