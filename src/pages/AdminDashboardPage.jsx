import React, { useEffect, useState } from 'react';
import {
  Shield, Users, Layers, FileUp, BarChart3, History, FileText, KeyRound, AlertTriangle, CheckCircle2
} from 'lucide-react';
import { apiFetch, getToken, apiUrl } from '../utils/api';
import { toast } from 'sonner';
import { useAuth } from '../context/useAuth';
import { PAGE_CONTAINER } from '../utils/layout';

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
  super_admin: ['moderation', 'memberships', 'taxonomy', 'import', 'analytics', 'audit', 'content', 'users', 'deletions'],
  moderator: ['moderation', 'taxonomy', 'analytics', 'audit', 'deletions'],
  governance_committee: ['moderation', 'analytics', 'audit', 'deletions'],
  membership_officer: ['memberships', 'import', 'analytics'],
  content_editor: ['content', 'taxonomy'],
  auditor: ['audit', 'analytics'],
};

const ALL_TABS = [
  { id: 'moderation', label: 'Moderation Queue', Icon: Shield },
  { id: 'memberships', label: 'Memberships', Icon: Users },
  { id: 'taxonomy', label: 'Taxonomy', Icon: Layers },
  { id: 'import', label: 'Bulk CSV Import', Icon: FileUp },
  { id: 'analytics', label: 'Sector Analytics', Icon: BarChart3 },
  { id: 'audit', label: 'Audit Log', Icon: History },
  { id: 'content', label: 'Legal & Policies', Icon: FileText },
  { id: 'users', label: 'Roles & MFA', Icon: KeyRound },
  { id: 'deletions', label: 'Deletion Requests', Icon: Users },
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

  const isConflict = (companyId) => {
    if (!user) return false;
    if (user.companyId && String(user.companyId) === String(companyId)) return true;
    return user.affiliatedCompanyIds?.some((id) => String(id) === String(companyId));
  };

  async function loadTab(activeTab) {
    setMsg({ type: '', text: '' });
    try {
      if (activeTab === 'moderation') {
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
    <div className={`${PAGE_CONTAINER} py-8 animate-fadein`}>
      <div className="mb-6">
        <div className="text-xs font-medium text-purple-700 mb-1">Governance console</div>
        <h1 className="text-2xl font-semibold text-purple-950">GSHA Administration & Governance</h1>
        <p className="text-sm text-lavender-700 mt-1">
          Signed in as <strong className="font-semibold text-purple-950">{user?.name}</strong> ({formatEnum(user?.role)})
        </p>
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

      <div className="flex flex-wrap gap-2 border-b border-cream-200 pb-4 mb-6">
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
              tab === id ? 'bg-ink-900 text-sand-50 shadow-sm' : 'bg-white border border-cream-200 text-ink-900 hover:bg-cream-100'
            }`}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {/* MODERATION QUEUE */}
      {tab === 'moderation' && (
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="font-semibold text-purple-950 mb-3">Pending Company Listings ({queue.pendingListings.length})</h2>
            {queue.pendingListings.length === 0 ? (
              <p className="text-xs text-lavender-700">No pending listings.</p>
            ) : (
              <div className="space-y-3">
                {queue.pendingListings.map((c) => {
                  const conflict = isConflict(c._id);
                  const isOpen = expandedModId === `listing-${c._id}`;
                  return (
                    <div key={c._id} className="border border-cream-200 rounded-xl p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <div className="font-bold text-purple-950">{c.name} <span className="text-xs font-normal text-lavender-700">({c.city})</span></div>
                          <div className="text-xs text-lavender-700">{c.email} {c.website ? `· ${c.website}` : ''}</div>
                          {conflict && <div className="text-xs text-rose-700 font-semibold mt-1">Conflict of Interest: Your affiliated company</div>}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button type="button" onClick={() => setExpandedModId(isOpen ? null : `listing-${c._id}`)} className="px-3 py-1.5 bg-cream-100 hover:bg-cream-200 text-purple-950 text-xs font-semibold rounded-lg transition-colors">
                            {isOpen ? 'Hide Details' : 'View Details'}
                          </button>
                          <button disabled={conflict} onClick={() => decideListing(c._id, 'approve')} className="px-3 py-1.5 bg-sage-600 hover:bg-sage-700 text-white text-xs font-semibold rounded-lg disabled:opacity-40 transition-colors">Approve</button>
                          <button disabled={conflict} onClick={() => decideListing(c._id, 'more_info')} className="px-3 py-1.5 bg-lavender-600 hover:bg-lavender-700 text-white text-xs font-semibold rounded-lg disabled:opacity-40 transition-colors">Request Info</button>
                          <button disabled={conflict} onClick={() => decideListing(c._id, 'reject')} className="px-3 py-1.5 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-lg disabled:opacity-40 transition-colors">Reject</button>
                        </div>
                      </div>
                      {isOpen && (
                        <div className="pt-3 border-t border-cream-200 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-purple-900 bg-cream-50/60 p-3 rounded-lg">
                          <div><strong>Tagline:</strong> {c.tagline || '—'}</div>
                          <div><strong>Phone:</strong> {c.phone || '—'}</div>
                          <div><strong>Team Size:</strong> {c.teamSizeBand || '—'}</div>
                          <div><strong>Services:</strong> {c.services?.map((s) => s.name).join(', ') || '—'}</div>
                          <div className="sm:col-span-2"><strong>Description:</strong> {c.description || '—'}</div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card className="p-6">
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

          <Card className="p-6">
            <h2 className="font-semibold text-purple-950 mb-3">Business Verification Queue ({queue.pendingVerifications.length})</h2>
            {queue.pendingVerifications.length === 0 ? (
              <p className="text-xs text-lavender-700">No pending verification documents.</p>
            ) : (
              <div className="space-y-3">
                {queue.pendingVerifications.map((v) => {
                  const conflict = isConflict(v.companyId?._id);
                  return (
                    <div key={v._id} className="border border-cream-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                      <div>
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

          <Card className="p-6">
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
      {tab === 'memberships' && (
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
              {memberships.map((c) => (
                <tr key={c._id}>
                  <td className="py-3 pr-4 font-semibold text-purple-950">{c.name}</td>
                  <td className="py-3 pr-4 text-xs text-ink-900">{formatEnum(c.verificationLevel)}</td>
                  <td className="py-3 pr-4 text-xs text-ink-900">{formatEnum(c.membershipStatus)}</td>
                  <td className="py-3 pr-4 text-xs text-ink-900">{formatEnum(c.membershipFeeStatus)}</td>
                  <td className="py-3 flex flex-wrap gap-2">
                    <button onClick={() => updateMembership(c._id, 'member', 'paid')} className="px-2.5 py-1 bg-sage-600 hover:bg-sage-700 text-white text-xs font-semibold rounded-lg transition-colors">Set Member (Paid)</button>
                    <button onClick={() => updateMembership(c._id, 'lapsed', 'overdue')} className="px-2.5 py-1 bg-lavender-600 hover:bg-lavender-700 text-white text-xs font-semibold rounded-lg transition-colors">Mark Lapsed</button>
                    <button onClick={() => updateMembership(c._id, 'non_member', 'na')} className="px-2.5 py-1 bg-cream-100 hover:bg-cream-200 text-purple-900 text-xs font-semibold rounded-lg transition-colors">Non-Member</button>
                    <button
                      onClick={async () => {
                        if (!window.confirm(`Remove ${c.name}? This cannot be undone.`)) return;
                        try {
                          const res = await apiFetch(`/admin/companies/${c._id}`, { method: 'DELETE' });
                          setMemberships((prev) => prev.filter((item) => item._id !== c._id));
                          setMsg({ type: 'success', text: res.message });
                        } catch (err) {
                          setMsg({ type: 'error', text: err.message });
                        }
                      }}
                      className="px-2.5 py-1 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-lg transition-colors"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </Card>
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
                <div key={c._id} className="flex justify-between items-center border-b border-cream-100 pb-2">
                  <span className="text-purple-900">{c.name} <span className="text-xs text-lavender-600">({c.type})</span></span>
                  <span className="text-xs text-lavender-600 font-mono">/{c.slug}</span>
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

          <Card className="p-6 overflow-x-auto">
            <h2 className="font-semibold text-purple-950 mb-4">User Role Assignments</h2>
            <table className="w-full text-xs text-left">
              <thead className="uppercase text-lavender-700 border-b border-cream-200">
                <tr>
                  <th className="py-2.5 pr-3">Name</th>
                  <th className="py-2.5 pr-3">Email</th>
                  <th className="py-2.5 pr-3">Company</th>
                  <th className="py-2.5">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-100">
                {usersList.map((u) => (
                  <tr key={u._id}>
                    <td className="py-2.5 pr-3 font-semibold text-purple-950">{u.name}</td>
                    <td className="py-2.5 pr-3 text-ink-900">{u.email}</td>
                    <td className="py-2.5 pr-3 text-ink-900">{u.companyId?.name || '—'}</td>
                    <td className="py-2.5">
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
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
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
  );
}
