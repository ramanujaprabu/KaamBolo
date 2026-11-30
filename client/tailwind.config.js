/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        kaam: {
          orange: "#e07b1a",
          dark: "#1c1917",
        },
      },
      minHeight: {
        touch: "56px",
      },
    },
  },
  plugins: [],
};
