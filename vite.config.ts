import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Served from https://davej91.github.io/napoli-map/
export default defineConfig({
  base: "/napoli-map/",
  plugins: [react()],
});
