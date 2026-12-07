import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-16 sm:py-24 text-center animate-fadein">
      <div className="relative flex items-center justify-center gap-2 sm:gap-6 select-none mb-6">
        <span className="text-[7rem] sm:text-[10rem] font-extrabold leading-none text-slate-300/80 tracking-tighter">
          4
        </span>

        {/* Broken Robot SVG Illustration */}
        <svg
          className="w-32 h-36 sm:w-44 sm:h-48 shrink-0"
          viewBox="0 0 180 200"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Ground shadow */}
          <ellipse cx="90" cy="178" rx="68" ry="14" fill="#E2E8F0" />
          {/* Antenna */}
          <path d="M72 34 C66 22, 76 16, 70 8" stroke="#1E3A8A" strokeWidth="3" strokeLinecap="round" />
          <circle cx="70" cy="8" r="4" fill="#EA580C" />
          {/* Ears */}
          <rect x="46" y="48" width="8" height="16" rx="4" fill="#EA580C" />
          <rect x="126" y="48" width="8" height="16" rx="4" fill="#EA580C" />
          {/* Head */}
          <rect x="54" y="34" width="72" height="44" rx="12" fill="#2563EB" />
          {/* Left Eye (orange) */}
          <circle cx="74" cy="54" r="7" fill="#EA580C" />
          <circle cx="74" cy="54" r="3" fill="#1E293B" />
          {/* Right Eye (X) */}
          <path d="M101 48 L111 58 M111 48 L101 58" stroke="#E2E8F0" strokeWidth="3.5" strokeLinecap="round" />
          {/* Mouth */}
          <rect x="78" y="67" width="24" height="4" rx="2" fill="#1E3A8A" />
          {/* Neck */}
          <rect x="82" y="78" width="16" height="8" fill="#1E3A8A" />
          {/* Torso */}
          <rect x="60" y="86" width="60" height="52" rx="10" fill="#2563EB" />
          {/* Open Chest Panel */}
          <rect x="70" y="96" width="40" height="32" rx="5" fill="#1E3A8A" />
          {/* Gears inside chest */}
          <circle cx="96" cy="108" r="7" fill="#EA580C" />
          <circle cx="96" cy="108" r="2.5" fill="#1E3A8A" />
          <circle cx="84" cy="118" r="5" fill="#60A5FA" />
          <rect x="74" y="102" width="10" height="12" rx="2" fill="#F97316" />
          {/* Left Arm holding wrench */}
          <path d="M60 98 C44 102, 42 120, 52 132" stroke="#CBD5E1" strokeWidth="7" strokeLinecap="round" />
          <path d="M52 132 L42 146" stroke="#EA580C" strokeWidth="4" strokeLinecap="round" />
          <circle cx="41" cy="148" r="4" fill="#EA580C" />
          {/* Right Arm (sparking) */}
          <path d="M120 98 L134 92" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" />
          <polygon points="138,84 142,90 148,88 144,94 148,100 140,98 136,104 136,96 130,92 136,90" fill="#FDBA74" />
          {/* Pelvis */}
          <rect x="72" y="138" width="36" height="14" rx="6" fill="#1D4ED8" />
          {/* Left Leg & Foot */}
          <path d="M76 150 L62 168" stroke="#CBD5E1" strokeWidth="7" strokeLinecap="round" />
          <rect x="48" y="160" width="14" height="22" rx="6" transform="rotate(-25 48 160)" fill="#1D4ED8" />
          {/* Right Leg & Foot */}
          <path d="M104 150 L118 168" stroke="#CBD5E1" strokeWidth="7" strokeLinecap="round" />
          <rect x="112" y="166" width="22" height="12" rx="6" transform="rotate(-20 112 166)" fill="#1D4ED8" />
        </svg>

        <span className="text-[7rem] sm:text-[10rem] font-extrabold leading-none text-slate-300/80 tracking-tighter">
          4
        </span>
      </div>

      <p className="text-base sm:text-lg font-bold text-purple-950 mb-6">
        uh-oh! Nothing here...
      </p>

      <Link
        to="/"
        className="btn-press inline-flex items-center justify-center px-8 py-3.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold uppercase tracking-wider shadow-md transition-colors"
      >
        Go Back Home
      </Link>
    </div>
  );
}
