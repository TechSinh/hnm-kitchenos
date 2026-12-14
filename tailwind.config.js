/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // P1 tokens — một họ brand duy nhất thay blue/cyan/indigo rải rác.
        brand: {
          50: '#eff6ff', 100: '#dbeafe', 200: '#bfdbfe', 300: '#93c5fd',
          400: '#60a5fa', 500: '#3b82f6', 600: '#2563eb', 700: '#1d4ed8',
        },
        surface: {
          app: '#f4f7fb', panel: '#ffffff', subtle: '#f8fafc',
        },
        ink: {
          primary: '#0f172a', secondary: '#475569', muted: '#64748b',
          'on-dark': '#e2e8f0', 'on-dark-muted': '#94a3b8',
        },
        nav: {
          bg: '#020617', border: '#1e293b',
        },
        status: {
          success: '#047857', 'success-bg': '#ecfdf5',
          warning: '#b45309', 'warning-bg': '#fffbeb',
          danger: '#be123c', 'danger-bg': '#fff1f2',
          info: '#2563eb', 'info-bg': '#eff6ff',
        },
        // Alias giữ tương thích trong lúc chuyển dần từng màn (P2+).
        primary: {
          50: '#eff6ff', 100: '#dbeafe', 200: '#bfdbfe', 300: '#93c5fd',
          400: '#60a5fa', 500: '#3b82f6', 600: '#2563eb', 700: '#1d4ed8',
        },
      },
      fontSize: {
        caption: ['12px', { lineHeight: '16px' }],
        body: ['14px', { lineHeight: '20px' }],
        subtitle: ['16px', { lineHeight: '24px' }],
        title: ['20px', { lineHeight: '28px' }],
        display: ['24px', { lineHeight: '32px' }],
      },
      borderRadius: {
        card: '12px',
        control: '8px',
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(15 23 42 / 0.05)',
      },
    },
  },
  plugins: [],
}
