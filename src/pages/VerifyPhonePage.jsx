import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Phone, RefreshCw, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import OtpInput from '../components/OtpInput';
import { apiFetch } from '../utils/api';
import { useAuth } from '../context/useAuth';

const OTP_EXPIRY_SECONDS = 600;

function useCountdown(expiresAt) {
  const [remaining, setRemaining] = useState(() =>
    expiresAt ? Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000)) : 0
  );

  useEffect(() => {
    if (!expiresAt) {
      setRemaining(0);
      return undefined;
    }
    const tick = () => {
      setRemaining(Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000)));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  return { remaining, expired: Boolean(expiresAt) && remaining <= 0, clock: `${mins}:${String(secs).padStart(2, '0')}` };
}

export default function VerifyPhonePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const [phone, setPhone] = useState(searchParams.get('phone') || '');
  const [step, setStep] = useState('send'); // 'send' | 'otp' | 'done'
  const [otp, setOtp] = useState('');
  const [expiresAt, setExpiresAt] = useState(null);
  const [channel, setChannel] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const { expired, clock } = useCountdown(expiresAt);

  useEffect(() => {
    document.title = 'Verify Phone Number — Gujranwala Software House Association';
    if (!phone && user?.companyId) {
      apiFetch('/companies/me/profile')
        .then((res) => {
          if (res?.company?.phone) setPhone(res.company.phone);
        })
        .catch(() => {});
    }
  }, [phone, user?.companyId]);

  async function sendOtp(targetPhone, isResend = false) {
    setError('');
    setInfo('');
    if (isResend) setResending(true);
    else setLoading(true);
    try {
      const res = await apiFetch('/verification/phone/send-otp', {
        method: 'POST',
        body: JSON.stringify({ phone: targetPhone.trim() })
      });
      setChannel(res.channel || 'email_fallback');
      setInfo(res.message);
      setExpiresAt(new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000).toISOString());
      setOtp('');
      setStep('otp');
      toast.success(res.message);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
      setResending(false);
    }
  }

  async function verifyCode(code) {
    if (loading || !code || code.length !== 6) return;
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/verification/phone/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ code: code.trim() })
      });
      setStep('done');
      toast.success(res.message || 'Phone number verified!');
      setTimeout(() => navigate('/dashboard'), 1200);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleSendSubmit(e) {
    e.preventDefault();
    if (!phone.trim()) {
      setError('Please enter your Pakistani phone number (+92...).');
      return;
    }
    sendOtp(phone);
  }

  function handleVerifySubmit(e) {
    e.preventDefault();
    verifyCode(otp);
  }

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12 bg-cream-50">
      <div className="w-full max-w-md bg-white border border-cream-200 rounded-3xl p-8 shadow-card">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-lavender-700 hover:text-purple-950 mb-5"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
        </Link>

        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-purple-700 bg-lavender-100 px-2.5 py-1 rounded-full mb-3">
          <Phone className="w-3.5 h-3.5" /> Phone OTP Verification
        </div>

        {step === 'done' ? (
          <div className="space-y-3 py-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-sage-50 border border-sage-200 text-sage-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-purple-950">Phone verified!</h1>
            <p className="text-sm text-lavender-700">
              Your number <strong>{phone}</strong> has been confirmed. Redirecting you back to your dashboard…
            </p>
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="w-full bg-purple-700 hover:bg-purple-600 text-white font-bold py-3 rounded-xl transition-colors text-sm mt-2"
            >
              Return to Dashboard
            </button>
          </div>
        ) : step === 'send' ? (
          <>
            <h1 className="text-2xl font-bold text-purple-950">Verify your phone number</h1>
            <p className="text-sm text-lavender-700 mt-1.5 mb-6">
              Enter your Pakistani phone number (+92). We will send you a 6-digit verification code.
            </p>

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl mb-4 font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSendSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-purple-900 uppercase tracking-wider mb-1.5">
                  Phone Number (+92)
                </label>
                <input
                  type="text"
                  placeholder="+923001234567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full border border-cream-200 rounded-xl px-3.5 py-2.5 text-sm bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500 placeholder-lavender-400"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-purple-700 hover:bg-purple-600 text-white font-bold py-3 rounded-xl transition-colors text-sm disabled:opacity-50"
              >
                {loading ? 'Sending OTP…' : 'Send 6-Digit OTP'}
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-purple-950">Enter verification code</h1>
            <p className="text-sm text-lavender-700 mt-1.5 mb-5">
              {channel === 'twilio_verify'
                ? `We sent a 6-digit SMS code to ${phone}.`
                : `We sent a 6-digit verification code to your registered email to verify ${phone}.`}
            </p>

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl mb-4 font-medium">
                {error}
              </div>
            )}
            {info && (
              <div className="p-3 bg-sage-50 border border-sage-200 text-sage-800 text-xs rounded-xl mb-4 font-medium">
                {info}
              </div>
            )}

            <form onSubmit={handleVerifySubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-purple-900 uppercase tracking-wider mb-2">
                  6-Digit OTP Code
                </label>
                <OtpInput
                  value={otp}
                  onChange={setOtp}
                  onComplete={(code) => verifyCode(code)}
                  disabled={loading}
                />
                <div className="text-xs text-lavender-600 mt-2 text-center tabular-nums">
                  {expired ? 'Code expired — please request a new OTP.' : `Code expires in ${clock}`}
                </div>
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
              <button
                type="button"
                onClick={() => { setStep('send'); setError(''); setInfo(''); }}
                className="text-lavender-700 hover:text-purple-950 font-medium"
              >
                Change number
              </button>
              <button
                type="button"
                onClick={() => sendOtp(phone, true)}
                disabled={resending || !expired}
                className="inline-flex items-center gap-1 font-semibold text-purple-700 hover:text-purple-600 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
                {resending ? 'Sending…' : expired ? 'Resend OTP' : `Resend in ${clock}`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
