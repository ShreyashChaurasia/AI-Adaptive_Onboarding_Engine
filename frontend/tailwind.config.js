/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        sidebar: {
          DEFAULT: '#1a1d2e',
          light: '#252840',
          active: '#3b3f5c',
        },
        brand: {
          50: '#eef7ff',
          100: '#d8ecff',
          200: '#b9dfff',
          300: '#89ccff',
          400: '#52b0ff',
          500: '#2b91ff',
          600: '#1470f5',
          700: '#0d5ae1',
          800: '#1149b6',
          900: '#14408f',
        },
        accent: {
          teal: '#14b8a6',
          cyan: '#06b6d4',
          purple: '#8b5cf6',
          violet: '#7c3aed',
        },
        severity: {
          critical: '#ef4444',
          high: '#f97316',
          moderate: '#f59e0b',
          low: '#22c55e',
        },
        surface: {
          DEFAULT: '#ffffff',
          muted: '#f8f9fb',
          subtle: '#f1f3f9',
        },
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out forwards',
        'slide-up': 'slideUp 0.5s ease-out forwards',
        'slide-right': 'slideRight 0.4s ease-out forwards',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
        'progress': 'progressBar 2s ease-in-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideRight: {
          '0%': { opacity: '0', transform: 'translateX(-20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
        progressBar: {
          '0%': { width: '0%' },
          '100%': { width: '100%' },
        },
      },
      boxShadow: {
        'glass': '0 8px 32px rgba(0, 0, 0, 0.06)',
        'glass-lg': '0 16px 48px rgba(0, 0, 0, 0.08)',
        'inner-soft': 'inset 0 2px 4px rgba(0, 0, 0, 0.04)',
      },
    },
  },
  plugins: [],
};
