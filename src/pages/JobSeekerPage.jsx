import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  UserRound, FileText, Bookmark, Upload, Trash2, CheckCircle2, MapPin, Clock, ArrowRight, Save
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../utils/api';
import { useAuth } from '../context/useAuth';
import { PAGE_CONTAINER } from '../utils/layout';
import { APPLICATION_STATUS_CLS, applicationStatusLabel, jobTypeLabel, workModeLabel } from '../utils/jobs';

const inputCls = 'w-full border border-cream-200 rounded-xl px-3.5 py-2.5 text-sm bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500 focus:border-transparent placeholder-lavender-400';

const TABS = [
  { id: 'profile', label: 'My Profile', Icon: UserRound },
  { id: 'applications', label: 'My Applications', Icon: FileText },
  { id: 'saved', label: 'Saved Jobs', Icon: Bookmark }
];

export default function JobSeekerPage() {
  const { user, refreshMe } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('profile');
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(null);
  const [applications, setApplications] = useState([]);
  const [savedJobs, setSavedJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [skillsText, setSkillsText] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    document.title = 'Job Seeker Portal — Gujranwala Software House Association';
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      apiFetch('/jobs/seeker/profile'),
      apiFetch('/jobs/seeker/applications'),
      apiFetch('/jobs/seeker/saved')
    ])
      .then(([prof, apps, saved]) => {
        if (cancelled) return;
        setProfile(prof.profile);
        setForm({
          name: prof.profile.name || '',
          phone: prof.profile.phone || '',
          city: prof.profile.city || '',
          currentRole: prof.profile.currentRole || '',
          yearsExperience: prof.profile.yearsExperience ?? '',
          linkedinUrl: prof.profile.linkedinUrl || ''
        });
        setSkillsText((prof.profile.skills || []).join(', '));
        setApplications(apps.applications || []);
        setSavedJobs(saved.jobs || []);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  async function saveProfile(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch('/jobs/seeker/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...form,
          yearsExperience: form.yearsExperience === '' ? null : Number(form.yearsExperience),
          skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean)
        })
      });
      setProfile(res.profile);
      toast.success(res.message);
      refreshMe();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function uploadCv(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') { toast.error('Only PDF CVs are allowed.'); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error('CV must be 5 MB or smaller.'); return; }
    const fd = new FormData();
    fd.append('cv', file);
    setUploading(true);
    try {
      const res = await apiFetch('/jobs/seeker/cv', { method: 'POST', body: fd });
      setProfile((prev) => ({ ...prev, cvOriginalName: res.cvOriginalName }));
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function deleteProfile() {
    if (!window.confirm('Delete your job seeker profile and CV? Your account stays, but companies will no longer see your details.')) return;
    try {
      const res = await apiFetch('/jobs/seeker/profile', { method: 'DELETE' });
      toast.success(res.message);
      setProfile((prev) => ({ ...prev, phone: '', city: '', currentRole: '', yearsExperience: null, skills: [], cvOriginalName: '', linkedinUrl: '' }));
      setForm({ name: profile?.name || '', phone: '', city: '', currentRole: '', yearsExperience: '', linkedinUrl: '' });
      setSkillsText('');
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function unsave(jobId) {
    try {
      await apiFetch(`/jobs/${jobId}/save`, { method: 'DELETE' });
      setSavedJobs((prev) => prev.filter((job) => job._id !== jobId));
      toast.success('Removed from saved jobs');
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (loading || !form) {
    return (
      <div className={`${PAGE_CONTAINER} py-10`}>
        <div className="space-y-4"><div className="skeleton h-24 rounded-2xl" /><div className="skeleton h-64 rounded-2xl" /></div>
      </div>
    );
  }

  return (
    <div className={`${PAGE_CONTAINER} py-8 animate-fadein`}>
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-purple-950">Job Seeker Portal</h1>
          <p className="text-sm text-lavender-700 mt-1">Keep your profile and CV ready, then apply in one tap.</p>
        </div>
        <Link to="/jobs" className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-700 hover:text-purple-600">
          Browse jobs <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition-colors ${
              tab === id ? 'bg-rust-700 text-sand-50 border-rust-700' : 'bg-white text-purple-900 border-cream-200 hover:border-lavender-400'
            }`}
          >
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          <form onSubmit={saveProfile} className="lg:col-span-2 bg-white border border-cream-200 rounded-2xl p-6 shadow-card space-y-4">
            <h2 className="font-semibold text-purple-950">Profile</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Full name</label>
                <input type="text" required maxLength={120} className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Phone</label>
                <input type="tel" className={inputCls} placeholder="03xx xxxxxxx" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">City</label>
                <input type="text" className={inputCls} placeholder="Gujranwala" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Current role</label>
                <input type="text" className={inputCls} placeholder="e.g. Frontend Developer" value={form.currentRole} onChange={(e) => setForm({ ...form, currentRole: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Years of experience</label>
                <input type="number" min={0} max={60} className={inputCls} placeholder="e.g. 3" value={form.yearsExperience} onChange={(e) => setForm({ ...form, yearsExperience: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">LinkedIn (optional)</label>
                <input type="url" className={inputCls} placeholder="https://linkedin.com/in/…" value={form.linkedinUrl} onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })} />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Skills (comma separated, max 12)</label>
                <input type="text" className={inputCls} placeholder="React, Node.js, MongoDB" value={skillsText} onChange={(e) => setSkillsText(e.target.value)} />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 px-4 py-2 bg-rust-700 hover:bg-rust-600 text-sand-50 text-sm font-semibold rounded-xl transition-colors disabled:opacity-40">
                <Save className="w-4 h-4" /> {saving ? 'Saving…' : 'Save profile'}
              </button>
              <button type="button" onClick={deleteProfile} className="inline-flex items-center gap-1.5 px-4 py-2 border border-rose-200 text-rose-700 hover:bg-rose-50 text-sm font-semibold rounded-xl transition-colors">
                <Trash2 className="w-4 h-4" /> Delete profile & CV
              </button>
            </div>
          </form>

          <div className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
            <h2 className="font-semibold text-purple-950 mb-1">CV</h2>
            <p className="text-xs text-lavender-700 mb-4">PDF only, up to 5 MB. Only companies you apply to and GSHA admins can see it.</p>
            {profile?.cvOriginalName ? (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-sage-50 border border-sage-200 text-sage-800 text-xs font-semibold mb-4">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="truncate">{profile.cvOriginalName}</span>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-cream-50 border border-cream-200 text-xs text-lavender-700 mb-4">No CV uploaded yet.</div>
            )}
            <input ref={fileRef} type="file" accept="application/pdf,.pdf" onChange={uploadCv} className="hidden" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-cream-200 text-sm font-semibold text-purple-900 rounded-xl hover:bg-cream-50 transition-colors disabled:opacity-40"
            >
              <Upload className="w-4 h-4" /> {uploading ? 'Uploading…' : profile?.cvOriginalName ? 'Replace CV' : 'Upload CV'}
            </button>
          </div>
        </div>
      )}

      {tab === 'applications' && (
        <div className="bg-white border border-cream-200 rounded-2xl shadow-card overflow-hidden">
          <div className="px-6 py-4 border-b border-cream-100">
            <h2 className="font-semibold text-purple-950">My applications ({applications.length})</h2>
          </div>
          {applications.length === 0 ? (
            <div className="p-10 text-center text-sm text-lavender-700">
              You haven&apos;t applied to any job yet. <Link to="/jobs" className="text-purple-700 font-semibold hover:underline">Browse open jobs →</Link>
            </div>
          ) : (
            <div className="divide-y divide-cream-100">
              {applications.map((application) => {
                const job = application.jobId || {};
                const company = job.companyId || {};
                return (
                  <div key={application._id} className="px-6 py-4 flex flex-wrap items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-sm text-purple-950 truncate">{job.title || 'Job removed'}</div>
                      <div className="text-xs text-lavender-700 mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                        <span>{company.name || 'Company'}</span>
                        {job.location && <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{job.location}</span>}
                        <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" />Applied {new Date(application.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold ${APPLICATION_STATUS_CLS[application.status] || APPLICATION_STATUS_CLS.applied}`}>
                      {applicationStatusLabel(application.status)}
                    </span>
                    {job._id && (
                      <Link to={`/jobs/${job._id}`} className="text-xs font-semibold text-purple-700 hover:text-purple-600">View job →</Link>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'saved' && (
        <div className="bg-white border border-cream-200 rounded-2xl shadow-card overflow-hidden">
          <div className="px-6 py-4 border-b border-cream-100">
            <h2 className="font-semibold text-purple-950">Saved jobs ({savedJobs.length})</h2>
          </div>
          {savedJobs.length === 0 ? (
            <div className="p-10 text-center text-sm text-lavender-700">
              No saved jobs yet. <Link to="/jobs" className="text-purple-700 font-semibold hover:underline">Find jobs →</Link>
            </div>
          ) : (
            <div className="divide-y divide-cream-100">
              {savedJobs.map((job) => {
                const company = job.companyId || {};
                return (
                  <div key={job._id} className="px-6 py-4 flex flex-wrap items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <Link to={`/jobs/${job._id}`} className="font-semibold text-sm text-purple-950 hover:text-purple-700 truncate block">{job.title}</Link>
                      <div className="text-xs text-lavender-700 mt-0.5 flex flex-wrap items-center gap-x-3">
                        <span>{company.name || 'Company'}</span>
                        <span>{jobTypeLabel(job.jobType)} · {workModeLabel(job.workMode)}</span>
                        {job.location && <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{job.location}</span>}
                      </div>
                    </div>
                    <button type="button" onClick={() => unsave(job._id)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 hover:text-rose-800">
                      <Bookmark className="w-3.5 h-3.5" fill="currentColor" /> Remove
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
