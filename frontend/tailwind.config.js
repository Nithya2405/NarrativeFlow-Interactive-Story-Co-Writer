/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans:  ["var(--font-dm-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-cormorant)", "Georgia", "serif"],
      },
      colors: {
        gold:    "#C9A84C",
        "gold-dim": "#8B6914",
        teal:    "#1A6B50",
        "teal-lt": "#A0E4C4",
        base:    "#09090D",
      },
      animation: {
        "float":      "float 4s ease-in-out infinite",
        "blink":      "blink 0.9s step-end infinite",
        "pulse-gold": "pulse-gold 2s ease-in-out infinite",
        "fade-in":    "fadeIn 0.4s ease both",
        "slide-in":   "slideIn 0.3s ease both",
      },
      keyframes: {
        float:       { "0%,100%": { transform: "translateY(0)" },    "50%": { transform: "translateY(-8px)" } },
        blink:       { "0%,100%": { opacity: "1" },                  "50%": { opacity: "0" } },
        "pulse-gold": { "0%,100%": { boxShadow: "0 0 0 0 rgba(201,168,76,0.4)" }, "50%": { boxShadow: "0 0 0 8px rgba(201,168,76,0)" } },
        fadeIn:      { from: { opacity: "0", transform: "translateY(10px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        slideIn:     { from: { opacity: "0", transform: "translateY(6px)" },  to: { opacity: "1", transform: "translateY(0)" } },
      },
    },
  },
  plugins: [],
};
