import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

// Keep in sync with server/src/utils/constants.js (OTP_EXPIRY_MS).
export const OTP_EXPIRY_SECONDS = 90;

function remainingSeconds(expiresAt) {
  if (!expiresAt) return OTP_EXPIRY_SECONDS;
  const timestamp = new Date(expiresAt).getTime();
  if (Number.isNaN(timestamp)) return OTP_EXPIRY_SECONDS;
  return Math.max(0, Math.ceil((timestamp - Date.now()) / 1000));
}

function formatClock(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

/** Live countdown shared by every OTP entry screen. */
export function useOtpCountdown(expiresAt) {
  const [remaining, setRemaining] = useState(() => remainingSeconds(expiresAt));

  useEffect(() => {
    setRemaining(remainingSeconds(expiresAt));
    if (!expiresAt) return undefined;
    const interval = setInterval(() => setRemaining(remainingSeconds(expiresAt)), 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  return { remaining, expired: remaining === 0, clock: formatClock(remaining) };
}

export default function OtpTimer({ expiresAt }) {
  const { expired, clock, remaining } = useOtpCountdown(expiresAt);
  const urgent = remaining > 0 && remaining <= 20;

  return (
    <p
      className={`mt-2 flex items-center gap-1.5 text-[11px] font-semibold ${expired || urgent ? 'text-rust-700' : 'text-lavender-700'}`}
      aria-live="polite"
    >
      <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
      {expired ? 'This code has expired — request a new one.' : `Code expires in ${clock}`}
    </p>
  );
}
