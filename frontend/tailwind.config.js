/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      // Brand palette (previously declared outside `theme.extend`, so it was ignored)
      colors: {
        primary: "#22c55e",
        primaryDark: "#15803d",
        accent: "#f97316",
        accentDark: "#c2410c",
        bg: "#0f172a",
        card: "#1e293b",
        text: "#f8fafc",
        muted: "#94a3b8",
      },
    },
  },
  plugins: [],
};
