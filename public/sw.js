/* Napoli 2027 offline service worker.
   Scope: /napoli-map/. Only same-origin GET requests are handled, so Firestore,
   Firebase, map tiles and fonts always go straight to the network. */
const VERSION = "v19-dev"; // __SW_VERSION__
const BASE = new URL(self.registration.scope).pathname; // "/napoli-map/"
const SHELL_CACHE = "napoli-shell-" + VERSION;
const ASSET_CACHE = "napoli-assets-" + VERSION;
const PHOTO_CACHE = "napoli-photos-" + VERSION;
const KEEP = [SHELL_CACHE, ASSET_CACHE, PHOTO_CACHE];

const SHELL_FILES = [
  "",
  "index.html",
  "manifest.webmanifest",
  "favicon.svg",
  "buildings-overview.json",
  "avatars/couple.jpg",
  "avatars/david.jpg",
  "avatars/ale.jpg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/apple-touch-icon.png",
].map((p) => BASE + p);

// Populated automatically from public/photos/ at build time by napoli-sw-manifest in vite.config.ts.
const PHOTOS = /* __SW_PHOTOS__ */ [].map((p) => BASE + p);

function sameOriginAsset(url) {
  return url.origin === self.location.origin && url.pathname.startsWith(BASE);
}

async function cacheHashedAssets(cache, html) {
  const found = new Set();
  for (const m of html.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]+)"/g)) found.add(new URL(m[1], self.location.origin).href);
  // The MapLibre worker is referenced from inside the main bundle, not from the HTML.
  for (const href of [...found]) {
    if (!href.endsWith(".js")) continue;
    try {
      const res = await fetch(href);
      if (!res.ok) continue;
      const text = await res.clone().text();
      await cache.put(href, res);
      for (const m of text.matchAll(/["'`]([^"'`]*assets\/[A-Za-z0-9_.-]+\.(?:js|css|woff2?))["'`]/g)) {
        found.add(new URL(m[1], href).href);
      }
      for (const m of text.matchAll(/["'`](\.?\/?[A-Za-z0-9_-]*maplibre-gl-worker[A-Za-z0-9_-]*\.js)["'`]/g)) {
        found.add(new URL(m[1].replace(/^\.\//, ""), href).href);
      }
    } catch {
      /* offline during install: runtime caching fills in later */
    }
  }
  for (const href of found) {
    try {
      if (!(await cache.match(href, { ignoreVary: true }))) {
        const res = await fetch(href);
        if (res.ok) await cache.put(href, res);
      }
    } catch {
      /* ignore */
    }
  }
}

async function precacheShell() {
  const shell = await caches.open(SHELL_CACHE);
  await Promise.all(
    SHELL_FILES.map(async (u) => {
      try {
        const res = await fetch(u, { cache: "reload" });
        if (res.ok) await shell.put(u, res);
      } catch {
        /* ignore */
      }
    }),
  );
  const assets = await caches.open(ASSET_CACHE);
  try {
    const res = await fetch(BASE + "index.html", { cache: "reload" });
    if (res.ok) {
      const html = await res.clone().text();
      await shell.put(BASE + "index.html", res.clone());
      await shell.put(BASE, res);
      await cacheHashedAssets(assets, html);
    }
  } catch {
    /* ignore */
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(precacheShell().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirstNavigation(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const res = await fetch(request, { cache: "no-store" });
    const ct = res.headers.get("content-type") || "";
    if (res && res.status === 200 && ct.includes("text/html")) {
      await cache.put(BASE, res.clone());
      await cache.put(BASE + "index.html", res.clone());
      const html = await res.clone().text();
      cacheHashedAssets(await caches.open(ASSET_CACHE), html).catch(() => undefined);
    }
    if (res && res.ok) return res;
  } catch {
    /* offline: fall back to cached shell */
  }
  const key = request.mode === "navigate" ? BASE : request;
  const cached = (await cache.match(key, { ignoreVary: true })) || (await cache.match(BASE + "index.html", { ignoreVary: true }));
  return cached || new Response("Offline", { status: 503, statusText: "Offline" });
}

function isValidAssetResponse(url, res) {
  if (!res || res.status !== 200) return false;
  const ct = (res.headers.get("content-type") || "").toLowerCase();
  if (url.pathname.endsWith(".js") || url.pathname.endsWith(".mjs")) {
    return ct.includes("javascript") && !ct.includes("text/html");
  }
  if (url.pathname.endsWith(".css")) {
    return ct.includes("text/css") && !ct.includes("text/html");
  }
  return !ct.includes("text/html");
}

async function cacheFirst(request, cacheName, validateMime = false) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request, { ignoreSearch: true, ignoreVary: true });
  if (cached) return cached;
  const res = await fetch(request);
  const url = new URL(request.url);
  if (res && res.status === 200 && (!validateMime || isValidAssetResponse(url, res))) {
    cache.put(request, res.clone()).catch(() => undefined);
  }
  return res;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  // Never touch cross-origin traffic (Firestore, Firebase, tiles, fonts).
  if (!sameOriginAsset(url)) return;

  const path = url.pathname;
  const acceptsHtml = (request.headers.get("accept") || "").includes("text/html");
  if (request.mode === "navigate" || path === BASE || path === BASE + "index.html" || acceptsHtml) {
    event.respondWith(networkFirstNavigation(request));
    return;
  }
  if (path.startsWith(BASE + "photos/")) {
    event.respondWith(cacheFirst(request, PHOTO_CACHE));
    return;
  }
  if (
    path.startsWith(BASE + "assets/") ||
    path.startsWith(BASE + "avatars/") ||
    path.startsWith(BASE + "icons/") ||
    path === BASE + "buildings-overview.json" ||
    path === BASE + "favicon.svg" ||
    path === BASE + "manifest.webmanifest"
  ) {
    const isHashed = path.startsWith(BASE + "assets/");
    event.respondWith(cacheFirst(request, isHashed ? ASSET_CACHE : SHELL_CACHE, isHashed));
  }
});

let warming = null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function warmPhotos() {
  const cache = await caches.open(PHOTO_CACHE);
  let cached = 0;
  const missing = [];
  for (const p of PHOTOS) {
    if (await cache.match(p, { ignoreVary: true })) cached++;
    else missing.push(p);
  }
  // Small batches with a pause between them so the map keeps its frame budget.
  const BATCH = 3;
  for (let i = 0; i < missing.length; i += BATCH) {
    await Promise.all(
      missing.slice(i, i + BATCH).map(async (p) => {
        try {
          const res = await fetch(p, { cache: "no-cache" });
          if (res.ok) {
            await cache.put(p, res);
            cached++;
          }
        } catch {
          /* offline: try again next time the app opens */
        }
      }),
    );
    await sleep(180);
  }
  return { cached, total: PHOTOS.length };
}

async function photoStatus() {
  const cache = await caches.open(PHOTO_CACHE);
  let cached = 0;
  for (const p of PHOTOS) if (await cache.match(p, { ignoreVary: true })) cached++;
  return { cached, total: PHOTOS.length };
}

self.addEventListener("message", (event) => {
  const data = event.data || {};
  const reply = (msg) => {
    if (event.source && "postMessage" in event.source) event.source.postMessage(msg);
  };
  if (data.type === "WARM_PHOTOS") {
    if (!warming) warming = warmPhotos().finally(() => (warming = null));
    event.waitUntil(warming.then((s) => reply({ type: "PHOTOS_STATUS", ...s })));
  } else if (data.type === "PHOTOS_STATUS") {
    event.waitUntil(photoStatus().then((s) => reply({ type: "PHOTOS_STATUS", ...s })));
  }
});
