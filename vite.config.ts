import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Served from https://davej91.github.io/napoli-map/
export default defineConfig({
  // GitHub Pages serves /napoli-map/; Netlify builds at root with VITE_BASE=/
  base: process.env.VITE_BASE ?? "/napoli-map/",
  plugins: [react()],
});
