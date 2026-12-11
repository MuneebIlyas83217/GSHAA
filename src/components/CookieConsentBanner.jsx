import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { toast } from 'sonner';

export default function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('gsha_cookie_consent')) setVisible(true);
  }, []);

  if (!visible) return null;

  function accept(level) {
    localStorage.setItem('gsha_cookie_consent', JSON.stringify({ level, at: new Date().toISOString() }));
    toast.success(level === 'all' ? 'All cookies accepted' : 'Essential cookies preference saved');
    setClosing(true);
    setTimeout(() => {
      setVisible(false);
      setClosing(false);
    }, 180);
  }

  return (
    <div className={`fixed bottom-5 left-4 right-4 md:left-6 md:right-auto md:max-w-sm bg-purple-950 border border-white/15 shadow-lg rounded-2xl p-5 z-40 ${closing ? 'animate-modal-exit' : 'animate-modal'}`}>
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="text-sm font-semibold text-sand-50">Privacy & Cookies</div>
        <button onClick={() => accept('essential')} aria-label="Dismiss cookie banner" className="btn-press text-rust-300 hover:text-white mt-0.5">
          <X className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>
      <p className="text-xs text-sand-200/85 leading-relaxed mb-4">
        Gujranwala Software House Association uses essential cookies for authentication and optional analytics to improve sector findability.{' '}
        <Link to="/page/privacy" className="text-rust-300 underline underline-offset-2">Privacy Policy</Link>.
      </p>
      <div className="flex items-center gap-2">
        <button onClick={() => accept('essential')}
          className="btn-press flex-1 px-3 py-2 text-xs font-medium rounded-lg border border-white/20 text-sand-100 hover:bg-ink-800">
          Essential Only
        </button>
        <button onClick={() => accept('all')}
          className="btn-press flex-1 px-3 py-2 text-xs font-semibold rounded-lg bg-rust-700 hover:bg-rust-600 text-sand-50">
          Accept All
        </button>
      </div>
    </div>
  );
}
