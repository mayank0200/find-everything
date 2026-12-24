import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "var(--brand)",
          dark: "var(--brand-dark)",
          soft: "var(--brand-soft)",
          border: "var(--brand-border)",
        },
        ink: {
          DEFAULT: "var(--ink)",
          muted: "var(--ink-muted)",
        },
        surface: {
          DEFAULT: "var(--surface)",
          subtle: "var(--surface-subtle)",
          border: "var(--surface-border)",
        },
        success: "#16A34A",
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "Plus Jakarta Sans", "Inter", "sans-serif"],
      },
      borderRadius: {
        card: "20px",
      },
      boxShadow: {
        soft: "0 4px 20px rgba(17, 17, 17, 0.05)",
        card: "0 10px 30px rgba(17, 17, 17, 0.07)",
        float: "0 18px 48px rgba(17, 17, 17, 0.12)",
        red: "0 8px 24px rgba(255, 48, 56, 0.28)",
      },
    },
  },
  plugins: [],
};

export default config;
