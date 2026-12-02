/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Cloud Grey surfaces, borders, and light accents
        cream: {
          50:  '#f4f5f7',
          100: '#eaecf0',
          200: '#dcdfe6',
          300: '#c5cad4',
          400: '#9aa1b0',
          700: '#525866',
        },
        // Jet Black typography/dark surfaces + Electric Violet primary actions
        purple: {
          950: '#0b0b0e',
          900: '#141418',
          800: '#27272f',
          700: '#6d28d9',
          600: '#7c3aed',
          500: '#8b5cf6',
          400: '#a78bfa',
          300: '#c4b5fd',
          200: '#ddd6fe',
          100: '#ede9fe',
          50:  '#f5f3ff',
        },
        // Cool Slate Grey secondary text & Electric Violet highlights
        lavender: {
          800: '#3f4451',
          700: '#525866',
          600: '#6b7280',
          500: '#8b5cf6',
          400: '#a78bfa',
          300: '#7c3aed',
          200: '#6d28d9',
          100: '#f3edff',
          50:  '#faf8ff',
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
        card:         '0 1px 3px 0 rgba(11,11,14,0.06), 0 1px 2px -1px rgba(11,11,14,0.04)',
        'card-hover': '0 10px 26px -4px rgba(109,40,217,0.14), 0 2px 8px -2px rgba(11,11,14,0.06)',
        'inner-top':  'inset 0 1px 0 rgba(255,255,255,0.08)',
        glow:         '0 0 0 3px rgba(124,58,237,0.32)',
      },
      borderRadius: {
        '2.5xl': '1.125rem',
        '3xl':   '1.5rem',
      },
    },
  },
  plugins: [],
};
