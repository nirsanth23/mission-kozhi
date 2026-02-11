/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brandBlue: "#53B4E4",
        editYellow: "#E4A812",
        deleteRed: "#C40E0E",
        textDark: "#1D242E",
        bgWhite: "#F9F9F9",
        pureWhite: "#FFFFFF",
        tableHead: "#F1F1F1",
      },
      fontFamily: {
        poppins: ["Poppins", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
