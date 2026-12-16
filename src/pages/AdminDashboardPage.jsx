import React, { useEffect, useState } from 'react';
import {
  Shield, Users, Layers, FileUp, BarChart3, History, FileText, KeyRound, AlertTriangle, CheckCircle2,
  LayoutGrid, Building2, PenLine, ShieldCheck, Flag, UserMinus, Search, ExternalLink, Sun, Moon, UserPlus, Trash2, MoreVertical
} from 'lucide-react';
import { apiFetch, getToken, apiUrl } from '../utils/api';
import { toast } from 'sonner';
import { useAuth } from '../context/useAuth';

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

const InputCls = 'w-full border border-cream-200 rounded-xl px-3.5 py-2.5 text-sm bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500 focus:border-transparent placeholder-lavender-400';

const ROLE_TABS = {
  super_admin: ['overview', 'moderation', 'memberships', 'taxonomy', 'import', 'analytics', 'audit', 'content', 'team', 'users', 'deletions'],
  moderator: ['overview', 'moderation', 'taxonomy', 'analytics', 'audit', 'deletions'],
  governance_committee: ['overview', 'moderation', 'analytics', 'audit', 'deletions'],
  membership_officer: ['overview', 'memberships', 'import', 'analytics'],
  content_editor: ['overview', 'content', 'team', 'taxonomy'],
  auditor: ['overview', 'audit', 'analytics'],
};

const ALL_TABS = [
  { id: 'overview', label: 'Overview', Icon: LayoutGrid },
  { id: 'moderation', label: 'Moderation Queue', Icon: Shield },
  { id: 'memberships', label: 'Memberships', Icon: Users },
  { id: 'taxonomy', label: 'Taxonomy', Icon: Layers },
  { id: 'import', label: 'Bulk CSV Import', Icon: FileUp },
  { id: 'analytics', label: 'Sector Analytics', Icon: BarChart3 },
  { id: 'audit', label: 'Audit Log', Icon: History },
  { id: 'content', label: 'Legal & Policies', Icon: FileText },
  { id: 'team', label: 'Team Members', Icon: UserPlus },
  { id: 'users', label: 'Roles & MFA', Icon: KeyRound },
  { id: 'deletions', label: 'Deletion Requests', Icon: Users },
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
    ],
  },
  {
    label: 'Insights and security',
    items: [
      { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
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
  const [teamForm, setTeamForm] = useState({ name: '', role: '', description: '', photoUrl: '' });
  const [teamBusy, setTeamBusy] = useState(false);
  const [companyDetail, setCompanyDetail] = useState(null);
  const [modMenuId, setModMenuId] = useState(null);

  async function openCompanyDetail(id) {
    setCompanyDetail({ loading: true });
    try {
      const d = await apiFetch(`/admin/companies/${id}`);
      setCompanyDetail(d);
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
      setCompanyDetail(null);
    }
  }
  const [adminTheme, setAdminTheme] = useState(() => (localStorage.getItem('gsha_admin_theme') === 'light' ? 'light' : 'dark'));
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
        const d = await apiFetch('/taxonomy');
        setTaxonomy(d);
      } else if (activeTab === 'analytics') {
        const d = await apiFetch('/admin/analytics');
        setAnalytics(d);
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

  async function decideListing(id, decision) {
    let reason = '';
    if (decision === 'reject' || decision === 'more_info' || decision === 'reject_edits') {
      reason = window.prompt('Enter reason (required for audit trail):') || '';
      if (!reason.trim()) return;
    }
    try {
      await apiFetch(`/admin/listings/${id}/decide`, {
        method: 'POST',
        body: JSON.stringify({ decision, reason })
      });
      setMsg({ type: 'success', text: `Action "${decision}" recorded in audit log.` });
      loadTab('moderation');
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

  async function addTeamMember(e) {
    e.preventDefault();
    setTeamBusy(true);
    try {
      const res = await apiFetch('/admin/team', { method: 'POST', body: JSON.stringify(teamForm) });
      setTeamMembers((prev) => [...prev, res.member]);
      setTeamForm({ name: '', role: '', description: '', photoUrl: '' });
      setMsg({ type: 'success', text: `${res.member.name} added to the About Us team section.` });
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
    reports: queue.reports.length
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

          <nav className="flex-1 space-y-5">
            {navGroups.map((group, gi) => (
              <div key={`${group.label || 'main'}-${gi}`}>
                {group.label && (
                  <div className="px-2 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-200/50">{group.label}</div>
                )}
                <div className="space-y-0.5">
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
              </div>
            ))}
          </nav>

          <div className="mt-6 pt-4 border-t border-white/10 flex items-center gap-3 px-1">
            <div className="w-9 h-9 rounded-full bg-rust-700 text-sand-50 font-bold flex items-center justify-center shrink-0">
              {(user?.name || 'G').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{user?.name}</div>
              <div className="text-xs text-ink-200/60 truncate">{formatEnum(user?.role)}</div>
            </div>
          </div>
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
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {[
              { label: 'Pending listings', value: queueCounts.pendingListings, note: queueCounts.pendingListings ? 'Waiting for review' : 'All clear', dot: queueCounts.pendingListings > 0, onClick: () => selectTab('moderation', 'listings') },
              { label: 'Pending edits', value: queueCounts.pendingEdits, note: queueCounts.pendingEdits ? 'Waiting for review' : 'All clear', dot: queueCounts.pendingEdits > 0, onClick: () => selectTab('moderation', 'edits') },
              { label: 'Verification queue', value: queueCounts.pendingVerifications, note: queueCounts.pendingVerifications ? 'Waiting for review' : 'All clear', dot: queueCounts.pendingVerifications > 0, onClick: () => selectTab('moderation', 'verification') },
              { label: 'Open reports', value: queueCounts.reports, note: queueCounts.reports ? 'Needs a decision' : 'All clear', dot: queueCounts.reports > 0, onClick: () => selectTab('moderation', 'reports') },
              { label: 'Paid members', value: paidMembers, note: `of ${memberships.length} companies`, onClick: () => selectTab('memberships') },
              { label: 'Companies', value: memberships.length, note: `${emailVerifiedCompanies} email verified`, onClick: () => selectTab('memberships') }
            ].map((stat) => (
              <button
                key={stat.label}
                type="button"
                onClick={stat.onClick}
                className="text-left bg-ink-900 border border-white/10 rounded-2xl p-5 hover:border-rust-500/60 transition-colors"
              >
                <div className="flex items-center gap-2 text-sm text-ink-200">
                  {stat.dot && <span className="w-2 h-2 rounded-full bg-rust-500 shrink-0" />}
                  <span className="truncate">{stat.label}</span>
                </div>
                <div className="text-3xl font-bold text-sand-50 mt-2 tabular-nums">{stat.value}</div>
                <div className="text-xs text-ink-200/60 mt-1">{stat.note}</div>
              </button>
            ))}
          </div>

          <section className="bg-ink-900 border border-white/10 rounded-2xl">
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
                    <div className="text-sm font-semibold text-sand-50">{formatEnum(String(log.action || '').toLowerCase())}</div>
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
      )}

      {/* MODERATION QUEUE */}
      {tab === 'moderation' && (
        <div className="space-y-6">
          <Card className={`p-6 ${modFilter === 'all' || modFilter === 'listings' ? '' : 'hidden'}`}>
            <h2 className="font-semibold text-purple-950 mb-3">Pending Company Listings ({queue.pendingListings.length})</h2>
            {queue.pendingListings.length === 0 ? (
              <p className="text-xs text-lavender-700">No pending listings.</p>
            ) : (
              <div className="space-y-3">
                {queue.pendingListings.map((c) => {
                  const conflict = isConflict(c._id);
                  const isOpen = expandedModId === `listing-${c._id}`;
                  const ceo = (c.teamMembers || []).find((m) => /ceo|chief executive|founder|owner|chair/i.test(m.role || '')) || c.teamMembers?.[0];
                  const ceoName = ceo ? `${ceo.firstName || ''} ${ceo.lastName || ''}`.trim() : '';
                  return (
                    <div key={c._id} className="border border-cream-200 rounded-xl p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-full bg-purple-900 text-cream-50 font-semibold text-sm flex items-center justify-center shrink-0 overflow-hidden">
                            {c.logoUrl ? (
                              <img src={c.logoUrl} alt={c.name} className="w-full h-full object-cover" />
                            ) : (
                              (c.name || 'C').slice(0, 2).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-purple-950 break-words">{c.name} {c.city && <span className="text-xs font-normal text-lavender-700">({c.city})</span>}</div>
                            <div className="text-xs text-lavender-700 break-words">{c.email} {c.website ? `· ${c.website}` : ''}</div>
                            {ceoName && (
                              <div className="text-xs text-lavender-700">
                                CEO: {ceoName}
                              </div>
                            )}
                            {conflict && <div className="text-xs text-rose-700 font-semibold mt-1">Conflict of Interest: Your affiliated company</div>}
                          </div>
                        </div>
                        <div className="relative shrink-0">
                          <button
                            type="button"
                            aria-label={`Actions for ${c.name}`}
                            aria-expanded={modMenuId === c._id}
                            onClick={() => setModMenuId(modMenuId === c._id ? null : c._id)}
                            className="p-2 rounded-lg border border-cream-200 text-purple-900 hover:bg-cream-50 transition-colors"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>
                          {modMenuId === c._id && (
                            <div className="absolute right-0 top-full mt-1 w-52 bg-white border border-cream-200 rounded-xl shadow-lg py-1 z-30 text-sm">
                              <button type="button" onClick={() => { setModMenuId(null); window.open(`/company/${c.slug}`, '_blank'); }} className="w-full text-left px-4 py-2 text-purple-950 hover:bg-cream-50">View company page ↗</button>
                              <button type="button" onClick={() => { setModMenuId(null); openCompanyDetail(c._id); }} className="w-full text-left px-4 py-2 text-purple-950 hover:bg-cream-50">View details</button>
                              <div className="my-1 border-t border-cream-100" />
                              <button type="button" disabled={conflict} onClick={() => { setModMenuId(null); decideListing(c._id, 'approve'); }} className="w-full text-left px-4 py-2 text-sage-800 hover:bg-sage-50 disabled:opacity-40">Approve</button>
                              <button type="button" disabled={conflict} onClick={() => { setModMenuId(null); decideListing(c._id, 'more_info'); }} className="w-full text-left px-4 py-2 text-purple-900 hover:bg-cream-50 disabled:opacity-40">Request info</button>
                              <button type="button" disabled={conflict} onClick={() => { setModMenuId(null); decideListing(c._id, 'reject'); }} className="w-full text-left px-4 py-2 text-rose-700 hover:bg-rose-50 disabled:opacity-40">Reject</button>
                            </div>
                          )}
                        </div>
                      </div>
                      {isOpen && (
                        <div className="pt-3 border-t border-cream-200 space-y-3 text-xs text-purple-900 bg-cream-50/60 p-3 rounded-lg">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div><strong>Email:</strong> {c.email || '—'}</div>
                            <div><strong>Phone:</strong> {c.phone || '—'}</div>
                            <div><strong>WhatsApp:</strong> {c.whatsapp || '—'}</div>
                            <div><strong>Website:</strong> {c.website || '—'}</div>
                            <div><strong>Team Size:</strong> {c.teamSizeBand || '—'}</div>
                            <div><strong>Business Since:</strong> {c.foundingYear || '—'}</div>
                            <div><strong>Verification:</strong> {formatEnum(c.verificationLevel)}</div>
                            <div><strong>Membership:</strong> {formatEnum(c.membershipStatus)}</div>
                            <div className="sm:col-span-2">
                              <strong>Location:</strong>{' '}
                              {[c.locations?.[0]?.address, c.locations?.[0]?.area, c.city].filter(Boolean).join(', ') || '—'}
                            </div>
                          </div>
                          {c.tagline && <div><strong>Tagline:</strong> {c.tagline}</div>}
                          {c.description && <div className="whitespace-pre-line"><strong>Description:</strong> {c.description}</div>}
                          {c.services?.length > 0 && (
                            <div><strong>Services:</strong> {c.services.map((s) => s.name).join(', ')}</div>
                          )}
                          {c.technologies?.length > 0 && (
                            <div><strong>Technologies:</strong> {c.technologies.join(', ')}</div>
                          )}
                          {c.industries?.length > 0 && (
                            <div><strong>Industries:</strong> {c.industries.join(', ')}</div>
                          )}
                          {c.socialLinks && Object.values(c.socialLinks).some(Boolean) && (
                            <div>
                              <strong>Social:</strong>{' '}
                              {Object.entries(c.socialLinks).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(' · ')}
                            </div>
                          )}
                          {c.portfolio?.length > 0 && <div><strong>Portfolio:</strong> {c.portfolio.length} item(s)</div>}
                          {c.teamMembers?.length > 0 && <div><strong>Team members:</strong> {c.teamMembers.length}</div>}
                          {c.ownerUserId && <div><strong>Owner account:</strong> {String(c.ownerUserId)}</div>}
                        </div>
                      )}
                    </div>
                  );
                })}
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
                    <div key={c._id} className="border border-cream-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="font-bold text-purple-950">{c.name}</div>
                        <div className="text-xs text-lavender-700">Changed fields: {Object.keys(c.pendingEdits || {}).join(', ')}</div>
                        {conflict && <div className="text-xs text-rose-700 font-semibold mt-1">Conflict of Interest: Another moderator must review.</div>}
                      </div>
                      <div className="flex gap-2">
                        <button disabled={conflict} onClick={() => decideListing(c._id, 'approve_edits')} className="px-3 py-1.5 bg-sage-600 hover:bg-sage-700 text-white text-xs font-semibold rounded-lg disabled:opacity-40 transition-colors">Approve Edits</button>
                        <button disabled={conflict} onClick={() => decideListing(c._id, 'reject_edits')} className="px-3 py-1.5 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-lg disabled:opacity-40 transition-colors">Reject Edits</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card className={`p-6 ${modFilter === 'all' || modFilter === 'verification' ? '' : 'hidden'}`}>
            <h2 className="font-semibold text-purple-950 mb-3">Business Verification Queue ({queue.pendingVerifications.length})</h2>
            {queue.pendingVerifications.length === 0 ? (
              <p className="text-xs text-lavender-700">No pending verification documents.</p>
            ) : (
              <div className="space-y-3">
                {queue.pendingVerifications.map((v) => {
                  const conflict = isConflict(v.companyId?._id);
                  return (
                    <div key={v._id} className="border border-cream-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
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
                      <div className="flex gap-2">
                        <button disabled={conflict} onClick={() => decideVerification(v._id, 'approved')} className="px-3 py-1.5 bg-sage-600 hover:bg-sage-700 text-white text-xs font-semibold rounded-lg disabled:opacity-40 transition-colors">Approve</button>
                        <button disabled={conflict} onClick={() => decideVerification(v._id, 'rejected')} className="px-3 py-1.5 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-lg disabled:opacity-40 transition-colors">Reject</button>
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
                    <div key={r._id} className="border border-cream-200 rounded-xl p-4 space-y-2">
                      <div className="flex flex-wrap justify-between gap-2 text-sm">
                        <div>
                          <strong className="text-purple-950">{r.companyId?.name}</strong> — <span className="uppercase text-rose-700 text-xs font-bold">{r.reason}</span> <span className="text-lavender-700 text-xs">({r.status})</span>
                        </div>
                        <div className="flex gap-2">
                          <button disabled={conflict} onClick={() => decideReport(r._id, 'dismiss')} className="px-3 py-1 bg-cream-100 hover:bg-cream-200 text-purple-900 text-xs font-semibold rounded-lg disabled:opacity-40 transition-colors">Dismiss</button>
                          <button disabled={conflict} onClick={() => decideReport(r._id, 'takedown')} className="px-3 py-1 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-lg disabled:opacity-40 transition-colors">Enforce Takedown</button>
                          {r.status === 'appealed' && (
                            <button disabled={conflict} onClick={() => decideReport(r._id, 'restore_appeal')} className="px-3 py-1 bg-sage-600 hover:bg-sage-700 text-white text-xs font-semibold rounded-lg disabled:opacity-40 transition-colors">Uphold Appeal & Restore</button>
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
                <tr key={c._id}>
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
                  <td className="py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button onClick={() => openCompanyDetail(c._id)} className="px-2.5 py-1 bg-rust-700 hover:bg-rust-600 text-white text-xs font-semibold rounded-lg transition-colors">View</button>
                      <select
                        value=""
                        aria-label={`Actions for ${c.name}`}
                        onChange={async (e) => {
                          const action = e.target.value;
                          e.target.value = '';
                          if (!action) return;
                          if (action === 'member') updateMembership(c._id, 'member', 'paid');
                          else if (action === 'lapsed') updateMembership(c._id, 'lapsed', 'overdue');
                          else if (action === 'non_member') updateMembership(c._id, 'non_member', 'na');
                          else if (action === 'remove') {
                            if (!window.confirm(`Remove ${c.name} and its linked login accounts? This cannot be undone.`)) return;
                            try {
                              const res = await apiFetch(`/admin/companies/${c._id}`, { method: 'DELETE' });
                              setMemberships((prev) => prev.filter((item) => item._id !== c._id));
                              setMsg({ type: 'success', text: res.message });
                            } catch (err) {
                              setMsg({ type: 'error', text: err.message });
                            }
                          }
                        }}
                        className="border border-cream-200 rounded-lg px-2 py-1 bg-white text-purple-900 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-lavender-500"
                      >
                        <option value="">Actions</option>
                        <option value="member">Member</option>
                        <option value="lapsed">Mark Lapsed</option>
                        <option value="non_member">Non-Member</option>
                        <option value="remove">Remove</option>
                      </select>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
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
                      <div>Location: {[c.locations?.[0]?.address, c.locations?.[0]?.area, c.city].filter(Boolean).join(', ') || '—'}</div>
                      <div>Website: {c.website || '—'}</div>
                      <div>Joined: {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '—'}</div>
                      <div>Owner: {companyDetail.owner ? `${companyDetail.owner.name} (${companyDetail.owner.email})` : '—'}</div>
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

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                  <div className="bg-ink-900 border border-white/10 rounded-2xl p-5 space-y-2">
                    <h3 className="font-semibold text-sand-50 mb-3">Identity &amp; Contact</h3>
                    <Row label="Tagline" value={c.tagline} />
                    <Row label="Description" value={c.description} />
                    <Row label="Team size" value={c.teamSizeBand} />
                    <Row label="Business since" value={c.foundingYear} />
                    <Row label="Languages" value={c.languages?.join(', ')} />
                    <Row label="Min. project" value={c.minProjectSize} />
                    <Row label="Hourly rate" value={c.hourlyRate} />
                  </div>

                  <div className="bg-ink-900 border border-white/10 rounded-2xl p-5 space-y-2">
                    <h3 className="font-semibold text-sand-50 mb-3">Services, Products &amp; Socials</h3>
                    <Row label="Services" value={(c.services || []).map((s) => s.name).join(', ')} />
                    <Row label="Industries" value={(c.industries || []).join(', ')} />
                    <Row label="Technologies" value={(c.technologies || []).join(', ')} />
                    <Row label="Products" value={(companyDetail.products || []).map((p) => p.name).join(', ')} />
                    <Row label="Social links" value={Object.entries(c.socialLinks || {}).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(' · ')} />
                    <Row label="Documents" value={(companyDetail.verifications || []).map((v) => `${v.documentType} (${v.status})`).join(', ')} />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button onClick={async () => { await updateMembership(c._id, 'member', 'paid'); openCompanyDetail(c._id); }} className="px-3 py-1.5 bg-sage-600 hover:bg-sage-700 text-white text-xs font-semibold rounded-lg transition-colors">Set Member (Paid)</button>
                  <button onClick={async () => { await updateMembership(c._id, 'lapsed', 'overdue'); openCompanyDetail(c._id); }} className="px-3 py-1.5 bg-lavender-600 hover:bg-lavender-700 text-white text-xs font-semibold rounded-lg transition-colors">Mark Lapsed</button>
                  <button onClick={async () => { await updateMembership(c._id, 'non_member', 'na'); openCompanyDetail(c._id); }} className="px-3 py-1.5 bg-cream-100 hover:bg-cream-200 text-purple-900 text-xs font-semibold rounded-lg transition-colors">Non-Member</button>
                  <button
                    onClick={async () => {
                      if (!window.confirm(`Remove ${c.name} and its linked login accounts? This cannot be undone.`)) return;
                      try {
                        const result = await apiFetch(`/admin/companies/${c._id}`, { method: 'DELETE' });
                        setMsg({ type: 'success', text: result.message });
                        setCompanyDetail(null);
                        loadTab('memberships');
                      } catch (err) { setMsg({ type: 'error', text: err.message }); }
                    }}
                    className="px-3 py-1.5 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-lg transition-colors"
                  >
                    Remove Company
                  </button>
                  <a href={`/company/${c.slug}`} target="_blank" rel="noreferrer" className="px-3 py-1.5 border border-white/20 text-sand-100 hover:bg-white/5 text-xs font-semibold rounded-lg transition-colors">View public profile ↗</a>
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* TAXONOMY */}
      {tab === 'taxonomy' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-6">
            <Card className="p-5">
              <form onSubmit={createCategory} className="space-y-3 text-sm">
                <h2 className="font-semibold text-purple-950">Add Category</h2>
                <input type="text" required placeholder="Category Name" value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} className={InputCls} />
                <select value={newCat.type} onChange={(e) => setNewCat({ ...newCat, type: e.target.value })} className={InputCls}>
                  <option value="service">Service Line</option>
                  <option value="product">Product Category</option>
                </select>
                <button type="submit" className="bg-ink-900 hover:bg-ink-800 text-sand-50 font-semibold px-4 py-2 rounded-xl transition-colors">Create Category</button>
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

          <Card className="p-5">
            <h2 className="font-semibold text-purple-950 mb-3">Active Categories ({taxonomy.categories.length})</h2>
            <div className="space-y-2 max-h-96 overflow-y-auto text-sm">
              {taxonomy.categories.map((c) => (
                <div key={c._id} className="flex justify-between items-center gap-2 border-b border-cream-100 pb-2">
                  <span className="text-purple-900 min-w-0 truncate">
                    {c.name} <span className="text-xs text-lavender-600">({c.type})</span>
                    {c.isRetired && <span className="ml-1.5 text-[10px] font-semibold uppercase text-rose-700">retired</span>}
                  </span>
                  <span className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-lavender-600 font-mono hidden sm:inline">/{c.slug}</span>
                    {!c.isRetired && (
                      <button
                        type="button"
                        onClick={() => retireCategory(c)}
                        className="px-2 py-1 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-lg transition-colors"
                      >
                        Remove
                      </button>
                    )}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* BULK CSV IMPORT */}
      {tab === 'import' && (
        <Card className="p-6 space-y-4 text-sm">
          <h2 className="font-semibold text-purple-950">Bulk Import Software Houses (CSV)</h2>
          <p className="text-xs text-lavender-700">Required columns: <code className="font-mono bg-cream-100 px-1.5 py-0.5 rounded">name,email</code>. Optional: <code className="font-mono bg-cream-100 px-1.5 py-0.5 rounded">city,website,teamSizeBand,membershipStatus,tagline</code></p>
          <textarea rows={6} value={csvText} onChange={(e) => setCsvText(e.target.value)} className={`${InputCls} font-mono text-xs`} />
          <button onClick={runCsvImport} className="bg-ink-900 hover:bg-ink-800 text-sand-50 font-semibold px-5 py-2.5 rounded-xl transition-colors">Validate & Import CSV</button>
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
                  <td className="py-2.5 pr-3 font-semibold text-purple-700">{log.action}</td>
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
            <h2 className="font-semibold text-purple-950 mb-1">Add team member</h2>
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
              <textarea rows={3} maxLength={300} placeholder="Short description" className={InputCls} value={teamForm.description} onChange={e => setTeamForm({ ...teamForm, description: e.target.value })} />
              <button type="submit" disabled={teamBusy} className="bg-rust-700 hover:bg-rust-600 text-sand-50 text-xs font-semibold px-4 py-2 rounded-xl transition-colors disabled:opacity-40">
                {teamBusy ? 'Adding…' : 'Add to team section'}
              </button>
            </form>
          </Card>

          <Card className="p-6">
            <h2 className="font-semibold text-purple-950 mb-4">Team on About Us ({teamMembers.length})</h2>
            {teamMembers.length === 0 ? (
              <p className="text-sm text-lavender-700">No team members yet. The section is hidden on the public page until you add one.</p>
            ) : (
              <div className="space-y-3">
                {teamMembers.map((m) => (
                  <div key={m._id} className="flex items-center gap-3 border border-cream-200 rounded-xl p-3">
                    <div className="w-11 h-11 rounded-full bg-purple-900 text-cream-50 text-xs font-bold flex items-center justify-center shrink-0 overflow-hidden">
                      {m.photoUrl ? <img src={m.photoUrl} alt={m.name} className="w-full h-full object-cover" /> : m.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-sm text-purple-950 truncate">{m.name}</div>
                      <div className="text-xs text-lavender-700 truncate">{m.role || 'Team member'}</div>
                    </div>
                    <button type="button" onClick={() => removeTeamMember(m)} aria-label={`Remove ${m.name}`} className="p-2 text-rose-700 hover:bg-rose-50 rounded-lg shrink-0">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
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
          {renderUserTable('GSHA staff', usersList.filter((u) => !u.companyId && !['buyer', 'company_user'].includes(u.role)))}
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
          </div>
        </div>
      </div>
    </div>
  );
}
