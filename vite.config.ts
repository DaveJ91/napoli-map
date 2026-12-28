import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const PHOTO_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

function collectPhotos(publicDir: string): string[] {
  const photosRoot = path.join(publicDir, "photos");
  if (!fs.existsSync(photosRoot)) return [];
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (PHOTO_EXTS.has(path.extname(entry.name).toLowerCase())) {
        out.push(path.relative(publicDir, full).split(path.sep).join("/"));
      }
    }
  };
  walk(photosRoot);
  return out.sort();
}

/**
 * Generates dist/sw.js from public/sw.js at build time with:
 * - Every photo under public/photos/ (no manual list drift)
 * - A deterministic cache VERSION hashed from index.html + the photo manifest
 */
function napoliServiceWorkerManifest(): Plugin {
  let rootDir = process.cwd();
  let outDir = "dist";
  let publicDir = "public";
  return {
    name: "napoli-sw-manifest",
    apply: "build",
    configResolved(cfg) {
      rootDir = cfg.root;
      outDir = cfg.build.outDir;
      publicDir = cfg.publicDir;
    },
    closeBundle() {
      const distDir = path.resolve(rootDir, outDir);
      const swPath = path.join(distDir, "sw.js");
      if (!fs.existsSync(swPath)) return;
      const photos = collectPhotos(publicDir);
      const indexHtmlPath = path.join(distDir, "index.html");
      const indexHtml = fs.existsSync(indexHtmlPath) ? fs.readFileSync(indexHtmlPath, "utf8") : "";
      const hash = crypto
        .createHash("sha256")
        .update(indexHtml)
        .update("\n")
        .update(JSON.stringify(photos))
        .digest("hex")
        .slice(0, 8);
      const version = `v19-${hash}`;
      const raw = fs.readFileSync(swPath, "utf8");
      const next = raw
        .replace(/const VERSION = "[^"]*";\s*\/\/ __SW_VERSION__/, `const VERSION = "${version}";`)
        .replace(/\/\*\s*__SW_PHOTOS__\s*\*\/\s*\[\]/, JSON.stringify(photos));
      fs.writeFileSync(swPath, next, "utf8");
      console.log(`[napoli-sw-manifest] dist/sw.js -> ${version} (${photos.length} photos)`);
    },
  };
}

// Served from https://davej91.github.io/napoli-map/
export default defineConfig({
  base: process.env.VITE_BASE ?? "/napoli-map/",
  plugins: [react(), napoliServiceWorkerManifest()],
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
