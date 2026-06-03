/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        dark: {
          bg: "#0B0F19",
          card: "#151B26",
          border: "#222C3E",
          hover: "#2A364F",
          text: "#F3F4F6",
          muted: "#9CA3AF"
        },
        brand: {
          primary: "#3B82F6",
          secondary: "#10B981",
          accent: "#8B5CF6",
          warning: "#F59E0B",
          danger: "#EF4444"
        }
      }
    },
  },
  plugins: [],
}
