import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-dm-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-manrope)", "system-ui", "sans-serif"],
        mono: ["var(--font-space-mono)", "monospace"],
      },
      colors: {
        ocean: {
          50: "#f0f8f7",
          100: "#dcf0ec",
          200: "#bce3dc",
          300: "#8eccbf",
          400: "#58ab9c",
          500: "#369082",
          600: "#277369",
          700: "#225c55",
          800: "#1e4b46",
          900: "#154d63",
          950: "#123c52",
        },
      },
    },
  },
  plugins: [],
};

export default config;
