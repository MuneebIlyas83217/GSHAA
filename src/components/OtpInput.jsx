import React, { useRef } from 'react';

/**
 * Six-box OTP input with paste support, auto-advance and auto-submit.
 * Shared by sign-in verification and the password reset flow.
 */
export default function OtpInput({ value = '', onChange, onComplete, disabled = false, length = 6, ariaLabelPrefix = 'OTP digit' }) {
  const refs = useRef([]);
  const digits = Array.from({ length }, (_, i) => value[i] || '');

  const update = (next) => {
    const joined = next.join('');
    onChange(joined);
    return joined;
  };

  const handleChange = (idx, raw) => {
    const clean = raw.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[idx] = '';
      update(next);
      return;
    }
    if (clean.length > 1) {
      const pasted = clean.slice(0, length).split('');
      const next = Array.from({ length }, (_, i) => pasted[i] || '');
      const joined = update(next);
      if (joined.length === length) onComplete?.(joined);
      else refs.current[Math.min(pasted.length, length - 1)]?.focus();
      return;
    }
    const next = [...digits];
    next[idx] = clean;
    const joined = update(next);
    if (idx < length - 1) refs.current[idx + 1]?.focus();
    if (joined.length === length) onComplete?.(joined);
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      refs.current[idx - 1]?.focus();
    }
  };

  return (
    <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => { refs.current[idx] = el; }}
          type="text"
          inputMode="numeric"
          autoComplete={idx === 0 ? 'one-time-code' : 'off'}
          maxLength={length}
          disabled={disabled}
          value={digit}
          onChange={(e) => handleChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onFocus={(e) => e.target.select()}
          aria-label={`${ariaLabelPrefix} ${idx + 1}`}
          className="w-full h-12 sm:h-14 border border-cream-200 rounded-xl text-center font-mono text-xl font-bold bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500 disabled:opacity-50"
        />
      ))}
    </div>
  );
}
