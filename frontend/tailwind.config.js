/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        navy: {
          800: '#162038',
          900: '#0f172a',
          950: '#080d1a',
        },
        brand: {
          purple: '#7c3aed',
          blue: '#2563eb',
          electric: '#3b82f6',
          cyan: '#06b6d4',
        },
      },
      boxShadow: {
        glow: '0 0 30px -10px rgba(124, 58, 237, 0.35)',
      },
    },
  },
  plugins: [],
};
