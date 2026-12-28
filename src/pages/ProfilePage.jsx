import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, X, Mail, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/useAuth';
import { apiFetch } from '../utils/api';
import { PAGE_CONTAINER } from '../utils/layout';
import PasswordSettings from '../components/PasswordSettings';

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
    <div className={`${PAGE_CONTAINER} pt-10 pb-14 animate-fadein`}>
      <div className="mb-6">
        <div className="text-xs font-semibold uppercase tracking-wider text-rust-700 mb-1">My account</div>
        <h1 className="text-2xl sm:text-3xl font-bold text-purple-950">My Profile</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left column: Profile summary card */}
        <aside className="lg:col-span-1 bg-white border border-cream-200 rounded-2xl p-6 shadow-card space-y-6">
          <div className="flex flex-col items-center text-center">
            <div className="relative">
              <div className="w-24 h-24 rounded-full bg-purple-900 text-cream-50 font-bold text-3xl flex items-center justify-center ring-4 ring-cream-100 overflow-hidden">
                {initials(user?.name)}
              </div>
              <button
                type="button"
                onClick={scrollToEdit}
                aria-label="Edit profile"
                className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-rust-700 hover:bg-rust-600 text-white flex items-center justify-center border-2 border-white shadow-sm transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
            <h2 className="mt-4 text-xl font-bold text-purple-950 break-words">{user?.name}</h2>
            <p className="text-sm text-lavender-700 mt-0.5">{user?.tagline || 'GSHA Directory member'}</p>
            {user?.email && (
              <div className="inline-flex items-center gap-1.5 text-xs text-lavender-600 mt-2">
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate max-w-[220px]">{user.email}</span>
              </div>
            )}
          </div>

          <div className="pt-5 border-t border-cream-200">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-lavender-700 mb-2">About Me</h3>
            <p className="text-sm text-purple-900/85 leading-relaxed whitespace-pre-line">
              {user?.bio || 'No bio yet. Use the edit form to introduce yourself.'}
            </p>
          </div>

          <div className="pt-5 border-t border-cream-200">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-lavender-700 mb-2.5">My Skills</h3>
            {skills.length === 0 ? (
              <p className="text-xs text-lavender-700">No skills added yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {skills.map(skill => (
                  <span key={skill} className="px-3 py-1 rounded-full bg-cream-50 border border-cream-200 text-xs font-medium text-purple-950">
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Right column: Edit profile + Password + Saved Companies */}
        <div className="lg:col-span-2 space-y-6">
          {/* Edit profile */}
          <div id="profile-edit" className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card scroll-mt-24">
            <h2 className="font-semibold text-purple-950 mb-1">Edit profile</h2>
            <p className="text-xs text-lavender-700 mb-5">Update how you appear in the directory.</p>
            <form onSubmit={saveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-lavender-700 mb-1.5">Full name</label>
                  <input type="text" required minLength={2} maxLength={80} className={InputCls}
                    value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-lavender-700 mb-1.5">Email</label>
                  <div className="flex items-center gap-2 text-sm text-purple-950 bg-cream-50 border border-cream-200 rounded-xl px-3.5 py-2.5">
                    <Mail className="w-4 h-4 text-lavender-600 shrink-0" />
                    <span className="truncate">{user?.email}</span>
                  </div>
                </div>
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
                {skills.length > 0 && (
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
                )}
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
              <button type="submit" disabled={saving}
                className="btn-press inline-flex items-center justify-center gap-1.5 font-semibold text-sm px-5 py-2.5 rounded-xl bg-rust-700 hover:bg-rust-600 text-white disabled:opacity-40 transition-colors">
                {saving ? 'Saving…' : 'Save profile'}
              </button>
            </form>
          </div>

          {/* Password: enable on first use, then change */}
          <PasswordSettings />

          {/* Saved companies */}
          {savedCompanies.length > 0 && (
            <div className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-purple-950">Saved Companies</h3>
                <Link to="/shortlist" className="text-xs font-semibold text-rust-700 hover:text-rust-800">See All</Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {savedCompanies.slice(0, 2).map(c => (
                  <Link key={c._id} to={`/company/${c.slug}`} className="bg-cream-50/50 border border-cream-200 rounded-xl p-4 hover:border-lavender-400 hover:shadow-card transition-all flex flex-col gap-2">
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
        </div>
      </div>
    </div>
  );
}
