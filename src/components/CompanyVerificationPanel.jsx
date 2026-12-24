import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck, Phone, MapPin, Globe, FileCheck2, Share2,
  RefreshCw, CheckCircle2, AlertTriangle, Clock, Sparkles, Send
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../utils/api';

const INPUT_CLS =
  'w-full border border-cream-200 rounded-xl px-3.5 py-2.5 text-sm bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500 focus:border-transparent placeholder-lavender-400';

const MODULE_META = [
  { key: 'phone', label: 'Phone Verification', max: 20, Icon: Phone },
  { key: 'location', label: 'Area & City', max: 25, Icon: MapPin },
  { key: 'website', label: 'Website Verification', max: 15, Icon: Globe },
  { key: 'onlinePresence', label: 'Online Presence', max: 15, Icon: Share2 },
];

function statusStyle(status) {
  if (status === 'pass' || status === 'verified') return 'bg-sage-50 text-sage-800 border-sage-200';
  if (status === 'partial' || status === 'admin_assisted' || status === 'pending_review') return 'bg-amber-50 text-amber-800 border-amber-200';
  if (status === 'fail' || status === 'rejected') return 'bg-rose-50 text-rose-800 border-rose-200';
  return 'bg-cream-100 text-lavender-700 border-cream-200';
}

function formatStatus(status) {
  return String(status || 'pending').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function CompanyVerificationPanel({ company, onUpdated }) {
  const [verification, setVerification] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const [phone, setPhone] = useState(company?.phone || '');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpInfo, setOtpInfo] = useState('');

  const primaryLoc = company?.locations?.[0] || {};
  const [address, setAddress] = useState(primaryLoc.address || primaryLoc.area || '');
  const [city, setCity] = useState(primaryLoc.city || 'Gujranwala');
  const [locBusy, setLocBusy] = useState(false);

  const loadStatus = useCallback(async () => {
    if (!company?._id) return;
    setLoading(true);
    try {
      const res = await apiFetch(`/verification/status/${company._id}`);
      setVerification(res.verification || null);
      if (res.verification?.phoneVerification?.phone) {
        setPhone(res.verification.phoneVerification.phone);
      }
      if (res.verification?.confirmedLocation?.address) {
        setAddress(res.verification.confirmedLocation.address);
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [company?._id]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  async function handleRunChecks(endpoint = '/verification/start') {
    setRunning(true);
    try {
      const res = await apiFetch(endpoint, { method: 'POST' });
      setVerification(res.verification);
      toast.success(
        endpoint === '/verification/resubmit'
          ? 'Verification resubmitted for admin review.'
          : 'Automated verification checks completed.'
      );
      if (onUpdated) onUpdated(res.verification);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRunning(false);
    }
  }

  async function handleSendOtp(e) {
    e.preventDefault();
    setOtpBusy(true);
    setOtpInfo('');
    try {
      const res = await apiFetch('/verification/phone/send-otp', {
        method: 'POST',
        body: JSON.stringify({ phone })
      });
      setOtpSent(true);
      setOtpInfo(res.message);
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setOtpBusy(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    setOtpBusy(true);
    try {
      const res = await apiFetch('/verification/phone/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ code: otpCode.trim() })
      });
      setVerification(res.verification);
      setOtpSent(false);
      setOtpCode('');
      setOtpInfo('');
      toast.success(res.message);
      if (onUpdated) onUpdated(res.verification);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setOtpBusy(false);
    }
  }

  async function handleConfirmLocation(e) {
    e.preventDefault();
    if (!address.trim()) {
      toast.error('Please enter your office street address or area.');
      return;
    }
    setLocBusy(true);
    try {
      const res = await apiFetch('/verification/location/confirm', {
        method: 'POST',
        body: JSON.stringify({ address: address.trim(), city: city.trim() || 'Gujranwala' })
      });
      setVerification(res.verification);
      toast.success(res.message);
      if (onUpdated) onUpdated(res.verification);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLocBusy(false);
    }
  }

  const score = verification?.score ?? company?.verificationScore ?? 0;
  const overallStatus = verification?.overallStatus || company?.verificationStatus || 'not_started';
  const pct = Math.min(100, Math.max(0, Math.round(score)));
  const incompleteHint = (key, status) => {
    if (status === 'pass') return 'Completed';
    if (status === 'admin_assisted') return 'Awaiting document review';
    if (key === 'phone') return 'Verify your +92 phone with OTP';
    if (key === 'location') return 'Confirm your area & city';
    if (key === 'website') return 'Add a reachable HTTPS website';
    if (key === 'onlinePresence') return 'Add LinkedIn company profile URL';
    return 'Incomplete';
  };
  const phoneVerified = Boolean(verification?.phoneVerification?.verified);

  return (
    <div className="space-y-5 mb-5">
      {/* Header & 100-Point Score Card */}
      <div className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-semibold text-purple-950 flex items-center gap-2 text-base">
                <ShieldCheck className="w-5 h-5 text-rust-700" />
                Automated Business Verification
              </h2>
              <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${statusStyle(overallStatus)}`}>
                {formatStatus(overallStatus)}
              </span>
            </div>
            <p className="text-xs text-lavender-700 mt-1">
              Complete each check below to strengthen your evidence score. Final approval is always decided by a GSHA admin.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={running}
              onClick={() => handleRunChecks('/verification/start')}
              className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-ink-900 hover:bg-ink-800 text-sand-50 text-xs font-semibold disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${running ? 'animate-spin' : ''}`} />
              {verification ? 'Re-run Checks' : 'Start Verification'}
            </button>
            {(overallStatus === 'needs_info' || overallStatus === 'rejected') && (
              <button
                type="button"
                disabled={running}
                onClick={() => handleRunChecks('/verification/resubmit')}
                className="btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rust-700 hover:bg-rust-800 text-sand-50 text-xs font-semibold disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                Resubmit for Review
              </button>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        {loading || running ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="skeleton h-3.5 w-36 rounded" />
              <div className="skeleton h-3.5 w-10 rounded" />
            </div>
            <div className="skeleton h-2.5 w-full rounded-full" />
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-purple-950 font-semibold">Verification Progress</span>
              <span className="text-rust-700 font-semibold tabular-nums">{pct}%</span>
            </div>
            <div className="w-full h-2.5 bg-cream-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-rust-700 rounded-full transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )}

        {/* Admin Request Banner */}
        {verification?.adminDecision?.reason && ['needs_info', 'rejected'].includes(overallStatus) && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong className="font-semibold">Admin feedback: </strong>
              {verification.adminDecision.reason}
            </div>
          </div>
        )}

        {/* Loading skeleton */}
        {loading || running ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2" role="status" aria-label="Checking verification details">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="border border-cream-200 rounded-xl p-3 bg-cream-50/50 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="skeleton h-4 w-4 rounded" />
                  <div className="skeleton h-4 w-16 rounded-full" />
                </div>
                <div className="skeleton h-3.5 w-28 rounded" />
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="skeleton h-2.5 w-24 rounded" />
                    <div className="skeleton h-2.5 w-7 rounded" />
                  </div>
                  <div className="skeleton h-1.5 w-full rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            {MODULE_META.map(({ key, label, max, Icon }) => {
              const mod = verification?.modules?.[key] || { status: 'pending', score: 0, maxScore: max };
              const modPct = mod.status === 'pass'
                ? 100
                : Math.min(100, Math.max(0, Math.round(((mod.score || 0) / max) * 100)));
              return (
                <div key={key} className="border border-cream-200 rounded-xl p-3 bg-cream-50/50 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Icon className="w-4 h-4 text-rust-700 shrink-0" />
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${statusStyle(mod.status)}`}>
                      {formatStatus(mod.status)}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-purple-950">{label}</div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-lavender-700">
                      <span className="truncate">{incompleteHint(key, mod.status)}</span>
                      <span className="font-semibold tabular-nums shrink-0 ml-1">{modPct}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-cream-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${mod.status === 'pass' ? 'bg-sage-600' : 'bg-rust-700'}`}
                        style={{ width: `${modPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Advisory AI Summary */}
        {!loading && !running && verification?.aiAnalysis?.summary && (
          <div className="p-4 rounded-xl bg-cream-50 border border-cream-200 space-y-1.5 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-purple-950">
              <Sparkles className="w-3.5 h-3.5 text-rust-700" />
              Verification Summary ({verification.aiAnalysis.provider?.replace(/_/g, ' ') || 'automated'})
            </div>
            <p className="text-lavender-800 leading-relaxed">{verification.aiAnalysis.summary}</p>
            {verification.aiAnalysis.missingDetails?.length > 0 && (
              <ul className="list-disc pl-5 text-lavender-700 space-y-0.5 pt-1">
                {verification.aiAnalysis.missingDetails.map((item, idx) => <li key={idx}>{item}</li>)}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Interactive Phone OTP & Office Location Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Phone OTP Card */}
        <div id="sec-phone-otp" className="scroll-mt-24 bg-white border border-cream-200 rounded-2xl p-6 shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-purple-950 text-sm flex items-center gap-2">
              <Phone className="w-4 h-4 text-rust-700" /> Phone Verification (+92)
            </h3>
            {phoneVerified ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-sage-800">
                <CheckCircle2 className="w-3.5 h-3.5" /> Confirmed
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs text-lavender-600">
                <Clock className="w-3.5 h-3.5" /> 20 pts max
              </span>
            )}
          </div>

          {phoneVerified ? (
            <div className="p-3 rounded-xl bg-sage-50 border border-sage-200 text-sage-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Your phone number <strong>{phone || company?.phone}</strong> is verified.</span>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-lavender-700 leading-relaxed">
                Verify your Pakistani phone number (+92) using our 6-digit OTP verification page.
              </p>
              <Link
                to={`/verify-phone${(phone || company?.phone) ? `?phone=${encodeURIComponent(phone || company?.phone)}` : ''}`}
                className="btn-press inline-flex items-center justify-center gap-1.5 w-full px-4 py-2.5 rounded-xl bg-rust-700 hover:bg-rust-800 text-sand-50 text-xs font-semibold"
              >
                <Phone className="w-3.5 h-3.5" />
                Verify your phone number
              </Link>
            </div>
          )}
        </div>

        {/* Location Confirmation Card */}
        <form onSubmit={handleConfirmLocation} className="bg-white border border-cream-200 rounded-2xl p-6 shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-purple-950 text-sm flex items-center gap-2">
              <MapPin className="w-4 h-4 text-rust-700" /> Confirm Area &amp; City
            </h3>
            <span className="text-[11px] text-lavender-600">Area &amp; city only</span>
          </div>
          <input
            type="text"
            placeholder="Area (e.g. Model Town, Satellite Town, D.C Road)"
            className={INPUT_CLS}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="City"
              className={INPUT_CLS}
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
            <button
              type="submit"
              disabled={locBusy}
              className="btn-press shrink-0 px-4 py-2 rounded-xl bg-ink-900 hover:bg-ink-800 text-sand-50 text-xs font-semibold disabled:opacity-50"
            >
              {locBusy ? 'Checking…' : 'Confirm'}
            </button>
          </div>
          {verification?.modules?.location?.summary && (
            <p className="text-[11px] text-lavender-700">{verification.modules.location.summary}</p>
          )}
        </form>
      </div>
    </div>
  );
}
