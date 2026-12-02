/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Soft Silver surfaces, borders, and light accents
        cream: {
          50:  '#F1F5F9',
          100: '#E2E8F0',
          200: '#CBD5E1',
          300: '#94A3B8',
          400: '#64748B',
          700: '#475569',
        },
        // Charcoal Slate typography/dark surfaces + Electric Cyan/Teal primary actions
        purple: {
          950: '#0F172A',
          900: '#1E293B',
          800: '#334155',
          700: '#0891B2',
          600: '#06B6D4',
          500: '#22D3EE',
          400: '#67E8F9',
          300: '#A5F3FC',
          200: '#CFFAFE',
          100: '#ECFEFF',
          50:  '#F0FDFA',
        },
        // Cool Slate secondary text & Electric Cyan highlights
        lavender: {
          800: '#334155',
          700: '#475569',
          600: '#64748B',
          500: '#06B6D4',
          400: '#22D3EE',
          300: '#06B6D4',
          200: '#0891B2',
          100: '#ECFEFF',
          50:  '#F8FAFC',
        },
        // Dusty Sage for verification & approved status
        sage: {
          900: '#162c24',
          800: '#1e3d32',
          700: '#275243',
          600: '#336b57',
          500: '#42856d',
          400: '#5fa38b',
          200: '#b5d7ca',
          100: '#e2f1eb',
          50:  '#f3faf7',
        },
      },
      fontFamily: {
        sans:    ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono:    ['"JetBrains Mono"', '"Fira Code"', 'monospace'],
      },
      letterSpacing: {
        tightest: '-0.04em',
        tighter:  '-0.02em',
        tight:    '-0.01em',
      },
      boxShadow: {
        card:         '0 1px 3px 0 rgba(30,41,59,0.06), 0 1px 2px -1px rgba(30,41,59,0.04)',
        'card-hover': '0 10px 26px -4px rgba(6,182,212,0.16), 0 2px 8px -2px rgba(30,41,59,0.06)',
        'inner-top':  'inset 0 1px 0 rgba(255,255,255,0.08)',
        glow:         '0 0 0 3px rgba(6,182,212,0.32)',
      },
      borderRadius: {
        '2.5xl': '1.125rem',
        '3xl':   '1.5rem',
      },
    },
  },
  plugins: [],
};
