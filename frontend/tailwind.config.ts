import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: "#1B2A4A", light: "#243555", dark: "#111D35" },
        teal: { DEFAULT: "#00A09D", light: "#33B3B1", dark: "#007A78" },
        gold: { DEFAULT: "#C5A44E", light: "#D4B96E" },
        offWhite: "#F7F8FA",
        grayLight: "#E8ECF1",
        grayMid: "#9CA3AF",
        grayDark: "#4B5563",
      },
      fontFamily: {
        heading: ["Montserrat", "sans-serif"],
        body: ["Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
