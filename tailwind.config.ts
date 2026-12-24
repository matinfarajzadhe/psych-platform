import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#172A3A",
        sage: "#789486",
        sand: "#E9E0D2",
        pearl: "#FAF9F6",
        gold: "#B99A62",
      },
      boxShadow: {
        soft: "0 18px 60px rgba(23, 42, 58, 0.08)",
      },
    },
  },
  plugins: [],
};
export default config;
