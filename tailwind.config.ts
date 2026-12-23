import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "monospace"],
      },
      colors: {
        nf: {
          navy: "#080B1F",
          blue: "#2563EB",
          purple: "#7C3AED",
          cyan: "#06B6D4",
          violet: "#A855F7",
        },
        rail: {
          DEFAULT: "#080B1F",
          hover: "#121738",
          active: "#1A2250",
          border: "rgba(148, 163, 184, 0.14)",
        },
        brand: {
          50: "#EEF2FF",
          100: "#E0E7FF",
          200: "#C7D2FE",
          500: "#2563EB",
          600: "#7C3AED",
          700: "#6D28D9",
        },
      },
      boxShadow: {
        card: "0 2px 12px -4px rgba(8, 11, 31, 0.08), 0 1px 3px 0 rgba(37, 99, 235, 0.05)",
        elevated: "0 18px 45px -16px rgba(8, 11, 31, 0.22), 0 6px 18px -6px rgba(124, 58, 237, 0.12)",
        glow: "0 0 0 1px rgba(6, 182, 212, 0.28), 0 12px 32px -10px rgba(37, 99, 235, 0.35)",
        "glow-lg": "0 24px 64px -18px rgba(124, 58, 237, 0.42), 0 0 0 1px rgba(168, 85, 247, 0.18)",
        "glow-cyan": "0 16px 40px -14px rgba(6, 182, 212, 0.36)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "pulse-dot": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.45", transform: "scale(0.85)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
        "float-slow": {
          "0%, 100%": { transform: "translate3d(0px, 0px, 0) scale(1)" },
          "33%": { transform: "translate3d(30px, -22px, 0) scale(1.06)" },
          "66%": { transform: "translate3d(-22px, 18px, 0) scale(0.95)" },
        },
        "float-reverse": {
          "0%, 100%": { transform: "translate3d(0px, 0px, 0) scale(1)" },
          "33%": { transform: "translate3d(-28px, 20px, 0) scale(1.05)" },
          "66%": { transform: "translate3d(24px, -16px, 0) scale(0.96)" },
        },
        "gradient-pan": {
          "0%, 100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "scale-in": {
          "0%": { opacity: "0", transform: "scale(0.95)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.45s cubic-bezier(0.16, 1, 0.3, 1) both",
        "fade-in": "fade-in 0.5s ease-out both",
        "pulse-dot": "pulse-dot 1.8s ease-in-out infinite",
        float: "float 5.5s ease-in-out infinite",
        "float-slow": "float-slow 16s ease-in-out infinite",
        "float-reverse": "float-reverse 19s ease-in-out infinite",
        "gradient-pan": "gradient-pan 14s ease-in-out infinite",
        shimmer: "shimmer 3.8s linear infinite",
        "scale-in": "scale-in 0.4s cubic-bezier(0.16, 1, 0.3, 1) both",
      },
    },
  },
  plugins: [],
};

export default config;
