/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}'
  ],
  theme: {
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#061E8A',
          dark: '#04155f',
          light: '#2742b0',
        },
        secondary: '#10b981',
        accent: '#f59e0b',
      }
    },
  },
  },
  plugins: [],
};
