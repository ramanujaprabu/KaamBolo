/** @type {import('tailwindcss').Config} */
// Single-accent dark theme: indigo as the one brand/decorative color
// throughout (buttons, active states, glows, background). Green and red
// are kept ONLY for their standard functional meaning (success / danger),
// not as decoration -- see index.css for how the background glow and glass
// panels use this.
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        kaam: {
          bg: "#111113", // canvas background
          card: "#1b1b1f", // elevated card surface (reports, cards, sheets)
          surface2: "#232328", // interactive/secondary surface (inputs, chips)
          surfaceHigh: "#2a2a30",
          text: "#f2f2f5", // primary off-white text
          textMuted: "#8e8e98", // muted secondary text
          outline: "#3a3a42", // ghost borders
          primary: "#6366f1", // indigo -- the one brand/decorative accent
          primaryLight: "#818cf8",
          confirm: "#a78bfa", // violet -- analogous to indigo, for save/success
          alert: "#ef4444", // listening pulse / blockers (functional only)
          warning: "#f59e0b", // validation warnings (functional only)
          debug: "#0b0d10", // terminal-dark debug console
        },
      },
      fontFamily: {
        jakarta: ["\"Plus Jakarta Sans\"", "\"Noto Sans\"", "sans-serif"],
        inter: ["Inter", "\"Noto Sans\"", "sans-serif"],
        mono: ["\"JetBrains Mono\"", "monospace"],
      },
      borderRadius: {
        card: "1.25rem", // 20px, per DESIGN.md "Cards & Containers"
      },
      minHeight: {
        touch: "56px",
      },
      keyframes: {
        "mic-pulse": {
          "0%": { boxShadow: "0 0 0 0 rgba(239, 68, 68, 0.55)" },
          "70%": { boxShadow: "0 0 0 28px rgba(239, 68, 68, 0)" },
          "100%": { boxShadow: "0 0 0 0 rgba(239, 68, 68, 0)" },
        },
      },
      animation: {
        "mic-pulse": "mic-pulse 1.6s ease-out infinite",
      },
    },
  },
  plugins: [],
};
