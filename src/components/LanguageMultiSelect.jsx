import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Plus, X } from 'lucide-react';

const DEFAULT_LANGUAGES = [
  'English', 'Urdu', 'Punjabi', 'Pashto', 'Sindhi', 'Balochi', 'Saraiki', 'Kashmiri', 'Arabic', 'Hindi'
];

/**
 * Multi-select language dropdown with removable chips and an "add more" input.
 */
export default function LanguageMultiSelect({ value = [], onChange, placeholder = 'Select languages' }) {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState('');
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDocMouseDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocMouseDown);
    return () => document.removeEventListener('mousedown', onDocMouseDown);
  }, [open]);

  // Previously added custom languages stay available in the dropdown.
  const options = [...new Set([...DEFAULT_LANGUAGES, ...value])];

  const toggle = (language) => {
    onChange(value.includes(language) ? value.filter((l) => l !== language) : [...value, language]);
  };

  const addCustom = () => {
    const language = custom.trim();
    if (!language) return;
    if (!value.includes(language)) onChange([...value, language]);
    setCustom('');
  };

  return (
    <div ref={rootRef} className="relative">
      <div
        role="button"
        tabIndex={0}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen((o) => !o); }
        }}
        aria-expanded={open}
        className="w-full min-h-[42px] border border-cream-200 rounded-xl px-3 py-2 text-sm bg-white text-purple-950 flex items-center gap-1.5 flex-wrap cursor-pointer focus:outline-none focus:ring-2 focus:ring-lavender-500"
      >
        {value.length === 0 && <span className="text-lavender-400">{placeholder}</span>}
        {value.map((language) => (
          <span key={language} className="inline-flex items-center gap-1 bg-cream-50 border border-cream-200 text-purple-900 text-xs font-medium px-2 py-0.5 rounded-full">
            {language}
            <button
              type="button"
              aria-label={`Remove ${language}`}
              onClick={(e) => { e.stopPropagation(); toggle(language); }}
              className="text-lavender-500 hover:text-rose-600"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        <ChevronDown className={`w-4 h-4 text-lavender-500 ml-auto shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </div>

      {open && (
        <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-cream-200 rounded-xl shadow-lg py-1 max-h-64 overflow-y-auto">
          {options.map((language) => {
            const active = value.includes(language);
            return (
              <button
                type="button"
                key={language}
                onClick={() => toggle(language)}
                className={`w-full text-left px-3 py-1.5 text-sm flex items-center justify-between gap-2 hover:bg-cream-50 ${active ? 'text-purple-700 font-semibold' : 'text-purple-950'}`}
              >
                {language}
                {active && <Check className="w-3.5 h-3.5" />}
              </button>
            );
          })}
          <div className="border-t border-cream-100 mt-1 px-2 pt-2 pb-1">
            <div className="flex gap-1.5">
              <input
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustom(); } }}
                placeholder="Add another language…"
                aria-label="Add another language"
                className="flex-1 min-w-0 border border-cream-200 rounded-lg px-2.5 py-1.5 text-xs bg-white text-purple-950 focus:outline-none focus:ring-2 focus:ring-lavender-500"
              />
              <button
                type="button"
                onClick={addCustom}
                aria-label="Add language"
                className="p-1.5 rounded-lg bg-purple-700 text-white hover:bg-purple-600 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
