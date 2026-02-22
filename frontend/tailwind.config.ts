import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // OLEA brand — dark burgundy/brown + crimson red
        navy: { DEFAULT: "#3D1F1F", light: "#4E2D2D", dark: "#2A1515" },
        teal: { DEFAULT: "#C8102E", light: "#D93A4F", dark: "#A00D24" },
        gold: { DEFAULT: "#C5A44E", light: "#D4B96E" },
        offWhite: "#FAFAFA",
        grayLight: "#F0F0F0",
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
