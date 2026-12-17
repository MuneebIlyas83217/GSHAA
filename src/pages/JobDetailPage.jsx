import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  MapPin, Briefcase, Clock, Wallet, Building2, Bookmark, Flag, ArrowLeft, CheckCircle2,
  CalendarClock, Send, ShieldCheck, GraduationCap, Layers
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../utils/api';
import { useAuth } from '../context/useAuth';
import { PAGE_CONTAINER } from '../utils/layout';
import { jobTypeLabel, workModeLabel, experienceLabel, salaryLabel, postedAgo } from '../utils/jobs';

export default function JobDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [showApply, setShowApply] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportDetails, setReportDetails] = useState('');

  function load() {
    apiFetch(`/jobs/${id}`)
      .then(setData)
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
    document.title = 'Job details — Gujranwala Software House Association';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function apply() {
    setBusy(true);
    try {
      const res = await apiFetch(`/jobs/${id}/apply`, { method: 'POST', body: JSON.stringify({ note }) });
      toast.success(res.message);
      setShowApply(false);
      setNote('');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleSave() {
    try {
      await apiFetch(`/jobs/${id}/save`, { method: data.isSaved ? 'DELETE' : 'POST' });
      setData((prev) => ({ ...prev, isSaved: !prev.isSaved }));
      toast.success(data.isSaved ? 'Removed from saved jobs' : 'Job saved');
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function report(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiFetch(`/jobs/${id}/report`, { method: 'POST', body: JSON.stringify({ details: reportDetails }) });
      toast.success(res.message);
      setShowReport(false);
      setReportDetails('');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (error) {
    return (
      <div className={`${PAGE_CONTAINER} py-16 text-center`}>
        <h1 className="text-xl font-semibold text-purple-950 mb-2">Job not available</h1>
        <p className="text-sm text-lavender-700 mb-5">{error}</p>
        <Link to="/jobs" className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-700 hover:text-purple-600">
          <ArrowLeft className="w-4 h-4" /> Back to all jobs
        </Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className={`${PAGE_CONTAINER} py-10`}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-4"><div className="skeleton h-40 rounded-2xl" /><div className="skeleton h-72 rounded-2xl" /></div>
          <div className="skeleton h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  const { job, hasApplied, isSaved } = data;
  const company = job.companyId || {};
  const isSeeker = user?.role === 'job_seeker';

  return (
    <div className={`${PAGE_CONTAINER} py-8 animate-fadein`}>
      <div className="flex flex-wrap items-center gap-2 text-xs text-lavender-700 mb-5">
        <Link to="/jobs" className="hover:text-purple-700 transition-colors">Jobs</Link>
        <span>/</span>
        <span className="text-purple-950 font-medium truncate max-w-[16rem]">{job.title}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Main */}
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-white border border-cream-200 rounded-2xl p-5 sm:p-7 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-semibold text-purple-950 break-words">{job.title}</h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-2 text-sm text-lavender-700">
                  <Link to={`/company/${company.slug}`} className="inline-flex items-center gap-1.5 font-semibold text-purple-900 hover:text-purple-700 transition-colors">
                    <Building2 className="w-4 h-4 shrink-0" strokeWidth={1.5} /> {company.name}
                  </Link>
                  <span className="inline-flex items-center gap-1"><MapPin className="w-4 h-4 shrink-0" strokeWidth={1.5} /> {job.location}</span>
                  <span className="inline-flex items-center gap-1"><Clock className="w-4 h-4 shrink-0" strokeWidth={1.5} /> {postedAgo(job.createdAt)}</span>
                </div>
              </div>
              {user && (
                <button
                  type="button"
                  onClick={toggleSave}
                  aria-label={isSaved ? 'Remove from saved jobs' : 'Save job'}
                  className={`p-2.5 rounded-xl border transition-colors shrink-0 ${isSaved ? 'bg-lavender-100 border-lavender-300 text-purple-700' : 'border-cream-200 text-lavender-500 hover:text-purple-700 hover:border-lavender-300'}`}
                >
                  <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 mt-4">
              <span className="px-2.5 py-1 rounded-full bg-cream-50 border border-cream-200 text-xs font-semibold text-purple-900">{jobTypeLabel(job.jobType)}</span>
              <span className="px-2.5 py-1 rounded-full bg-cream-50 border border-cream-200 text-xs font-semibold text-purple-900">{workModeLabel(job.workMode)}</span>
              <span className="px-2.5 py-1 rounded-full bg-cream-50 border border-cream-200 text-xs font-semibold text-purple-900">{experienceLabel(job.experienceLevel)}</span>
              <span className="px-2.5 py-1 rounded-full bg-cream-50 border border-cream-200 text-xs font-semibold text-purple-900">{job.category}</span>
            </div>

            {salaryLabel(job.salaryMin, job.salaryMax) && (
              <div className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-rust-700">
                <Wallet className="w-4 h-4" strokeWidth={1.5} /> {salaryLabel(job.salaryMin, job.salaryMax)}
              </div>
            )}

            <div className="mt-5 pt-5 border-t border-cream-100 flex flex-wrap items-center gap-3">
              {hasApplied ? (
                <span className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-sage-50 border border-sage-200 text-sage-800 text-sm font-semibold">
                  <CheckCircle2 className="w-4 h-4" /> Application submitted
                </span>
              ) : !user ? (
                <Link
                  to={`/login?type=buyer&next=/jobs/${job._id}`}
                  className="btn-press inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-rust-700 hover:bg-rust-600 text-sand-50 text-sm font-semibold transition-colors"
                >
                  <Send className="w-4 h-4" /> Sign in to apply
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowApply((v) => !v)}
                  className="btn-press inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-rust-700 hover:bg-rust-600 text-sand-50 text-sm font-semibold transition-colors"
                >
                  <Send className="w-4 h-4" /> Apply now
                </button>
              )}
              {!user && (
                <Link to="/register-job-seeker" className="text-sm font-semibold text-purple-700 hover:text-purple-600">
                  New here? Create a job seeker account →
                </Link>
              )}
              {user && !isSeeker && user.companyId && (
                <span className="text-xs text-lavender-700">You are signed in with a company account.</span>
              )}
            </div>

            {showApply && user && !hasApplied && (
              <div className="mt-4 p-4 rounded-xl bg-cream-50/70 border border-cream-200">
                {!isSeeker && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5 mb-3">
                    Applications use a job seeker profile. Sign in with a job seeker account to apply.
                  </p>
                )}
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Note to the employer (optional, max 300 characters)</label>
                <textarea
                  rows={3}
                  maxLength={300}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Why are you a good fit for this role?"
                  className="w-full border border-cream-200 rounded-xl px-3.5 py-2.5 text-sm bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500"
                />
                <div className="flex items-center justify-between gap-2 mt-2">
                  <span className="text-[11px] text-lavender-600">Your saved profile and CV are attached automatically.</span>
                  <span className="text-[11px] text-lavender-600 tabular-nums">{note.length}/300</span>
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  <button
                    type="button"
                    onClick={apply}
                    disabled={busy || !isSeeker}
                    className="px-4 py-2 rounded-xl bg-rust-700 hover:bg-rust-600 text-sand-50 text-sm font-semibold transition-colors disabled:opacity-40"
                  >
                    {busy ? 'Submitting…' : 'Submit application'}
                  </button>
                  {isSeeker && (
                    <Link to="/job-seeker" className="px-4 py-2 rounded-xl border border-cream-200 text-sm font-semibold text-purple-900 hover:bg-cream-50 transition-colors">
                      Update profile / CV
                    </Link>
                  )}
                  <button type="button" onClick={() => setShowApply(false)} className="px-4 py-2 rounded-xl text-sm font-semibold text-lavender-700 hover:text-purple-900 transition-colors">
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Description */}
          <div className="bg-white border border-cream-200 rounded-2xl p-5 sm:p-7 shadow-card">
            <h2 className="text-base font-semibold text-purple-950 mb-3">Job description</h2>
            <div className="text-sm text-purple-900/85 leading-relaxed whitespace-pre-line">{job.description}</div>
          </div>

          {/* Skills */}
          {job.skills?.length > 0 && (
            <div className="bg-white border border-cream-200 rounded-2xl p-5 sm:p-7 shadow-card">
              <h2 className="text-base font-semibold text-purple-950 mb-3">Skills</h2>
              <div className="flex flex-wrap gap-2">
                {job.skills.map((skill) => (
                  <span key={skill} className="px-3 py-1 rounded-full bg-cream-50 border border-cream-200 text-xs font-semibold text-purple-900">{skill}</span>
                ))}
              </div>
            </div>
          )}

          {/* Report */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <span className="text-xs text-lavender-700 inline-flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5" /> GSHA never charges candidates for a job.</span>
            {user && (
              <button type="button" onClick={() => setShowReport((v) => !v)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-lavender-600 hover:text-rose-700 transition-colors">
                <Flag className="w-3.5 h-3.5" /> Report this job
              </button>
            )}
          </div>
          {showReport && (
            <form onSubmit={report} className="bg-white border border-cream-200 rounded-2xl p-5 shadow-card space-y-3">
              <h2 className="text-sm font-semibold text-purple-950">Report this job</h2>
              <textarea
                rows={3}
                required
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="What is wrong with this job? (e.g. asks for a fee, misleading, discriminatory)"
                className="w-full border border-cream-200 rounded-xl px-3.5 py-2.5 text-sm bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500"
              />
              <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-sm font-semibold transition-colors disabled:opacity-40">
                {busy ? 'Sending…' : 'Submit report'}
              </button>
            </form>
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-5">
          <div className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
            <h2 className="text-base font-semibold text-purple-950 mb-4">Company</h2>
            <Link to={`/company/${company.slug}`} className="group flex items-center gap-3 min-w-0">
              <div className={`w-12 h-12 ${company.logoUrl ? 'rounded-full' : 'rounded-xl'} bg-purple-900 text-cream-50 font-semibold text-sm flex items-center justify-center shrink-0 overflow-hidden`}>
                {company.logoUrl ? <img src={company.logoUrl} alt={company.name} className="w-full h-full object-cover" /> : (company.name || 'C').slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-sm text-purple-950 truncate group-hover:text-purple-700 transition-colors">{company.name}</div>
                <div className="text-xs text-lavender-700 truncate">{company.city || 'Gujranwala'}</div>
              </div>
            </Link>
            {company.tagline && <p className="text-xs text-lavender-700 mt-3 leading-relaxed">{company.tagline}</p>}
            <Link to={`/company/${company.slug}`} className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-purple-700 hover:text-purple-600">
              View company profile →
            </Link>
          </div>

          <div className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card space-y-3 text-sm">
            <h2 className="text-base font-semibold text-purple-950 mb-1">Job overview</h2>
            <div className="flex items-center gap-2 text-lavender-700"><Briefcase className="w-4 h-4 shrink-0" strokeWidth={1.5} /><span>{jobTypeLabel(job.jobType)}</span></div>
            <div className="flex items-center gap-2 text-lavender-700"><Layers className="w-4 h-4 shrink-0" strokeWidth={1.5} /><span>{workModeLabel(job.workMode)}</span></div>
            <div className="flex items-center gap-2 text-lavender-700"><GraduationCap className="w-4 h-4 shrink-0" strokeWidth={1.5} /><span>{experienceLabel(job.experienceLevel)}</span></div>
            <div className="flex items-center gap-2 text-lavender-700"><MapPin className="w-4 h-4 shrink-0" strokeWidth={1.5} /><span>{job.location}</span></div>
            <div className="flex items-center gap-2 text-lavender-700">
              <CalendarClock className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>Apply before {job.deadline ? new Date(job.deadline).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</span>
            </div>
            {salaryLabel(job.salaryMin, job.salaryMax) && (
              <div className="flex items-center gap-2 text-lavender-700"><Wallet className="w-4 h-4 shrink-0" strokeWidth={1.5} /><span>{salaryLabel(job.salaryMin, job.salaryMax)}</span></div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
