/** @type {import('tailwindcss').Config} */
// Color/type/shape tokens taken verbatim from the Stitch design export
// (stitch_kaambolo_voice_site_reporting/DESIGN.md) -- see README "Design
// system" for provenance. Do not rename these keys casually; components
// reference them by name (bg-kaam-card, text-kaam-primary, etc.).
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        kaam: {
          bg: "#141311", // canvas background
          card: "#1e1c19", // elevated card surface (reports, cards, sheets)
          surface2: "#292622", // interactive/secondary surface (inputs, chips)
          surfaceHigh: "#2b2a27",
          text: "#f7f4ef", // primary off-white text
          textMuted: "#a78b7d", // outline / muted secondary text
          outline: "#584237", // outline-variant, ghost borders
          primary: "#f97316", // safety-helmet orange -- primary CTA / mic
          primaryLight: "#fb923c",
          confirm: "#22c55e", // confirm / save green
          alert: "#ef4444", // listening pulse / blockers
          warning: "#f59e0b", // validation warnings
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
