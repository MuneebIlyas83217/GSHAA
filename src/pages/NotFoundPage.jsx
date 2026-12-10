import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 text-center animate-fadein">
      <div className="relative flex items-center justify-center gap-2 sm:gap-6 select-none mb-6">
        <span className="text-[7rem] sm:text-[10rem] font-extrabold leading-none text-cream-200 tracking-tighter">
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
          <ellipse cx="90" cy="178" rx="68" ry="14" fill="#EADEC9" />
          {/* Antenna */}
          <path d="M72 34 C66 22, 76 16, 70 8" stroke="#042436" strokeWidth="3" strokeLinecap="round" />
          <circle cx="70" cy="8" r="4" fill="#B8441E" />
          {/* Ears */}
          <rect x="46" y="48" width="8" height="16" rx="4" fill="#B8441E" />
          <rect x="126" y="48" width="8" height="16" rx="4" fill="#B8441E" />
          {/* Head */}
          <rect x="54" y="34" width="72" height="44" rx="12" fill="#042436" />
          {/* Left Eye (rust) */}
          <circle cx="74" cy="54" r="7" fill="#B8441E" />
          <circle cx="74" cy="54" r="3" fill="#FDFAF5" />
          {/* Right Eye (X) */}
          <path d="M101 48 L111 58 M111 48 L101 58" stroke="#FDFAF5" strokeWidth="3.5" strokeLinecap="round" />
          {/* Mouth */}
          <rect x="78" y="67" width="24" height="4" rx="2" fill="#4B2273" />
          {/* Neck */}
          <rect x="82" y="78" width="16" height="8" fill="#170A24" />
          {/* Torso */}
          <rect x="60" y="86" width="60" height="52" rx="10" fill="#042436" />
          {/* Open Chest Panel */}
          <rect x="70" y="96" width="40" height="32" rx="5" fill="#170A24" />
          {/* Gears inside chest */}
          <circle cx="96" cy="108" r="7" fill="#B8441E" />
          <circle cx="96" cy="108" r="2.5" fill="#170A24" />
          <circle cx="84" cy="118" r="5" fill="#EADEC9" />
          <rect x="74" y="102" width="10" height="12" rx="2" fill="#D97706" />
          {/* Left Arm holding wrench */}
          <path d="M60 98 C44 102, 42 120, 52 132" stroke="#CBD5E1" strokeWidth="7" strokeLinecap="round" />
          <path d="M52 132 L42 146" stroke="#B8441E" strokeWidth="4" strokeLinecap="round" />
          <circle cx="41" cy="148" r="4" fill="#B8441E" />
          {/* Right Arm (sparking) */}
          <path d="M120 98 L134 92" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" />
          <polygon points="138,84 142,90 148,88 144,94 148,100 140,98 136,104 136,96 130,92 136,90" fill="#FDBA74" />
          {/* Pelvis */}
          <rect x="72" y="138" width="36" height="14" rx="6" fill="#4B2273" />
          {/* Left Leg & Foot */}
          <path d="M76 150 L62 168" stroke="#CBD5E1" strokeWidth="7" strokeLinecap="round" />
          <rect x="48" y="160" width="14" height="22" rx="6" transform="rotate(-25 48 160)" fill="#042436" />
          {/* Right Leg & Foot */}
          <path d="M104 150 L118 168" stroke="#CBD5E1" strokeWidth="7" strokeLinecap="round" />
          <rect x="112" y="166" width="22" height="12" rx="6" transform="rotate(-20 112 166)" fill="#042436" />
        </svg>

        <span className="text-[7rem] sm:text-[10rem] font-extrabold leading-none text-cream-200 tracking-tighter">
          4
        </span>
      </div>

      <h1 className="text-base sm:text-lg font-bold text-purple-950 mb-6">
        uh-oh! Nothing here...
      </h1>

      <Link
        to="/"
        className="btn-press inline-flex items-center justify-center px-8 py-3.5 rounded-full bg-rust-700 hover:bg-rust-800 text-sand-50 text-xs sm:text-sm font-bold uppercase tracking-wider shadow-md transition-colors"
      >
        Go Back Home
      </Link>
    </div>
  );
}
