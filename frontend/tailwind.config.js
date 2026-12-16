/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      colors: {
        canvas: 'var(--bg-canvas)',
        surface: 'var(--bg-surface)',
        subtle: 'var(--bg-subtle)',
        line: 'var(--border-subtle)',
        'line-strong': 'var(--border-strong)',
        ink: 'var(--text-primary)',
        'ink-muted': 'var(--text-secondary)',
        'ink-faint': 'var(--text-muted)',
        accent: {
          DEFAULT: 'rgb(var(--accent-rgb) / <alpha-value>)',
          hover: 'var(--accent-hover)',
          soft: 'var(--accent-soft)',
          ink: 'var(--accent-ink)',
          text: 'var(--accent-text)',
        },
        botanical: {
          forest: '#244B3B',
          'forest-dark': '#19382D',
          sage: '#78917B',
          'soft-sage': '#E3EADF',
          sand: '#D8CBB5',
          terracotta: '#B66E52',
          gold: '#B99A5E',
        },
        status: {
          success: 'var(--status-success-text)',
          'success-bg': 'var(--status-success-bg)',
          'success-border': 'var(--status-success-border)',
          warning: 'var(--status-warning-text)',
          'warning-bg': 'var(--status-warning-bg)',
          'warning-border': 'var(--status-warning-border)',
          danger: 'var(--status-danger-text)',
          'danger-bg': 'var(--status-danger-bg)',
          'danger-border': 'var(--status-danger-border)',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(41, 45, 41, 0.04)',
        elevated: '0 8px 24px -4px rgba(25, 56, 45, 0.10)',
      },
    },
  },
  plugins: [],
};
