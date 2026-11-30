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
    <div className={`fixed bottom-5 left-4 right-4 md:left-auto md:right-6 md:max-w-sm bg-purple-950 border border-white/15 shadow-lg rounded-2xl p-5 z-50 ${closing ? 'animate-modal-exit' : 'animate-modal'}`}>
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="text-sm font-semibold text-white">Privacy & Cookies</div>
        <button onClick={() => accept('essential')} className="btn-press text-purple-400 hover:text-white mt-0.5">
          <X className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>
      <p className="text-xs text-cream-200/85 leading-relaxed mb-4">
        GSHA Directory uses essential cookies for authentication and optional analytics to improve sector findability.{' '}
        <Link to="/page/privacy" className="text-purple-400 underline underline-offset-2">Privacy Policy</Link>.
      </p>
      <div className="flex items-center gap-2">
        <button onClick={() => accept('essential')}
          className="btn-press flex-1 px-3 py-2 text-xs font-medium rounded-full border border-white/20 text-cream-100 hover:bg-purple-900">
          Essential Only
        </button>
        <button onClick={() => accept('all')}
          className="btn-press flex-1 px-3 py-2 text-xs font-semibold rounded-full bg-purple-600 hover:bg-purple-500 text-white">
          Accept All
        </button>
      </div>
    </div>
  );
}
