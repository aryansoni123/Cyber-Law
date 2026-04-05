/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#F9FAFB", // Light gray
        panel: "#FFFFFF", // White
        surface: "#F3F4F6", // Lighter gray for surfaces
        accent: {
          DEFAULT: "#2563EB", // Blue
          hover: "#1D4ED8",
          glow: "rgba(37, 99, 235, 0.2)",
        },
        text: {
          main: "#111827", // Dark gray/black
          muted: "#6B7280", // Medium gray
        },
        border: "rgba(0, 0, 0, 0.08)", // Light borders
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 20px rgba(37, 99, 235, 0.15)',
        'glow-strong': '0 0 30px rgba(37, 99, 235, 0.3)',
      }
    },
  },
  plugins: [],
}
