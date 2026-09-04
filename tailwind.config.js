/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#9C4A22", // Terracotta ember
          pressed: "#7F3B1B",
          "on-dark": "#D97A54",
          soft: "#FDF4EE",
        },
        ink: {
          DEFAULT: "#201A17",
          muted: "#544B41",
          subtle: "#7C7264",
        },
        "on-primary": "#FDFBF7",
        "on-dark": "#FDFBF7",
        canvas: {
          night: "#141110", // Warm charcoal for cinematic track
          "night-elevated": "#1C1815",
          light: "#FCFBF9", // Warm rice-paper for transactional track
          cream: "#F7F4EE",
          surface: "#F1EDE4",
          "surface-dark": "#262019",
          border: "#E5DFD3",
          "border-dark": "#2E2824",
        },
        shade: {
          30: "#E4DFD5",
          40: "#C7BFB2",
          50: "#A79B8C",
          60: "#7C7264",
          70: "#544B41",
        },
        sage: {
          DEFAULT: "#6B7C62",
          10: "#DDE2D6",
          soft: "#EEF2EB",
        },
        sand: {
          10: "#EDE6DA",
        },
      },
      fontFamily: {
        serif: ["var(--font-fraunces)", "Fraunces", "Georgia", "serif"],
        sans: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
      },
      borderRadius: {
        pill: "9999px",
      },
    },
  },
  plugins: [],
};
