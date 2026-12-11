import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#0B162C",
          900: "#0F1E3D",
          800: "#172A4F",
          700: "#243B67",
        },
        brand: {
          50: "#EEF9FA",
          100: "#D4F0F3",
          500: "#0D9488",
          600: "#0F766E",
          700: "#115E59",
        },
        sand: {
          50: "#FAF9F6",
          100: "#F4F1EA",
          200: "#E8E2D5",
        },
      },
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 3px rgba(15, 30, 61, 0.06), 0 8px 24px rgba(15, 30, 61, 0.04)",
        "card-hover": "0 4px 12px rgba(15, 30, 61, 0.08), 0 16px 32px rgba(15, 30, 61, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
