/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#53B4E4', // Updated from dashboard portal
          dark: '#1d4ed8',
          light: '#3b82f6',
        },
        secondary: '#10b981',
        accent: '#f59e0b',
        danger: '#ef4444',
        warning: '#f97316',
        bg: {
          main: '#f1f5f9',
          card: '#ffffff',
          sidebar: '#1e293b',
          'sidebar-hover': '#334155',
        },
        text: {
          primary: '#0f172a',
          secondary: '#64748b',
          light: '#94a3b8',
          sidebar: '#cbd5e1',
        },
        border: '#e2e8f0',
      },
      fontFamily: {
        sans: ['Poppins', 'sans-serif'],
      },
    }
  },
  plugins: [],
}
