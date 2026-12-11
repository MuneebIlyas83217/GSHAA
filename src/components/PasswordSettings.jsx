import React, { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/useAuth';
import { apiFetch } from '../utils/api';

const InputCls = 'w-full border border-cream-200 rounded-xl px-3.5 py-2.5 text-sm bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500 focus:border-transparent placeholder-lavender-400';

/**
 * Password control for signed-in users.
 * - Passwordless accounts see a toggle to enable password sign-in (new + confirm).
 * - Once a password exists, the same card shows the change-password form.
 */
export default function PasswordSettings({ className = '' }) {
  const { user, refreshMe } = useAuth();
  const hasPassword = user?.passwordSet !== false;
  const [enabled, setEnabled] = useState(false);
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [busy, setBusy] = useState(false);

  const showForm = hasPassword || enabled;

  async function submit(e) {
    e.preventDefault();
    if (form.newPassword.length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch('/auth/change-password', {
        method: 'PUT',
        body: JSON.stringify({
          currentPassword: hasPassword ? form.currentPassword : undefined,
          newPassword: form.newPassword
        })
      });
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setEnabled(false);
      await refreshMe();
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`bg-white border border-cream-200 rounded-2xl p-6 shadow-card ${className}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-semibold text-purple-950 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-lavender-600" />
            {hasPassword ? 'Change your password' : 'Enable password login'}
          </h2>
          <p className="text-xs text-lavender-700 mt-1">
            {hasPassword
              ? 'Update the password used to sign in to your account.'
              : 'Set a password to sign in without waiting for an email code.'}
          </p>
        </div>
        {!hasPassword && (
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label="Enable password login"
            onClick={() => setEnabled(!enabled)}
            className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${enabled ? 'bg-rust-700' : 'bg-cream-200'}`}
          >
            <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${enabled ? 'translate-x-5' : ''}`} />
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={submit} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {hasPassword && (
            <div>
              <label className="block text-xs font-medium text-lavender-700 mb-1.5">Current password</label>
              <input type="password" required autoComplete="current-password" className={InputCls}
                value={form.currentPassword} onChange={e => setForm({ ...form, currentPassword: e.target.value })} />
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-lavender-700 mb-1.5">New password</label>
            <input type="password" required minLength={8} autoComplete="new-password" className={InputCls}
              value={form.newPassword} onChange={e => setForm({ ...form, newPassword: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-medium text-lavender-700 mb-1.5">Confirm password</label>
            <input type="password" required minLength={8} autoComplete="new-password" className={InputCls}
              value={form.confirmPassword} onChange={e => setForm({ ...form, confirmPassword: e.target.value })} />
          </div>
          <div className="sm:col-span-3">
            <button type="submit" disabled={busy}
              className="btn-press inline-flex items-center justify-center gap-1.5 font-semibold text-sm px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-white disabled:opacity-40">
              {busy ? 'Saving…' : hasPassword ? 'Update password' : 'Set password'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
