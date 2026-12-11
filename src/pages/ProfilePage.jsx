import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, X, KeyRound, Mail, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/useAuth';
import { apiFetch } from '../utils/api';
import { PAGE_CONTAINER } from '../utils/layout';

const InputCls = 'w-full border border-cream-200 rounded-xl px-3.5 py-2.5 text-sm bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500 focus:border-transparent placeholder-lavender-400';

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'U';
}

export default function ProfilePage() {
  const { user, shortlist, refreshMe } = useAuth();
  const [form, setForm] = useState({ name: '', tagline: '', bio: '' });
  const [skills, setSkills] = useState([]);
  const [skillInput, setSkillInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdBusy, setPwdBusy] = useState(false);
  const [savedCompanies, setSavedCompanies] = useState([]);

  useEffect(() => {
    setForm({ name: user?.name || '', tagline: user?.tagline || '', bio: user?.bio || '' });
    setSkills(Array.isArray(user?.skills) ? user.skills : []);
  }, [user?.name, user?.tagline, user?.bio, user?.skills]);

  useEffect(() => {
    if (!shortlist?.length) { setSavedCompanies([]); return; }
    apiFetch('/companies?limit=50')
      .then(d => {
        const ids = new Set(shortlist.map(String));
        setSavedCompanies((d.companies || []).filter(c => ids.has(String(c._id))));
      })
      .catch(() => {});
  }, [shortlist]);

  async function saveProfile(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ ...form, skills })
      });
      await refreshMe();
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    if (pwd.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }
    if (pwd.newPassword !== pwd.confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }
    setPwdBusy(true);
    try {
      const res = await apiFetch('/auth/change-password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword: pwd.currentPassword, newPassword: pwd.newPassword })
      });
      setPwd({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPwdBusy(false);
    }
  }

  function addSkill() {
    const value = skillInput.trim();
    if (!value) return;
    if (skills.length >= 12) { toast.error('Add up to 12 skills.'); return; }
    if (!skills.includes(value)) setSkills([...skills, value]);
    setSkillInput('');
  }

  function scrollToEdit() {
    document.getElementById('profile-edit')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className={`${PAGE_CONTAINER} py-8 animate-fadein`}>
      <div className="max-w-4xl">
        <div className="text-xs font-medium text-purple-700 mb-1">My account</div>
        <h1 className="text-2xl font-semibold text-purple-950 mb-6">My Profile</h1>

        {/* Profile card */}
        <div className="bg-cream-50 border border-cream-200 rounded-3xl px-5 sm:px-8 pb-8 pt-0 shadow-card">
          <div className="flex flex-col items-center -mt-0 pt-8">
            <div className="relative">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-purple-900 text-cream-50 font-bold text-3xl flex items-center justify-center ring-4 ring-white overflow-hidden">
                {initials(user?.name)}
              </div>
              <button
                type="button"
                onClick={scrollToEdit}
                aria-label="Edit profile"
                className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-lavender-500 hover:bg-lavender-600 text-white flex items-center justify-center border-2 border-white shadow-sm"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
            <h2 className="mt-4 text-xl sm:text-2xl font-bold text-purple-950 text-center break-words">{user?.name}</h2>
            <p className="text-sm text-lavender-600 mt-0.5 text-center">{user?.tagline || 'GSHA Directory member'}</p>
          </div>

          <div className="mt-8">
            <h3 className="text-base sm:text-lg font-bold text-purple-950 mb-2">About Me</h3>
            <p className="text-sm text-lavender-700 leading-relaxed whitespace-pre-line">
              {user?.bio || 'No bio yet. Use the edit form below to introduce yourself.'}
            </p>
          </div>

          <div className="mt-6">
            <h3 className="text-base sm:text-lg font-bold text-purple-950 mb-2.5">My Skills</h3>
            {skills.length === 0 ? (
              <p className="text-sm text-lavender-700">No skills added yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {skills.map(skill => (
                  <span key={skill} className="px-3.5 py-1.5 rounded-full bg-white border border-cream-200 text-sm font-medium text-purple-950">
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Saved companies */}
        {savedCompanies.length > 0 && (
          <div className="mt-8">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold text-purple-950">Saved Companies</h3>
              <Link to="/shortlist" className="text-sm font-semibold text-lavender-600 hover:text-purple-800">See All</Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {savedCompanies.slice(0, 2).map(c => (
                <Link key={c._id} to={`/companies/${c.slug}`} className="bg-white border border-cream-200 rounded-2xl p-5 hover:border-lavender-400 hover:shadow-card transition-all flex flex-col gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-purple-900 text-cream-50 font-semibold text-sm flex items-center justify-center shrink-0 overflow-hidden">
                      {c.logoUrl ? <img src={c.logoUrl} alt={c.name} className="w-full h-full object-cover" /> : c.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-purple-950 truncate">{c.name}</div>
                      <div className="text-xs text-lavender-700 truncate">{c.locations?.[0]?.area || c.city || 'Gujranwala'}</div>
                    </div>
                  </div>
                  <p className="text-xs text-lavender-700 line-clamp-2">{c.tagline || c.description}</p>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-rust-700">View profile <ArrowRight className="w-3 h-3" /></span>
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-8">
          {/* Edit profile */}
          <div id="profile-edit" className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card scroll-mt-24">
            <h2 className="font-semibold text-purple-950 mb-1">Edit profile</h2>
            <p className="text-xs text-lavender-700 mb-4">Update how you appear in the directory.</p>
            <form onSubmit={saveProfile} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Full name</label>
                <input type="text" required minLength={2} maxLength={80} className={InputCls}
                  value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Tagline</label>
                <input type="text" maxLength={120} className={InputCls} placeholder="e.g. Startup founder looking for a dev partner"
                  value={form.tagline} onChange={e => setForm({ ...form, tagline: e.target.value })} />
                <div className="text-right text-[11px] text-lavender-500 mt-1 tabular-nums">{form.tagline.length}/120</div>
              </div>
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">About Me</label>
                <textarea rows={4} maxLength={600} className={InputCls} placeholder="A short introduction…"
                  value={form.bio} onChange={e => setForm({ ...form, bio: e.target.value })} />
                <div className="text-right text-[11px] text-lavender-500 mt-1 tabular-nums">{form.bio.length}/600</div>
              </div>
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Skills</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {skills.map(skill => (
                    <span key={skill} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cream-50 border border-cream-200 text-xs font-medium text-purple-950">
                      {skill}
                      <button type="button" onClick={() => setSkills(skills.filter(s => s !== skill))} aria-label={`Remove ${skill}`} className="text-lavender-600 hover:text-rose-600">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input type="text" maxLength={40} className={InputCls} placeholder="Add a skill and press Add"
                    value={skillInput}
                    onChange={e => setSkillInput(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }} />
                  <button type="button" onClick={addSkill}
                    className="btn-press shrink-0 inline-flex items-center gap-1 px-3.5 rounded-xl border border-cream-200 bg-cream-50 text-sm font-semibold text-purple-900 hover:bg-cream-100">
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Email</label>
                <div className="flex items-center gap-2 text-sm text-purple-950 bg-cream-50 border border-cream-200 rounded-xl px-3.5 py-2.5">
                  <Mail className="w-4 h-4 text-lavender-600 shrink-0" />
                  <span className="truncate">{user?.email}</span>
                </div>
              </div>
              <button type="submit" disabled={saving}
                className="btn-press inline-flex items-center justify-center gap-1.5 font-semibold text-sm px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-white disabled:opacity-40">
                {saving ? 'Saving…' : 'Save profile'}
              </button>
            </form>
          </div>

          {/* Change password */}
          <div className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
            <h2 className="font-semibold text-purple-950 mb-1 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-lavender-600" /> Change password
            </h2>
            <p className="text-xs text-lavender-700 mb-4">Use at least 8 characters for your new password.</p>
            <form onSubmit={changePassword} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Current password</label>
                <input type="password" required autoComplete="current-password" className={InputCls}
                  value={pwd.currentPassword} onChange={e => setPwd({ ...pwd, currentPassword: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">New password</label>
                <input type="password" required minLength={8} autoComplete="new-password" className={InputCls}
                  value={pwd.newPassword} onChange={e => setPwd({ ...pwd, newPassword: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-medium text-lavender-700 mb-1.5">Confirm new password</label>
                <input type="password" required minLength={8} autoComplete="new-password" className={InputCls}
                  value={pwd.confirmPassword} onChange={e => setPwd({ ...pwd, confirmPassword: e.target.value })} />
              </div>
              <button type="submit" disabled={pwdBusy}
                className="btn-press inline-flex items-center justify-center gap-1.5 font-semibold text-sm px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-white disabled:opacity-40">
                {pwdBusy ? 'Updating…' : 'Update password'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
