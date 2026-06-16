export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: "#0B0F2A",
        sheild: "#7C3AED",
        coral: "#FF4D6D",
        emerald: "#10B981",
        amber: "#F59E0B",
        glass: "rgba(255,255,255,0.08)",
      },
      animation: {
        "pulse-ring": "pulseRing 1.6s ease-out infinite",
        "bounce-soft": "bounceSoft 2s ease-in-out infinite",
        "glow": "glow 2s ease-in-out infinite",
      },
      keyframes: {
        pulseRing: {
          "0%": { transform: "scale(0.9)", opacity: "0.7" },
          "100%": { transform: "scale(2)", opacity: "0" },
        },
        bounceSoft: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        glow: {
          "0%, 100%": { boxShadow: "0 0 5px #7C3AED" },
          "50%": { boxShadow: "0 0 20px #7C3AED" },
        },
      },
    },
  },
  plugins: [],
};
