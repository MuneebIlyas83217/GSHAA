/** @type {import('tailwindcss').Config} */

// ── GSHA brand palette ─────────────────────────────────────────────
// Ink      #042436 — deep teal used for headings, dark surfaces, footer
// Rust     #A0401D — terracotta used for primary actions & accents
// Sand     #FDF9F1 — warm cream used for page, cards and borders
const ink = {
  50:  '#eef4f6',
  100: '#d7e4e9',
  200: '#afc9d3',
  300: '#7fa8b7',
  400: '#4f8496',
  500: '#2f6579',
  600: '#1c4d60',
  700: '#113c4d',
  800: '#1e3a4c',
  900: '#042436',
  950: '#021a27',
};

const rust = {
  50:  '#fbf1ec',
  100: '#f8e6dc',
  200: '#f0cfc0',
  300: '#e6b49e',
  400: '#ff875e',
  500: '#c25f37',
  600: '#b34a24',
  700: '#a0401d',
  800: '#7f3416',
  900: '#63280f',
};

const sand = {
  50:  '#fdf9f1',
  100: '#f8f4ec',
  200: '#f1ede6',
  300: '#e2dcd2',
  400: '#c9a57a',
  500: '#b49d7d',
  600: '#9a8465',
  700: '#6e6252',
};

const muted = {
  50:  '#fbfaf6',
  100: '#f8f4ec',
  200: '#f1ede6',
  300: '#dccfb8',
  400: '#c3b69e',
  500: '#b5653f',
  600: '#73787d',
  700: '#5a6065',
  800: '#3c4246',
  900: '#222629',
};

const olive = {
  50:  '#eef7f2',
  100: '#dceee4',
  200: '#b9dcc9',
  400: '#5ca382',
  500: '#348763',
  600: '#1f6e4a',
  700: '#1f6e4a',
  800: '#175438',
  900: '#103b27',
};

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Semantic names for new work
        ink,
        rust,
        sand,
        muted,
        olive,
        tertiary: {
          DEFAULT: '#321d01',
          container: '#4a3211',
        },
        brass: '#c9a57a',
        brandError: {
          DEFAULT: '#ba1a1a',
          container: '#ffdad6',
        },
        // Legacy token names remapped to the new palette so existing pages
        // inherit the theme without touching every component.
        cream: sand,
        purple: {
          50:  rust[50],
          100: rust[100],
          200: rust[200],
          300: rust[300],
          400: rust[400],
          500: rust[500],
          600: rust[600],
          700: rust[700],
          800: rust[800],
          900: ink[800],
          950: ink[900],
        },
        lavender: muted,
        sage: olive,
      },
      fontFamily: {
        sans:    ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Inter"', 'system-ui', 'sans-serif'],
        mono:    ['"JetBrains Mono"', '"Fira Code"', 'monospace'],
      },
      letterSpacing: {
        tightest: '-0.04em',
        tighter:  '-0.02em',
        tight:    '-0.01em',
      },
      boxShadow: {
        card:         '0 1px 2px 0 rgba(4,36,54,0.05), 0 1px 3px -1px rgba(4,36,54,0.04)',
        'card-hover': '0 12px 26px -6px rgba(4,36,54,0.16), 0 4px 10px -3px rgba(160,64,29,0.10)',
        'inner-top':  'inset 0 1px 0 rgba(255,255,255,0.08)',
        glow:         '0 0 0 3px rgba(160,64,29,0.26)',
      },
      borderRadius: {
        '2.5xl': '1.125rem',
        '3xl':   '1.5rem',
      },
    },
  },
  plugins: [],
};
