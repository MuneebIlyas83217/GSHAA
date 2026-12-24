import React, { useEffect, useState, useCallback } from 'react';
import {
  ShieldCheck, RefreshCw, CheckCircle2, XCircle, AlertTriangle, Sparkles, ExternalLink, FileText
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch, apiUrl, getToken } from '../utils/api';

function badgeStyle(level) {
  if (level === 'low' || level === 'strong' || level === 'pass' || level === 'verified') {
    return 'bg-sage-50 text-sage-800 border-sage-200';
  }
  if (level === 'medium' || level === 'manual_review' || level === 'partial' || level === 'admin_assisted') {
    return 'bg-amber-50 text-amber-800 border-amber-200';
  }
  if (level === 'high' || level === 'fail' || level === 'rejected') {
    return 'bg-rose-50 text-rose-800 border-rose-200';
  }
  return 'bg-cream-100 text-lavender-700 border-cream-200';
}

function labelize(str) {
  return String(str || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Computes exact missing/required items for any verification module card
 * whenever score < maxScore so admins immediately see why points were deducted.
 */
function getModuleMissingItems(key, mod, verification) {
  if (!mod || mod.status === 'pass') return [];
  const d = mod.details || {};
  const missing = [];

  if (key === 'phone') {
    if (!d.validFormat) missing.push('Valid Pakistani (+92) phone number required');
    if (!d.otpVerified && !verification?.phoneVerification?.verified) {
      missing.push('Phone OTP verification required');
    }
  } else if (key === 'location') {
    if (!d.lat && !d.lng && !d.formattedAddress) {
      missing.push('Area and city required');
    } else {
      if (d.inGujranwala === false) missing.push('Area inside Gujranwala required');
      if (!d.confirmed && !verification?.confirmedLocation?.confirmedAt) {
        missing.push('Company must confirm area & city (+4 pts)');
      }
    }
  } else if (key === 'website') {
    if (!d.url && mod.status === 'needs_info') {
      missing.push('Company website URL required');
    } else {
      if (d.reachable === false) missing.push('Website must be reachable online');
      if (d.isHttps === false) missing.push('HTTPS (SSL) required');
      if (d.nameMatched === false) missing.push('Company name not found on website');
      if (d.domainMatch === false) missing.push('Email domain should match website');
      if (d.hasContactInfo === false) missing.push('Contact email/phone missing on site');
    }
  } else if (key === 'registration') {
    if (!d.documentCount) missing.push('Optional for listing — next step after approval');
    if (d.duplicateDetected) missing.push('Resolve duplicate registration/NTN number');
    if (mod.status === 'admin_assisted') missing.push('Admin check on FBR/SECP/PSEB portal');
  } else if (key === 'onlinePresence') {
    if (!d.linkedinValid) missing.push('Add a valid LinkedIn company profile URL');
    else if (d.linkedinType === 'in') missing.push('Use a LinkedIn company page (/company/...)');
    else if (d.linkedinApiConfigured === false) missing.push('Optional: add LINKEDIN_ACCESS_TOKEN for API verification');
  }

  if (missing.length === 0 && (mod.score || 0) < (mod.maxScore || 0)) {
    missing.push('Additional supporting evidence required for full score');
  }
  return missing;
}

export default function AdminVerificationPanel({ isConflict }) {
  const [items, setItems] = useState([]);
  const [scope, setScope] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [report, setReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [batchBusy, setBatchBusy] = useState(false);
  const [batchSummary, setBatchSummary] = useState(null);
  const [reason, setReason] = useState('');

  const loadPending = useCallback(async (nextScope = scope) => {
    setLoading(true);
    try {
      const res = await apiFetch(`/verification/admin/pending?scope=${encodeURIComponent(nextScope)}`);
      setItems(res.verifications || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    loadPending(scope);
  }, [scope, loadPending]);

  async function openReport(verificationId) {
    if (selectedId === verificationId) {
      setSelectedId(null);
      setReport(null);
      return;
    }
    setSelectedId(verificationId);
    setReportLoading(true);
    setReason('');
    try {
      const res = await apiFetch(`/verification/admin/${verificationId}`);
      setReport(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setReportLoading(false);
    }
  }

  async function triggerRecheck(verificationId) {
    setActionBusy(true);
    try {
      const res = await apiFetch(`/verification/admin/${verificationId}/recheck`, { method: 'POST' });
      toast.success(res.message);
      await loadPending();
      const updated = await apiFetch(`/verification/admin/${verificationId}`);
      setReport(updated);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActionBusy(false);
    }
  }

  async function submitDecision(verificationId, action) {
    if (['reject', 'request-info'].includes(action) && !reason.trim()) {
      toast.error('Please enter a reason before submitting this decision.');
      return;
    }
    setActionBusy(true);
    try {
      const res = await apiFetch(`/verification/admin/${verificationId}/${action}`, {
        method: 'POST',
        body: JSON.stringify({ reason: reason.trim() })
      });
      toast.success(res.message);
      setSelectedId(null);
      setReport(null);
      setReason('');
      await loadPending();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActionBusy(false);
    }
  }

  async function runAllPending() {
    setBatchBusy(true);
    setBatchSummary(null);
    try {
      const res = await apiFetch('/verification/admin/run-pending', { method: 'POST' });
      toast.success(res.message);
      setBatchSummary(res.summary || null);
      await loadPending();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBatchBusy(false);
    }
  }

  return (
    <div className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-purple-950 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-rust-700" />
            Automated Verification Reports ({items.length})
          </h2>
          <p className="text-xs text-lavender-700 mt-0.5">
            Evidence-based scoring &amp; auto-approval policy. Missing-info emails are only sent when you press Request Info.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={batchBusy || loading}
            onClick={runAllPending}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rust-700 hover:bg-rust-800 text-white text-xs font-semibold disabled:opacity-40"
          >
            <Sparkles className={`w-3.5 h-3.5 ${batchBusy ? 'animate-pulse' : ''}`} />
            {batchBusy ? 'Checking pending…' : 'Run Checks on All Pending'}
          </button>
          <button
            type="button"
            onClick={() => loadPending(scope)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-cream-200 text-xs font-semibold text-purple-950 hover:bg-cream-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Scope Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-cream-200 pb-3">
        {[
          ['pending', 'Pending Review'],
          ['approved', 'Approved Companies'],
          ['all', 'All Companies']
        ].map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => {
              setScope(val);
              setSelectedId(null);
              setReport(null);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
              scope === val
                ? 'bg-ink-900 text-sand-50 border-ink-900'
                : 'bg-white text-purple-950 border-cream-200 hover:bg-cream-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {batchSummary && (
        <div className="rounded-xl border border-cream-200 bg-cream-50 p-3.5 text-xs text-purple-950 space-y-1">
          <div className="font-semibold">
            Checked {batchSummary.total} listing(s) —{' '}
            <span className="text-sage-800">{batchSummary.autoApproved} auto-approved</span>,{' '}
            <span className="text-amber-800">{batchSummary.requestedInfo} flagged as needs info (no email sent)</span>
            {batchSummary.skipped ? `, ${batchSummary.skipped} skipped` : ''}
            {batchSummary.errors ? `, ${batchSummary.errors} error(s)` : ''}.
          </div>
          {Array.isArray(batchSummary.results) && batchSummary.results.length > 0 && (
            <ul className="space-y-0.5 text-lavender-700 pt-1">
              {batchSummary.results.map((r) => (
                <li key={r.companyId}>
                  <span className="font-medium text-purple-950">{r.name}</span>:{' '}
                  {r.status === 'auto_approved' && <span className="text-sage-800">Auto-approved ({r.score}/100)</span>}
                  {r.status === 'needs_info' && (
                    <span className="text-amber-800">
                      Insufficient info ({r.score}/100) — click Request Info to email
                    </span>
                  )}
                  {r.status === 'skipped' && <span>Skipped ({r.reason})</span>}
                  {r.status === 'error' && <span className="text-rose-700">Error: {r.reason}</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {loading || batchBusy ? (
        <div className="space-y-3" role="status" aria-label="Running verification checks">
          {[1, 2, 3].map((i) => (
            <div key={i} className="border border-cream-200 rounded-xl p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="skeleton w-10 h-10 rounded-full shrink-0" />
                <div className="space-y-2 flex-1">
                  <div className="skeleton h-3.5 w-40 rounded" />
                  <div className="skeleton h-2.5 w-56 rounded" />
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="skeleton h-6 w-16 rounded-full" />
                <div className="skeleton h-6 w-20 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="text-xs text-lavender-700">No pending automated verification reports.</p>
      ) : (
        <div className="space-y-3">
          {items.map((v) => {
            const comp = v.companyId || {};
            const conflict = isConflict ? isConflict(comp._id) : false;
            const expanded = selectedId === v._id;

            return (
              <div key={v._id} className="border border-cream-200 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => openReport(v._id)}
                  className="w-full p-4 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-cream-50/50 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-purple-950 text-sm">
                      {comp.name || 'Company'}{' '}
                      <span className="text-xs font-normal text-lavender-700">({comp.city || 'Gujranwala'})</span>
                    </div>
                    <div className="text-xs text-lavender-700 mt-0.5">
                      {comp.email || '—'} · Status: {labelize(v.overallStatus)}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-ink-900 text-sand-50 tabular-nums">
                      {v.score ?? 0} / 100
                    </span>
                    <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${badgeStyle(v.riskLevel)}`}>
                      Risk: {labelize(v.riskLevel || 'unknown')}
                    </span>
                    <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${badgeStyle(v.scoreBand)}`}>
                      {labelize(v.scoreBand || 'insufficient')}
                    </span>
                  </div>
                </button>

                {expanded && (
                  <div className="border-t border-cream-200 p-4 bg-cream-50/40 space-y-4 text-xs">
                    {reportLoading || !report ? (
                      <div className="skeleton h-28 rounded-xl" />
                    ) : (
                      <>
                        {/* Module Breakdown */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                          {[
                            ['phone', 'Phone'],
                            ['location', 'Area & City'],
                            ['website', 'Website'],
                            ['registration', 'Registration (Post-listing)'],
                            ['onlinePresence', 'Online Presence'],
                          ].map(([key, label]) => {
                            const mod = report.verification?.modules?.[key] || {};
                            const missing = getModuleMissingItems(key, mod, report.verification);
                            return (
                              <div key={key} className="bg-white border border-cream-200 rounded-xl p-3 space-y-1.5">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-semibold text-purple-950">{label}</span>
                                  <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${badgeStyle(mod.status)}`}>
                                    {labelize(mod.status || 'pending')}
                                  </span>
                                </div>
                                <div className="font-mono text-lavender-700">
                                  {mod.score || 0} / {mod.maxScore || 0} pts
                                </div>
                                <p className="text-[11px] text-lavender-800 leading-snug">{mod.summary}</p>
                                {missing.length > 0 && (
                                  <div className="pt-1.5 mt-1 border-t border-cream-100 space-y-0.5">
                                    <div className="text-[10px] font-semibold uppercase tracking-wide text-amber-800">
                                      Required
                                    </div>
                                    <ul className="space-y-0.5 text-[10px] text-amber-900 list-disc pl-3.5">
                                      {missing.map((item, idx) => <li key={idx}>{item}</li>)}
                                    </ul>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* AI Analysis */}
                        {report.verification?.aiAnalysis?.summary && (
                          <div className="bg-white border border-cream-200 rounded-xl p-4 space-y-2">
                            <div className="flex items-center gap-1.5 font-semibold text-purple-950">
                              <Sparkles className="w-4 h-4 text-rust-700" />
                              Advisory Analysis ({labelize(report.verification.aiAnalysis.provider)})
                            </div>
                            <p className="text-lavender-800 leading-relaxed">{report.verification.aiAnalysis.summary}</p>
                            <p className="font-medium text-ink-900">
                              Recommendation: {report.verification.aiAnalysis.recommendation}
                            </p>
                            {report.verification.aiAnalysis.discrepancies?.length > 0 && (
                              <div className="text-rose-700 space-y-0.5">
                                <strong className="inline-flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" /> Discrepancies:</strong>
                                <ul className="list-disc pl-5">
                                  {report.verification.aiAnalysis.discrepancies.map((d, i) => <li key={i}>{d}</li>)}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Official Portal Check Links & Uploaded Documents */}
                        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-cream-200 rounded-xl p-3">
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="font-semibold text-purple-950 inline-flex items-center gap-1">
                              <FileText className="w-3.5 h-3.5" /> Docs ({report.documents?.length || 0}):
                            </span>
                            {(report.documents || []).map((doc) => (
                              <button
                                key={doc._id}
                                type="button"
                                onClick={async () => {
                                  const res = await fetch(apiUrl(`/verification/document/${doc._id}`), {
                                    headers: { Authorization: `Bearer ${getToken()}` }
                                  });
                                  const blob = await res.blob();
                                  window.open(URL.createObjectURL(blob), '_blank');
                                }}
                                className="text-purple-700 underline font-semibold uppercase"
                              >
                                {doc.documentType} ({doc.documentNumber || 'view'})
                              </button>
                            ))}
                          </div>
                          <div className="flex items-center gap-3">
                            <a href="https://e.fbr.gov.pk/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-rust-700 font-semibold hover:underline">
                              FBR Portal <ExternalLink className="w-3 h-3" />
                            </a>
                            <a href="https://eservices.secp.gov.pk/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-rust-700 font-semibold hover:underline">
                              SECP Portal <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        </div>

                        {/* Admin Decision Controls */}
                        {conflict ? (
                          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
                            Conflict of Interest: You cannot approve or reject your own or affiliated company.
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            <textarea
                              rows={2}
                              value={reason}
                              onChange={(e) => setReason(e.target.value)}
                              placeholder="Notes / reason (required for Reject or Request Info)…"
                              className="w-full border border-cream-200 rounded-xl px-3 py-2 text-xs bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500"
                            />
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() => triggerRecheck(v._id)}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cream-100 hover:bg-cream-200 text-purple-950 font-semibold disabled:opacity-50"
                              >
                                <RefreshCw className={`w-3.5 h-3.5 ${actionBusy ? 'animate-spin' : ''}`} /> Recheck
                              </button>
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() => submitDecision(v._id, 'approve')}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sage-600 hover:bg-sage-700 text-white font-semibold disabled:opacity-50"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                              </button>
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() => submitDecision(v._id, 'request-info')}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-lavender-600 hover:bg-lavender-700 text-white font-semibold disabled:opacity-50"
                              >
                                <AlertTriangle className="w-3.5 h-3.5" /> Request Info
                              </button>
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() => submitDecision(v._id, 'reject')}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-semibold disabled:opacity-50"
                              >
                                <XCircle className="w-3.5 h-3.5" /> Reject
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
