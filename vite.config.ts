import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Served from https://davej91.github.io/napoli-map/
export default defineConfig({
  base: process.env.VITE_BASE ?? "/napoli-map/",
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1200,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "vendor-maplibre", test: /node_modules\/maplibre-gl/ },
            { name: "vendor-firebase", test: /node_modules\/(firebase|@firebase)/ },
            { name: "vendor-three", test: /node_modules\/three/ },
            { name: "vendor-react", test: /node_modules\/(react|react-dom|scheduler)/ },
          ],
        },
      },
    },
  },
});
