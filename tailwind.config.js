/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        midnight: {
          950: "#070D26",
          900: "#0B1437",
          800: "#11204D",
          700: "#15224A",
          600: "#1C2D5E",
        },
        gold: {
          50: "#FBF4DD",
          100: "#F4ECD8",
          200: "#ECD9A8",
          300: "#E8C16A",
          400: "#D9A93F",
          500: "#B8862A",
        },
        ink: "#F4ECD8",
        muted: "#9AA3C7",
        activity: {
          sleep: "#6B7FD7",
          work: "#E8C16A",
          play: "#E07A5F",
          learn: "#81B29A",
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', '"Noto Serif SC"', "serif"],
        serif: ['"Noto Serif SC"', '"Cormorant Garamond"', "serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 0 24px rgba(232,193,106,0.35)",
        "glow-lg": "0 0 48px rgba(232,193,106,0.45)",
        inset: "inset 0 1px 0 0 rgba(244,236,216,0.06)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "slow-spin": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        twinkle: {
          "0%, 100%": { opacity: "0.2" },
          "50%": { opacity: "0.9" },
        },
        "pulse-ring": {
          "0%": { transform: "scale(0.95)", opacity: "0.7" },
          "70%": { transform: "scale(1.4)", opacity: "0" },
          "100%": { transform: "scale(1.4)", opacity: "0" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.6s ease-out both",
        "slow-spin": "slow-spin 120s linear infinite",
        twinkle: "twinkle 4s ease-in-out infinite",
        "pulse-ring": "pulse-ring 2.4s ease-out infinite",
      },
    },
  },
  plugins: [],
};
