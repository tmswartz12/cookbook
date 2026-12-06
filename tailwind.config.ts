import type { Config } from "tailwindcss";

/**
 * Corner Deli theme: a neighborhood sandwich-shop poster. Bold condensed
 * display type, mustard / tomato / tile blue, chunky ink outlines and hard
 * offset ("sticker") shadows. Anton is for titles and numbers only; anything
 * you read while cooking is set in Archivo.
 */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bun: "#FFF4D4", // page background (butcher-paper yellow)
        paper: "#FFFFFF", // cards / surfaces
        ink: "#141414", // text, headings, outlines
        tomato: "#E63B2E", // primary actions, header, make-again
        mustard: "#F2B705", // highlights, stars, active states
        tile: "#1F5FBF", // links, secondary accent
        muted: "#5E584C", // secondary text (AA on bun and paper)
        line: "#EADFBF", // soft dividers, placeholders
      },
      fontFamily: {
        display: ['"Anton"', "Impact", '"Arial Narrow"', "sans-serif"],
        body: ['"Archivo"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        "sticker-sm": "2px 2px 0 0 #141414",
        sticker: "4px 4px 0 0 #141414",
        "sticker-lg": "6px 6px 0 0 #141414",
        lift: "0 10px 30px rgba(20, 20, 20, 0.25)",
      },
      borderRadius: {
        card: "18px",
      },
    },
  },
  plugins: [],
} satisfies Config;
