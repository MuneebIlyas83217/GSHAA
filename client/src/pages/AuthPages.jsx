import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, KeyRound, Building2, UserCheck, Eye, EyeOff, MailCheck, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../utils/api';
import { useAuth } from '../context/useAuth';

const COMPANY_DEMO_ACCOUNTS = [
  { label: 'Company User',       email: 'nadeem@techmentor.pk' },
  { label: 'Super Admin',        email: 'admin@gsha.pk' },
  { label: 'Committee Mod',      email: 'zain@growmify.com' },
  { label: 'Membership Officer', email: 'membership@gsha.pk' },
  { label: 'Content Editor',     email: 'editor@gsha.pk' },
  { label: 'Auditor',            email: 'auditor@gsha.pk' },
];

const BUYER_DEMO_ACCOUNTS = [
  { label: 'Demo Buyer', email: 'buyer@example.com' },
];

function FormInput({ label, type = 'text', value, onChange, placeholder, required, minLength, children }) {
  const [show, setShow] = useState(false);
  const isPass = type === 'password';
  return (
    <div>
      <label className="block text-xs font-medium text-purple-900 mb-1.5">{label}</label>
      <div className="relative">
        <input
          type={isPass && show ? 'text' : type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          minLength={minLength}
          className="w-full border border-cream-200 rounded-xl px-4 py-2.5 text-sm bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500 focus:border-transparent placeholder-lavender-400 pr-10"
        />
        {isPass && (
          <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-lavender-500 hover:text-purple-800">
            {show ? <EyeOff className="w-4 h-4" strokeWidth={1.5} /> : <Eye className="w-4 h-4" strokeWidth={1.5} />}
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

function FormCard({ title, subtitle, children, maxWidth = 'max-w-md' }) {
  return (
    <div className={`${maxWidth} mx-auto px-4 py-12 animate-fadein`}>
      <div className="bg-white border border-cream-200 rounded-2xl p-7 sm:p-9 shadow-card">
        <h1 className="text-2xl font-semibold text-purple-950 mb-1">{title}</h1>
        {subtitle && <p className="text-sm text-lavender-700 mb-6 leading-relaxed">{subtitle}</p>}
        {children}
      </div>
    </div>
  );
}

function OtpVerificationStep({ email, initialDevOtp, accountLabel, redirectTo }) {
  const { loginSuccess } = useAuth();
  const navigate = useNavigate();
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState(initialDevOtp || '');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  async function handleVerify(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await apiFetch('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email, otp })
      });
      toast.success('Email verified! Welcome to Gujranwala Software House Association');
      loginSuccess(res.token, res.user);
      navigate(redirectTo);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setError('');
    setInfo('');
    setResending(true);
    try {
      const res = await apiFetch('/auth/resend-otp', {
        method: 'POST',
        body: JSON.stringify({ email })
      });
      setInfo(res.message);
      toast.success(res.message);
      if (res.devOtp) setDevOtp(res.devOtp);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setResending(false);
    }
  }

  return (
    <FormCard
      eyebrow={<><MailCheck className="w-3.5 h-3.5" /> Email OTP Verification</>}
      title="Check your email"
      subtitle={`We sent a 6-digit verification code via email to ${email} for your ${accountLabel} account.`}
    >
      {error && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl mb-4 font-medium">{error}</div>}
      {info && <div className="p-3 bg-sage-50 border border-sage-200 text-sage-800 text-xs rounded-xl mb-4 font-medium">{info}</div>}
      {devOtp && (
        <div className="p-3 bg-lavender-100 border border-lavender-300 text-purple-900 text-xs rounded-xl mb-4">
          SMTP not configured in dev — use OTP: <code className="font-mono font-bold bg-white px-1.5 py-0.5 rounded">{devOtp}</code>
        </div>
      )}

      <form onSubmit={handleVerify} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-purple-900 uppercase tracking-wider mb-1.5">6-Digit OTP Code</label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
            placeholder="000000"
            className="w-full border border-cream-200 rounded-xl px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.4em] bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500"
          />
        </div>

        <button
          type="submit"
          disabled={loading || otp.length !== 6}
          className="w-full bg-purple-700 hover:bg-purple-600 text-white font-bold py-3 rounded-xl transition-colors text-sm disabled:opacity-50"
        >
          {loading ? 'Verifying…' : 'Verify OTP & Continue'}
        </button>
      </form>

      <div className="mt-5 pt-4 border-t border-cream-200 flex items-center justify-between text-xs">
        <span className="text-lavender-700">Didn't receive the code?</span>
        <button
          type="button"
          onClick={handleResend}
          disabled={resending}
          className="inline-flex items-center gap-1 font-semibold text-purple-700 hover:text-purple-600 disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
          {resending ? 'Sending…' : 'Resend OTP'}
        </button>
      </div>
    </FormCard>
  );
}

function ForgotPasswordFlow({ initialEmail = '', onBack, onSuccess }) {
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  async function requestOtp(e) {
    if (e?.preventDefault) e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await apiFetch('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email })
      });
      setDevOtp(res.devOtp || '');
      setStep('otp');
      toast.success('6-digit password reset code sent to your email');
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      try {
        const res = await apiFetch('/auth/forgot-password/verify-otp', {
          method: 'POST',
          body: JSON.stringify({ email, otp })
        });
        setResetToken(res.resetToken);
        toast.success('Email confirmed. Choose a new password.');
      } catch (err) {
        // Older backend deployments only send a reset code directly. If the
        // confirmation endpoint is unavailable, use the code as the reset token.
        if (!/404|not found/i.test(err.message)) throw err;
        setResetToken(otp.trim());
        toast.success('Reset code accepted. Choose a new password.');
      }
      setStep('password');
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: resetToken, newPassword: password })
      });
      toast.success(res.message || 'Password updated successfully.');
      onSuccess(email);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  const title = step === 'email' ? 'Forgot password?' : step === 'otp' ? 'Check your email' : 'Set a new password';
  const subtitle =
    step === 'email'
      ? "Enter the email linked to your account and we'll send you a 6-digit password reset code."
      : step === 'otp'
        ? `We sent a password reset code to ${email}. Enter it below to confirm your email address.`
        : 'Your email is confirmed. Choose a new password for your account.';

  return (
    <FormCard title={title} subtitle={subtitle}>
      {error && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl mb-4 font-medium">{error}</div>}
      {info && <div className="p-3 bg-sage-50 border border-sage-200 text-sage-800 text-xs rounded-xl mb-4 font-medium">{info}</div>}

      {step === 'email' && (
        <form onSubmit={requestOtp} className="space-y-4">
          <FormInput
            label="Account Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-purple-700 hover:bg-purple-600 text-white font-bold py-3 rounded-xl transition-colors text-sm disabled:opacity-60"
          >
            {loading ? 'Sending code…' : 'Send Reset Code'}
          </button>
        </form>
      )}

      {step === 'otp' && (
        <>
          {devOtp && (
            <div className="p-3 bg-lavender-100 border border-lavender-300 text-purple-900 text-xs rounded-xl mb-4">
              SMTP not configured in dev — use OTP: <code className="font-mono font-bold bg-white px-1.5 py-0.5 rounded">{devOtp}</code>
            </div>
          )}
          <form onSubmit={verifyOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-purple-900 uppercase tracking-wider mb-1.5">Password Reset Code</label>
              <input
                type="text"
                autoComplete="one-time-code"
                maxLength={128}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.trim())}
                placeholder="Enter the code from your email"
                className="w-full border border-cream-200 rounded-xl px-4 py-3 text-center font-mono text-base font-bold tracking-wider bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500"
              />
              <p className="text-[11px] text-lavender-600 mt-1.5">Paste the code exactly as it appears in the email. It expires in 10 minutes.</p>
            </div>
            <button
              type="submit"
              disabled={loading || otp.length < 4}
              className="w-full bg-purple-700 hover:bg-purple-600 text-white font-bold py-3 rounded-xl transition-colors text-sm disabled:opacity-50"
            >
              {loading ? 'Confirming…' : 'Confirm Email & Continue'}
            </button>
          </form>
          <div className="mt-5 pt-4 border-t border-cream-200 flex items-center justify-between text-xs">
            <span className="text-lavender-700">Didn't receive the code?</span>
            <button
              type="button"
              onClick={requestOtp}
              disabled={loading}
              className="inline-flex items-center gap-1 font-semibold text-purple-700 hover:text-purple-600 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Resend code
            </button>
          </div>
        </>
      )}

      {step === 'password' && (
        <form onSubmit={savePassword} className="space-y-4">
          <FormInput
            label="New Password"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
          />
          <FormInput
            label="Confirm New Password"
            type="password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your new password"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-purple-700 hover:bg-purple-600 text-white font-bold py-3 rounded-xl transition-colors text-sm disabled:opacity-60"
          >
            {loading ? 'Updating password…' : 'Save New Password'}
          </button>
        </form>
      )}

      <div className="mt-5 pt-4 border-t border-cream-200 text-center">
        <button
          type="button"
          onClick={onBack}
          className="text-xs font-semibold text-purple-700 hover:text-purple-600"
        >
          ← Back to sign in
        </button>
      </div>
    </FormCard>
  );
}

export function LoginPage() {
  const { loginSuccess } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = searchParams.get('type') === 'buyer' ? 'buyer' : 'company';

  const [mode, setMode]         = useState(initialMode);
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [mfaRequired, setMfaRequired] = useState(false);
  const [authMethod, setAuthMethod] = useState('otp');
  const [otpPending, setOtpPending] = useState(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [error, setError]   = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const paramType = searchParams.get('type');
    if (paramType === 'buyer' || paramType === 'company') {
      setMode(paramType);
    }
  }, [searchParams]);

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
    setMfaRequired(false);
    setSearchParams({ type: nextMode });
  }

  async function handleSubmit(e) {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      if (authMethod === 'otp') {
        const res = await apiFetch('/auth/request-otp', {
          method: 'POST',
          body: JSON.stringify({ email })
        });
        toast.success('6-digit sign-in OTP sent to your email');
        setOtpPending({ email: res.email, devOtp: res.devOtp });
        return;
      }
      const res = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
          accountType: mode,
          totpCode: mfaRequired ? totpCode : undefined
        })
      });
      if (res.mfaRequired) {
        setMfaRequired(true);
        setLoading(false);
        toast.info('Enter your 6-digit MFA authenticator code');
        return;
      }
      loginSuccess(res.token, res.user);
      toast.success(`Signed in as ${res.user.name}`);
      const r = res.user.role;
      if (['super_admin','moderator','governance_committee','membership_officer','content_editor','auditor'].includes(r)) navigate('/admin');
      else if (res.user.companyId) navigate('/dashboard');
      else navigate('/directory');
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    }
    finally { setLoading(false); }
  }

  const isBuyer = mode === 'buyer';
  const demoList = isBuyer ? BUYER_DEMO_ACCOUNTS : COMPANY_DEMO_ACCOUNTS;

  if (forgotOpen) {
    return (
      <ForgotPasswordFlow
        initialEmail={email}
        onBack={() => setForgotOpen(false)}
        onSuccess={(confirmedEmail) => {
          setEmail(confirmedEmail);
          setPassword('');
          setAuthMethod('password');
          setForgotOpen(false);
        }}
      />
    );
  }

  if (otpPending) {
    return (
      <OtpVerificationStep
        email={otpPending.email}
        initialDevOtp={otpPending.devOtp}
        accountLabel={isBuyer ? 'Buyer' : 'Company / Staff'}
        redirectTo={isBuyer ? '/directory' : '/dashboard'}
      />
    );
  }

  return (
    <FormCard
      eyebrow={isBuyer ? <><UserCheck className="w-3.5 h-3.5" /> Buyer Sign In</> : <><ShieldCheck className="w-3.5 h-3.5" /> Company & Staff Sign In</>}
      title={isBuyer ? 'Buyer Sign In' : 'Company & Staff Sign In'}
      subtitle={
        isBuyer
          ? 'Sign in to your buyer account to manage shortlisted companies and inquiries.'
          : 'Access your software house dashboard or GSHA governance console.'
      }
    >
      {/* Account Type Toggle */}
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-cream-100 border border-cream-200 rounded-xl mb-6">
        <button
          type="button"
          onClick={() => switchMode('buyer')}
          className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors duration-150 ${
            isBuyer ? 'bg-ink-900 text-sand-50 shadow-sm' : 'text-ink-900 hover:bg-cream-50'
          }`}
        >
          Buyer Sign In
        </button>
        <button
          type="button"
          onClick={() => switchMode('company')}
          className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors duration-150 ${
            !isBuyer ? 'bg-ink-900 text-sand-50 shadow-sm' : 'text-ink-900 hover:bg-cream-50'
          }`}
        >
          Company / Staff
        </button>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl mb-5 font-medium">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center justify-between text-xs font-medium text-lavender-700">
          <span>Sign-in method</span>
          <button
            type="button"
            onClick={() => { setAuthMethod(authMethod === 'otp' ? 'password' : 'otp'); setError(''); }}
            className="text-ink-900 hover:text-rust-700 underline underline-offset-2 font-semibold"
          >
            {authMethod === 'otp' ? 'Use password instead' : 'Use passwordless Email OTP'}
          </button>
        </div>

        <FormInput
          label={isBuyer ? 'Buyer Email' : 'Business Email'}
          type="email"
          required
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder={isBuyer ? 'you@example.com' : 'you@company.pk'}
        />
        {authMethod === 'password' && (
          <>
            <FormInput label="Password" type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Your password" />
            <div className="flex justify-end -mt-2">
              <button
                type="button"
                onClick={() => { setError(''); setForgotOpen(true); }}
                className="text-xs font-semibold text-purple-700 hover:text-purple-600 underline underline-offset-2"
              >
                Forgot password?
              </button>
            </div>
          </>
        )}

        {authMethod === 'password' && mfaRequired && (
          <div className="bg-lavender-100 border border-lavender-300 rounded-xl p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-purple-900 mb-2">
              <KeyRound className="w-3.5 h-3.5" /> Two-Factor Authentication Required
            </div>
            <input
              type="text"
              required
              value={totpCode}
              onChange={e => setTotpCode(e.target.value)}
              placeholder="6-digit authenticator code"
              className="w-full border border-lavender-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-600"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-purple-700 hover:bg-purple-600 text-white font-bold py-3 rounded-xl transition-colors text-sm mt-2 disabled:opacity-60"
        >
          {loading ? 'Signing in…' : isBuyer ? 'Sign In as Buyer' : 'Sign In as Company / Staff'}
        </button>
      </form>

      <div className="mt-5 pt-5 border-t border-cream-200 flex justify-between items-center text-xs font-semibold">
        {isBuyer ? (
          <>
            <span className="text-lavender-700">New buyer?</span>
            <Link to="/register-buyer" className="text-purple-700 hover:text-purple-600">Create Buyer Account (Sign Up) →</Link>
          </>
        ) : (
          <>
            <span className="text-lavender-700">New software house?</span>
            <Link to="/register-company" className="text-purple-700 hover:text-purple-600">Register Company (Sign Up) →</Link>
          </>
        )}
      </div>

      {/* Demo accounts */}
      <div className="mt-6 pt-5 border-t border-cream-200">
        <div className="text-xs font-medium text-lavender-700 mb-2.5">
          {isBuyer ? 'Demo Buyer Account' : 'Demo Company & Staff Accounts'} · Password: Gsha@2026
        </div>
        <div className="flex flex-wrap gap-1.5">
          {demoList.map(acc => (
            <button
              key={acc.email}
              type="button"
              onClick={() => { setEmail(acc.email); setPassword('Gsha@2026'); toast.info(`Filled ${acc.label} credentials`); }}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-cream-50 border border-cream-200 hover:bg-lavender-100 hover:border-lavender-300 text-purple-900 font-medium transition-colors"
            >
              {acc.label}
            </button>
          ))}
        </div>
      </div>
    </FormCard>
  );
}

export function RegisterCompanyPage() {
  const [form, setForm] = useState({ companyName:'', email:'', city:'Gujranwala', consentGiven:false });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [otpPending, setOtpPending] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const res = await apiFetch('/auth/register-company', { method:'POST', body:JSON.stringify(form) });
      toast.success('6-digit verification OTP sent to your business email');
      setOtpPending({ email: res.user.email, devOtp: res.devOtp });
    } catch (err) { setError(err.message); toast.error(err.message); }
    finally { setLoading(false); }
  }

  if (otpPending) {
    return (
      <OtpVerificationStep
        email={otpPending.email}
        initialDevOtp={otpPending.devOtp}
        accountLabel="Company"
        redirectTo="/dashboard"
      />
    );
  }

  const F = (key) => ({ value: form[key], onChange: e => setForm({...form, [key]: e.target.value}) });

  return (
    <div className="max-w-lg mx-auto px-4 py-10 animate-fadein">
      <div className="bg-white border border-cream-200 rounded-2xl p-7 sm:p-9 shadow-card">
        <h1 className="text-2xl font-semibold text-purple-950 tracking-tight mb-1">Register Your Software House</h1>
        <p className="text-sm text-lavender-700 mb-6 leading-relaxed">
          We will send a 6-digit OTP to verify your business email. Listings are held in pending review until a GSHA moderator verifies Gujranwala eligibility.
        </p>

        {error && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl mb-5">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <FormInput label="Company Name" required {...F('companyName')} placeholder="e.g. Techmentor" />
          <FormInput label="Business Email" type="email" required {...F('email')} placeholder="you@company.pk" />
          <div>
            <label className="block text-xs font-medium text-lavender-700 mb-1.5">City</label>
            <div className="w-full border border-cream-200 rounded-xl px-3.5 py-2.5 text-sm bg-cream-50 text-ink-900 font-medium flex items-center justify-between">
              <span>Gujranwala</span>
              {/* <span className="text-[11px] text-lavender-600 font-normal"></span> */}
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-lavender-700 cursor-pointer pt-1">
            <input type="checkbox" checked={form.consentGiven} onChange={e => setForm({...form, consentGiven: e.target.checked})} className="mt-0.5 accent-purple-700" />
            <span>
              I consent to GSHA storing and displaying our listing per the{' '}
              <Link to="/page/terms" className="text-purple-700 underline">Terms</Link> &{' '}
              <Link to="/page/privacy" className="text-purple-700 underline">Privacy Policy</Link>.
            </span>
          </label>

          <button type="submit" disabled={loading} className="w-full bg-purple-700 hover:bg-purple-600 text-white font-bold py-3 rounded-xl transition-colors mt-1 disabled:opacity-60">
            {loading ? 'Sending OTP…' : 'Sign Up & Send Email OTP'}
          </button>
        </form>

        <div className="mt-5 pt-5 border-t border-cream-200 flex justify-between text-xs font-semibold">
          <Link to="/login?type=company" className="text-purple-700 hover:text-purple-600">Already registered? Company Sign In</Link>
          <Link to="/register-buyer" className="text-lavender-700 hover:text-purple-900">Buyer Sign Up →</Link>
        </div>
      </div>
    </div>
  );
}

export function RegisterBuyerPage() {
  const [form, setForm] = useState({ name:'', email:'', password:'', consentGiven:false });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [otpPending, setOtpPending] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const res = await apiFetch('/auth/register-buyer', { method:'POST', body:JSON.stringify(form) });
      toast.success('6-digit verification OTP sent to your email');
      setOtpPending({ email: res.user.email, devOtp: res.devOtp });
    } catch (err) { setError(err.message); toast.error(err.message); }
    finally { setLoading(false); }
  }

  if (otpPending) {
    return (
      <OtpVerificationStep
        email={otpPending.email}
        initialDevOtp={otpPending.devOtp}
        accountLabel="Buyer"
        redirectTo="/directory"
      />
    );
  }

  const F = (key) => ({ value: form[key], onChange: e => setForm({...form, [key]: e.target.value}) });

  return (
    <FormCard
      eyebrow={<><UserCheck className="w-3.5 h-3.5" /> Buyer Sign Up</>}
      title="Create Buyer Account"
      subtitle="Save shortlisted companies and track your project inquiries. We will verify your email with a 6-digit OTP."
    >
      {error && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl mb-5">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormInput label="Full Name" required {...F('name')} placeholder="Your full name" />
        <FormInput label="Buyer Email" type="email" required {...F('email')} placeholder="you@example.com" />
        <FormInput label="Password" type="password" required minLength={6} {...F('password')} placeholder="Min 6 characters" />
        <label className="flex items-start gap-2 text-xs text-lavender-700 cursor-pointer">
          <input type="checkbox" checked={form.consentGiven} onChange={e => setForm({...form, consentGiven: e.target.checked})} className="mt-0.5 accent-purple-700" />
          <span>I agree to the GSHA Terms and Privacy Policy.</span>
        </label>
        <button type="submit" disabled={loading} className="w-full bg-purple-700 hover:bg-purple-600 text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-60">
          {loading ? 'Sending OTP…' : 'Sign Up as Buyer & Send OTP'}
        </button>
      </form>

      <div className="mt-5 pt-5 border-t border-cream-200 flex justify-between text-xs font-semibold">
        <Link to="/login?type=buyer" className="text-purple-700 hover:text-purple-600">Already have a Buyer account? Sign In</Link>
        <Link to="/register-company" className="text-lavender-700 hover:text-purple-900">Company Sign Up →</Link>
      </div>
    </FormCard>
  );
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('Verifying email…');

  React.useEffect(() => {
    const token = searchParams.get('token');
    if (!token) { setStatus('Missing verification token.'); return; }
    apiFetch('/auth/verify-email', { method:'POST', body:JSON.stringify({ token }) })
      .then(res => setStatus(res.message))
      .catch(err => setStatus(err.message));
  }, [searchParams]);

  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center animate-fadein">
      <div className="bg-white border border-cream-200 rounded-2xl p-10 shadow-card">
        <div className="w-14 h-14 rounded-2xl bg-lavender-100 border border-lavender-200 flex items-center justify-center mx-auto mb-5">
          <ShieldCheck className="w-7 h-7 text-purple-700" />
        </div>
        <h1 className="text-xl font-semibold text-purple-950 mb-2">Email Verification</h1>
        <p className="text-sm text-lavender-700 mb-7">{status}</p>
        <Link to="/login" className="inline-flex px-5 py-2.5 bg-purple-700 hover:bg-purple-600 text-white rounded-xl text-sm font-bold transition-colors">
          Continue to Sign In
        </Link>
      </div>
    </div>
  );
}
