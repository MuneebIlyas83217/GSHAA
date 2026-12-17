import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, KeyRound, Building2, UserCheck, Eye, EyeOff, MailCheck, RefreshCw, Info } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../utils/api';
import { useAuth } from '../context/useAuth';
import OtpTimer, { useOtpCountdown, OTP_EXPIRY_SECONDS } from '../components/OtpTimer';
import { PAGE_CONTAINER } from '../utils/layout';

const COMPANY_DEMO_ACCOUNTS = [
  { label: 'Company User', email: 'nadeem@techmentor.pk' },
  { label: 'Super Admin', email: 'admin@gsha.pk' },
  { label: 'Committee Mod', email: 'zain@growmify.com' },
  { label: 'Membership Officer', email: 'membership@gsha.pk' },
  { label: 'Content Editor', email: 'editor@gsha.pk' },
  { label: 'Auditor', email: 'auditor@gsha.pk' },
];

const BUYER_DEMO_ACCOUNTS = [
  { label: 'Demo Buyer', email: 'buyer@example.com' },
];

function GoogleSignInButton({ onSuccess }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId) return;
    if (document.getElementById('google-gsi-script')) return;
    const script = document.createElement('script');
    script.id = 'google-gsi-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);
  }, [clientId]);

  async function handleGoogleClick() {
    if (!clientId) {
      toast('Google Sign-In is not configured yet. Please continue with email code.');
      return;
    }
    if (!window.google?.accounts?.id) {
      toast.error('Google Sign-In is still loading. Please try again.');
      return;
    }
    setLoading(true);
    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: async (response) => {
        try {
          const res = await apiFetch('/auth/google', {
            method: 'POST',
            body: JSON.stringify({ credential: response.credential })
          });
          login(res.token, res.user);
          toast.success(`Welcome, ${res.user.name}`);
          if (onSuccess) {
            onSuccess(res.user);
          } else {
            navigate('/directory');
          }
        } catch (err) {
          toast.error(err.message || 'Google sign-in failed');
        } finally {
          setLoading(false);
        }
      }
    });
    window.google.accounts.id.prompt((notification) => {
      if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
        setLoading(false);
      }
    });
  }

  return (
    <button
      type="button"
      onClick={handleGoogleClick}
      disabled={loading}
      className="w-full flex items-center justify-center gap-2.5 bg-white hover:bg-cream-50 text-ink-900 border border-cream-200 font-semibold py-2.5 px-4 rounded-xl transition-colors text-sm shadow-sm disabled:opacity-60"
    >
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
        <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
      </svg>
      <span>{loading ? 'Connecting to Google…' : 'Continue with Google'}</span>
    </button>
  );
}

function FormInput({ label, type = 'text', value, onChange, placeholder, required, minLength, autoComplete, children }) {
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
          autoComplete={autoComplete}
          className="w-full border border-cream-200 rounded-xl px-4 py-2.5 text-sm bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500 focus:border-transparent placeholder-lavender-400 pr-10"
        />
        {isPass && (
          <button
            type="button"
            onClick={() => setShow(!show)}
            aria-label={show ? 'Hide password' : 'Show password'}
            title={show ? 'Hide password' : 'Show password'}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-lavender-500 hover:text-purple-800"
          >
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
    <div className={`${PAGE_CONTAINER} py-12 animate-fadein`}>
      <div className={`${maxWidth} mx-auto bg-white border border-cream-200 rounded-2xl p-6 sm:p-9 shadow-card text-left`}>
        <h1 className="text-2xl font-semibold text-purple-950 mb-1">{title}</h1>
        {subtitle && <p className="text-sm text-lavender-700 mb-6 leading-relaxed">{subtitle}</p>}
        {children}
      </div>
    </div>
  );
}

function OtpVerificationStep({ email, initialDevOtp, initialExpiresAt, accountLabel, redirectTo }) {
  const { loginSuccess } = useAuth();
  const navigate = useNavigate();
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const inputRefs = useRef([]);
  const [devOtp, setDevOtp] = useState(initialDevOtp || '');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [expiresAt, setExpiresAt] = useState(
    initialExpiresAt || new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000).toISOString()
  );
  const { expired, clock } = useOtpCountdown(expiresAt);

  const otp = digits.join('');

  async function verifyCode(code) {
    if (loading || code.length !== 6) return;
    if (expired) {
      setError('This OTP has expired. Please request a new code.');
      return;
    }
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await apiFetch('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email, otp: code })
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

  async function handleVerify(e) {
    e.preventDefault();
    await verifyCode(otp);
  }

  function handleDigitChange(idx, value) {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[idx] = '';
      setDigits(next);
      return;
    }
    if (clean.length > 1) {
      const pasted = clean.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      pasted.forEach((d, i) => { next[i] = d; });
      setDigits(next);
      const joined = next.join('');
      if (joined.length === 6) {
        verifyCode(joined);
      } else {
        inputRefs.current[Math.min(pasted.length, 5)]?.focus();
      }
      return;
    }
    const next = [...digits];
    next[idx] = clean;
    setDigits(next);
    if (idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
    const joined = next.join('');
    if (joined.length === 6) {
      verifyCode(joined);
    }
  }

  function handleKeyDown(idx, e) {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  }

  async function handleResend() {
    if (resending || !expired) return;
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
      setExpiresAt(res.otpExpiresAt || new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000).toISOString());
      setDigits(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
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
        <div className="p-3 bg-cream-50 border border-cream-200 text-ink-900 text-xs rounded-xl mb-4">
          SMTP not configured in dev — use OTP: <code className="font-mono font-bold bg-white px-1.5 py-0.5 rounded">{devOtp}</code>
        </div>
      )}
  
      <form onSubmit={handleVerify} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-purple-900 uppercase tracking-wider mb-2">6-Digit OTP Code</label>
          <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
            {digits.map((d, idx) => (
              <input
                key={idx}
                ref={(el) => { inputRefs.current[idx] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={d}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                aria-label={`OTP digit ${idx + 1}`}
                className="w-full h-12 sm:h-14 border border-cream-200 rounded-xl text-center font-mono text-xl font-bold bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500"
              />
            ))}
          </div>
          <OtpTimer expiresAt={expiresAt} />
        </div>

        <button
          type="submit"
          disabled={loading || expired || otp.length !== 6}
          className="w-full bg-purple-700 hover:bg-purple-600 text-white font-bold py-3 rounded-xl transition-colors text-sm disabled:opacity-50"
        >
          {loading ? 'Verifying…' : expired ? 'OTP Expired' : 'Verify OTP & Continue'}
        </button>
      </form>

      <div className="mt-5 pt-4 border-t border-cream-200 flex items-center justify-between text-xs">
        <span className="text-lavender-700">Didn't receive the code?</span>
        <button
          type="button"
          onClick={handleResend}
          disabled={resending || !expired}
          className="inline-flex items-center gap-1 font-semibold text-purple-700 hover:text-purple-600 disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
          {resending ? 'Sending…' : expired ? 'Resend OTP' : `Resend in ${clock}`}
        </button>
      </div>
    </FormCard>
  );
}

function ForgotPasswordFlow({ initialEmail = '', onBack, onSuccess }) {
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState(initialEmail);
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const otpRefs = useRef([]);
  const otp = digits.join('');
  const [devOtp, setDevOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [expiresAt, setExpiresAt] = useState(null);
  const { expired, clock } = useOtpCountdown(expiresAt);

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
      setExpiresAt(res.otpExpiresAt || new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000).toISOString());
      setDigits(['', '', '', '', '', '']);
      setStep('otp');
      toast.success('6-digit password reset code sent to your email');
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function verifyCode(code) {
    if (loading || code.length !== 6) return;
    if (expired) {
      setError('This code has expired. Please request a new one.');
      return;
    }
    setError('');
    setInfo('');
    setLoading(true);
    try {
      try {
        const res = await apiFetch('/auth/forgot-password/verify-otp', {
          method: 'POST',
          body: JSON.stringify({ email, otp: code })
        });
        setResetToken(res.resetToken);
        toast.success('Email confirmed. Choose a new password.');
      } catch (err) {
        // Older backend deployments only send a reset code directly. If the
        // confirmation endpoint is unavailable, use the code as the reset token.
        if (!/404|not found/i.test(err.message)) throw err;
        setResetToken(code.trim());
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

  function handleVerify(e) {
    e.preventDefault();
    verifyCode(otp);
  }

  function handleDigitChange(idx, value) {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[idx] = '';
      setDigits(next);
      return;
    }
    if (clean.length > 1) {
      const pasted = clean.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      pasted.forEach((d, i) => { next[i] = d; });
      setDigits(next);
      const joined = next.join('');
      if (joined.length === 6) verifyCode(joined);
      else otpRefs.current[Math.min(pasted.length, 5)]?.focus();
      return;
    }
    const next = [...digits];
    next[idx] = clean;
    setDigits(next);
    if (idx < 5) otpRefs.current[idx + 1]?.focus();
    const joined = next.join('');
    if (joined.length === 6) verifyCode(joined);
  }

  function handleKeyDown(idx, e) {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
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
          <form onSubmit={handleVerify} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-purple-900 uppercase tracking-wider mb-2">Password Reset Code</label>
              <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                {digits.map((d, idx) => (
                  <input
                    key={idx}
                    ref={(el) => { otpRefs.current[idx] = el; }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                    maxLength={6}
                    value={d}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(idx, e)}
                    aria-label={`Reset code digit ${idx + 1}`}
                    className="w-full h-12 sm:h-14 border border-cream-200 rounded-xl text-center font-mono text-xl font-bold bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500"
                  />
                ))}
              </div>
              <OtpTimer expiresAt={expiresAt} />
            </div>
            <button
              type="submit"
              disabled={loading || expired || otp.length !== 6}
              className="w-full bg-purple-700 hover:bg-purple-600 text-white font-bold py-3 rounded-xl transition-colors text-sm disabled:opacity-50"
            >
              {loading ? 'Confirming…' : expired ? 'Code Expired' : 'Confirm Email & Continue'}
            </button>
          </form>
          <div className="mt-5 pt-4 border-t border-cream-200 flex items-center justify-between text-xs">
            <span className="text-lavender-700">Didn't receive the code?</span>
            <button
              type="button"
              onClick={requestOtp}
              disabled={loading || !expired}
              className="inline-flex items-center gap-1 font-semibold text-purple-700 hover:text-purple-600 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              {!expired ? `Resend in ${clock}` : 'Resend code'}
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

      <div className="mt-5 pt-4 border-t border-cream-200 text-left sm:text-center">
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

  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [mfaRequired, setMfaRequired] = useState(false);
  const [authMethod, setAuthMethod] = useState('otp');
  const [otpPending, setOtpPending] = useState(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [error, setError] = useState('');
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
        setOtpPending({ email: res.email, devOtp: res.devOtp, expiresAt: res.otpExpiresAt });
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
        toast('Enter your 6-digit MFA authenticator code');
        return;
      }
      loginSuccess(res.token, res.user);
      toast.success(`Signed in as ${res.user.name}`);
      const r = res.user.role;
      if (['super_admin', 'moderator', 'governance_committee', 'membership_officer', 'content_editor', 'auditor'].includes(r)) navigate('/admin');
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
        initialExpiresAt={otpPending.expiresAt}
        accountLabel={isBuyer ? 'Buyer' : 'Company / Staff'}
        redirectTo={isBuyer ? '/directory' : '/dashboard'}
      />
    );
  }

  return (
    <FormCard
      eyebrow={<><ShieldCheck className="w-3.5 h-3.5" /> Account Sign In</>}
      title="Sign in"
      subtitle={
        isBuyer
          ? 'Sign in to manage your shortlisted companies and project inquiries.'
          : 'Access your software house dashboard or GSHA governance console.'
      }
    >
      {/* Account Type Toggle */}
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-cream-100 border border-cream-200 rounded-xl mb-6">
        <button
          type="button"
          onClick={() => switchMode('buyer')}
          className={`py-2 px-1.5 sm:px-3 rounded-lg text-[10px] sm:text-xs font-bold whitespace-nowrap transition-colors duration-150 ${isBuyer ? 'bg-ink-900 text-sand-50 shadow-sm' : 'text-ink-900 hover:bg-cream-50'
            }`}
        >
          I&apos;m looking for one
        </button>
        <button
          type="button"
          onClick={() => switchMode('company')}
          className={`py-2 px-1.5 sm:px-3 rounded-lg text-[10px] sm:text-xs font-bold whitespace-nowrap transition-colors duration-150 ${!isBuyer ? 'bg-ink-900 text-sand-50 shadow-sm' : 'text-ink-900 hover:bg-cream-50'
            }`}
        >
          I&apos;m a software house
        </button>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl mb-5 font-medium">{error}</div>
      )}

      {/* {isBuyer && (
        <div className="mb-5">
          <GoogleSignInButton />
          <div className="relative flex items-center my-4">
            <div className="flex-grow border-t border-cream-200" />
            <span className="shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-lavender-600">or continue with email code</span>
            <div className="flex-grow border-t border-cream-200" />
          </div>
        </div>
      )} */}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-lavender-700">
            <span>Sign-in method</span>
            <button
              type="button"
              onClick={() => { setAuthMethod(authMethod === 'otp' ? 'password' : 'otp'); setError(''); }}
              className="text-ink-900 hover:text-rust-700 underline underline-offset-2 font-semibold"
            >
              {authMethod === 'otp' ? 'Use password instead' : 'Use Email OTP'}
            </button>
          </div>
          {authMethod === 'password' && (
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-cream-50 border border-cream-200 text-[11px] text-lavender-800">
              <Info className="w-3.5 h-3.5 text-rust-700 shrink-0 mt-0.5" />
             <span>Sign in using the password enabled in your profile settings. Haven't set one up yet? Use the one-time email code (OTP) instead.</span>
            </div>
          )}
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
          <FormInput label="Password" type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Your password" />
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
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <div className="mt-3 text-left sm:text-center">
        <button
          type="button"
          onClick={() => { setError(''); setForgotOpen(true); }}
          className="text-xs font-semibold text-purple-700 hover:text-purple-600 underline underline-offset-2"
        >
          Forgot password?
        </button>
      </div>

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
    </FormCard>
  );
}

export function RegisterPage({ defaultType = 'buyer' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialType = searchParams.get('type') === 'company' ? 'company' : searchParams.get('type') === 'buyer' ? 'buyer' : defaultType;
  const [accountType, setAccountType] = useState(initialType);
  const [buyerForm, setBuyerForm] = useState({ name: '', email: '', consentGiven: false });
  const [companyForm, setCompanyForm] = useState({ companyName: '', email: '', consentGiven: false });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [otpPending, setOtpPending] = useState(null);

  const isBuyer = accountType === 'buyer';

  function switchAccountType(nextType) {
    setAccountType(nextType);
    setError('');
    setSearchParams({ type: nextType }, { replace: true });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isBuyer) {
        const res = await apiFetch('/auth/register-buyer', { method: 'POST', body: JSON.stringify(buyerForm) });
        toast.success('6-digit verification OTP sent to your email');
        setOtpPending({ email: res.user.email, devOtp: res.devOtp, expiresAt: res.otpExpiresAt, accountLabel: 'Buyer', redirectTo: '/directory' });
      } else {
        const res = await apiFetch('/auth/register-company', { method: 'POST', body: JSON.stringify(companyForm) });
        toast.success('6-digit verification OTP sent to your business email');
        setOtpPending({ email: res.user.email, devOtp: res.devOtp, expiresAt: res.otpExpiresAt, accountLabel: 'Company', redirectTo: '/dashboard' });
      }
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (otpPending) {
    return (
      <OtpVerificationStep
        email={otpPending.email}
        initialDevOtp={otpPending.devOtp}
        initialExpiresAt={otpPending.expiresAt}
        accountLabel={otpPending.accountLabel}
        redirectTo={otpPending.redirectTo}
      />
    );
  }

  const FB = (key) => ({ value: buyerForm[key], onChange: (e) => setBuyerForm({ ...buyerForm, [key]: e.target.value }) });
  const FC = (key) => ({ value: companyForm[key], onChange: (e) => setCompanyForm({ ...companyForm, [key]: e.target.value }) });

  return (
    <FormCard
      eyebrow={isBuyer ? <><UserCheck className="w-3.5 h-3.5" /> Buyer Account</> : <><Building2 className="w-3.5 h-3.5" /> Software House</>}
      title="Create account"
      subtitle={
        isBuyer
          ? 'Save shortlisted companies and track your project inquiries.'
          : 'List your software house in the official Gujranwala directory.'
      }
    >
      {/* Account Type Toggle */}
      <div className="grid grid-cols-3 gap-1.5 p-1 bg-cream-100 border border-cream-200 rounded-xl mb-6">
        <button
          type="button"
          onClick={() => switchAccountType('buyer')}
          className={`py-2 px-1.5 sm:px-3 rounded-lg text-[10px] sm:text-xs font-bold whitespace-nowrap transition-colors duration-150 ${isBuyer ? 'bg-cream-50 text-ink-900 shadow-sm' : 'text-ink-900 hover:bg-cream-50'
            }`}
        >
          I'm looking for one
        </button>
        <button
          type="button"
          onClick={() => switchAccountType('company')}
          className={`py-2 px-1.5 sm:px-3 rounded-lg text-[10px] sm:text-xs font-bold whitespace-nowrap transition-colors duration-150 ${!isBuyer ? 'bg-cream-50 text-ink-900 shadow-sm' : 'text-ink-900 hover:bg-cream-50'
            }`}
        >
          I'm a software house
        </button>
        <button
          type="button"
          onClick={() => navigate('/register-job-seeker')}
          className="py-2 px-1.5 sm:px-3 rounded-lg text-[10px] sm:text-xs font-bold whitespace-nowrap transition-colors duration-150 text-ink-900 hover:bg-cream-50"
        >
          I'm looking for a job
        </button>
      </div>

      {error && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl mb-5">{error}</div>}

      {isBuyer ? (
        <>
          {/* <div className="mb-5">
            <GoogleSignInButton />
            <div className="relative flex items-center my-4">
              <div className="flex-grow border-t border-cream-200" />
              <span className="shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-lavender-600">or continue with email code</span>
              <div className="flex-grow border-t border-cream-200" />
            </div>
          </div> */}

          <form onSubmit={handleSubmit} className="space-y-4">
            <FormInput label="Full Name" required {...FB('name')} placeholder="Your full name" />
            <FormInput label="Buyer Email" type="email" required {...FB('email')} placeholder="you@example.com" />
            <p className="text-[11px] text-lavender-700">We&apos;ll email you a 6-digit code to verify your address. You can enable password login later from your profile.</p>
          
            <button type="submit" disabled={loading} className="w-full bg-purple-700 hover:bg-purple-600 text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-60">
              {loading ? 'Creating account…' : 'Create account'}
            </button>
              <label className="flex items-start gap-2 text-xs text-lavender-700 cursor-pointer">
            
              <span>
                I agree to the{' '}
                <Link to="/page/terms" className="text-purple-700 ">Terms</Link> &{' '}
                <Link to="/page/privacy" className="text-purple-700 ">Privacy Policy</Link>.
              </span>
            </label>
          </form>
        </>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <FormInput label="Company Name" required {...FC('companyName')} placeholder="e.g. Your Company Name" />
          <FormInput label="Business Email" type="email" required {...FC('email')} placeholder="you@company.pk" />
          <p className="text-[11px] text-lavender-700">We&apos;ll email you a 6-digit code to verify your business address. You can enable password login later from your dashboard.</p>


          <p className="text-[11px] text-lavender-700 text-left">
            Every member gets an equal listing. No fees for placement, no rankings.
          </p>
          <button type="submit" disabled={loading} className="w-full bg-purple-700 hover:bg-purple-600 text-white font-bold py-3 rounded-xl transition-colors mt-1 disabled:opacity-60">
            {loading ? 'Creating account…' : 'Create account'}
          </button>
          <label className="flex items-start gap-2.5 text-xs text-lavender-700 cursor-pointer pt-1">

            <span>
              I consent to GSHA storing and displaying our listing per the{' '}
              <Link to="/page/terms" className="text-purple-700 ">Terms</Link> &{' '}
              <Link to="/page/privacy" className="text-purple-700 ">Privacy Policy</Link>.
            </span>
          </label>
        </form>
      )}

      <div className="mt-5 pt-5 border-t border-cream-200 text-left sm:text-center text-xs font-semibold">
        <Link to={isBuyer ? '/login?type=buyer' : '/login?type=company'} className="text-purple-700 hover:text-purple-600">
          Already have an account? Sign In
        </Link>
      </div>
    </FormCard>
  );
}

export function RegisterCompanyPage() {
  return <RegisterPage defaultType="company" />;
}

export function RegisterBuyerPage() {
  return <RegisterPage defaultType="buyer" />;
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('Verifying email…');

  React.useEffect(() => {
    const token = searchParams.get('token');
    if (!token) { setStatus('Missing verification token.'); return; }
    apiFetch('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) })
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
