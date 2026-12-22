import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BriefcaseBusiness, MailCheck, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../utils/api';
import { useAuth } from '../context/useAuth';

const inputCls = 'w-full border border-cream-200 rounded-xl px-4 py-2.5 text-sm bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500 focus:border-transparent placeholder-lavender-400';

export default function RegisterJobSeekerPage() {
  const navigate = useNavigate();
  const { loginSuccess } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', consentGiven: false });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [otpStep, setOtpStep] = useState(null); // { email, devOtp, expiresAt }
  const [otp, setOtp] = useState('');
  const [verifying, setVerifying] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!form.consentGiven) { setError('Please accept the Terms and Privacy Policy to continue.'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/auth/register-job-seeker', { method: 'POST', body: JSON.stringify(form) });
      toast.success('6-digit verification code sent to your email');
      setOtpStep({ email: res.user.email, devOtp: res.devOtp, expiresAt: res.otpExpiresAt });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function verify(e) {
    e.preventDefault();
    setVerifying(true);
    setError('');
    try {
      const res = await apiFetch('/auth/verify-otp', { method: 'POST', body: JSON.stringify({ email: otpStep.email, otp }) });
      loginSuccess(res.token, res.user);
      toast.success('Email verified - welcome!');
      navigate('/job-seeker');
    } catch (err) {
      setError(err.message);
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12 animate-fadein">
      <div className="bg-white border border-cream-200 rounded-2xl p-6 sm:p-8 shadow-card">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-rust-700 mb-2">
          <BriefcaseBusiness className="w-3.5 h-3.5" /> Job seeker
        </div>
        <h1 className="text-2xl font-semibold text-purple-950 mb-1">{otpStep ? 'Verify your email' : 'Create your account'}</h1>
        <p className="text-sm text-lavender-700 mb-6">
          {otpStep
            ? `Enter the 6-digit code we sent to ${otpStep.email}.`
            : 'Find jobs from verified software houses. Free for candidates - we never charge you.'}
        </p>

        {error && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl mb-5 font-medium">{error}</div>}

        {!otpStep ? (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-lavender-700 mb-1.5">Full name</label>
              <input type="text" required maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your full name" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-lavender-700 mb-1.5">Email</label>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" className={inputCls} />
            </div>
            <p className="text-[11px] text-lavender-700">We&apos;ll email you a 6-digit code to verify your address. You can complete your profile and upload your CV afterwards.</p>
            <label className="flex items-start gap-2 text-xs text-lavender-700 cursor-pointer">
              <input type="checkbox" checked={form.consentGiven} onChange={(e) => setForm({ ...form, consentGiven: e.target.checked })} className="mt-0.5 accent-purple-700" />
              <span>
                I agree to the <Link to="/page/terms" className="text-purple-700 underline underline-offset-2">Terms</Link> and{' '}
                <Link to="/page/privacy" className="text-purple-700 underline underline-offset-2">Privacy Policy</Link>, including how my profile and CV are shared with companies I apply to.
              </span>
            </label>
            <button type="submit" disabled={loading} className="w-full bg-purple-700 hover:bg-purple-600 text-white font-bold py-3 rounded-xl transition-colors text-sm disabled:opacity-60">
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>
        ) : (
          <form onSubmit={verify} className="space-y-4">
            <div className="flex items-start gap-2 p-3 rounded-xl bg-cream-50 border border-cream-200 text-xs text-lavender-800">
              <MailCheck className="w-4 h-4 text-rust-700 shrink-0 mt-0.5" />
              <span>Check your inbox for the code. It expires in a few minutes.</span>
            </div>
            {otpStep.devOtp && (
              <div className="text-xs text-lavender-700 bg-cream-50 border border-cream-200 rounded-xl p-3">
                Dev mode (no SMTP configured) - your code is <strong className="font-mono">{otpStep.devOtp}</strong>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-lavender-700 mb-1.5">6-digit code</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className={`${inputCls} tracking-[0.5em] font-mono text-center`}
              />
            </div>
            <button type="submit" disabled={verifying || otp.length !== 6} className="w-full bg-purple-700 hover:bg-purple-600 text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-60">
              {verifying ? 'Verifying…' : 'Verify & continue'}
            </button>
          </form>
        )}

        <div className="mt-5 pt-5 border-t border-cream-200 text-xs font-semibold text-center">
          <Link to="/login?type=buyer" className="text-purple-700 hover:text-purple-600">Already have an account? Sign in</Link>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-lavender-700">
        <ShieldCheck className="w-3.5 h-3.5" /> Your CV is only visible to companies you apply to and GSHA admins.
      </div>
    </div>
  );
}
