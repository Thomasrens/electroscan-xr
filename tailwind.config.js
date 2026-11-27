/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        hud: {
          bg: '#05080f',
          panel: 'rgba(10, 18, 32, 0.78)',
          cyan: '#22d3ee',
          emerald: '#34d399',
          amber: '#fbbf24',
          rose: '#fb7185',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        hud: '0 0 24px rgba(34, 211, 238, 0.16)',
        'hud-strong': '0 0 32px rgba(34, 211, 238, 0.32)',
      },
      animation: {
        'scan-line': 'scanLine 2.4s ease-in-out infinite',
        'pulse-ring': 'pulseRing 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        scanLine: {
          '0%, 100%': { transform: 'translateY(8%)', opacity: '0.25' },
          '50%': { transform: 'translateY(88%)', opacity: '0.95' },
        },
        pulseRing: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.6', transform: 'scale(0.98)' },
        },
      },
    },
  },
  plugins: [],
};
