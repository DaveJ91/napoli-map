/* Napoli 2027 offline service worker.
   Scope: /napoli-map/. Only same-origin GET requests are handled, so Firestore,
   Firebase, map tiles and fonts always go straight to the network. */
const VERSION = "v16-1";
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

const PHOTOS = ["photos/aenigma_escape_room/1.jpg","photos/aenigma_escape_room/2.jpg","photos/aenigma_escape_room/3.jpg","photos/aenigma_escape_room/4.jpg","photos/aenigma_escape_room/5.jpg","photos/antignano/1.jpg","photos/antignano/2.jpg","photos/antignano/3.jpg","photos/attanasio/1.jpg","photos/attanasio/2.jpg","photos/attanasio/3.jpg","photos/avpn/1.jpg","photos/avpn/2.jpg","photos/avpn/3.jpg","photos/banksy_madonna_pistol/1.jpg","photos/banksy_madonna_pistol/2.jpg","photos/banksy_madonna_pistol/3.jpg","photos/belvedere_capodimonte/1.jpg","photos/belvedere_capodimonte/2.jpg","photos/belvedere_capodimonte/3.jpg","photos/belvedere_san_martino/1.jpg","photos/belvedere_san_martino/2.jpg","photos/belvedere_san_martino/3.jpg","photos/belvedere_san_martino/4.jpg","photos/belvedere_san_martino/5.jpg","photos/bilancione/1.jpg","photos/bilancione/2.jpg","photos/bilancione/3.jpg","photos/borgo_marinari/1.jpg","photos/borgo_marinari/2.jpg","photos/borgo_marinari/3.jpg","photos/bottega_ferrigno_1836/1.jpg","photos/bottega_ferrigno_1836/2.jpg","photos/bottega_ferrigno_1836/3.jpg","photos/bottega_ferrigno_1836/4.jpg","photos/bottega_ferrigno_1836/5.jpg","photos/capodimonte/1.jpg","photos/capodimonte/2.jpg","photos/capodimonte/3.jpg","photos/caracale/1.jpg","photos/caracale/2.jpg","photos/caracale/3.jpg","photos/carmela/1.jpg","photos/carmela/2.jpg","photos/carmela/3.jpg","photos/casa_infante/1.jpg","photos/casa_infante/2.jpg","photos/casa_infante/3.jpg","photos/certosa_san_martino_cuciniello/1.jpg","photos/certosa_san_martino_cuciniello/2.jpg","photos/certosa_san_martino_cuciniello/3.jpg","photos/certosa_san_martino_cuciniello/4.jpg","photos/certosa_san_martino_cuciniello/5.jpg","photos/con_mollica/1.jpg","photos/con_mollica/2.jpg","photos/con_mollica/3.jpg","photos/concettina/1.jpg","photos/concettina/2.jpg","photos/concettina/3.jpg","photos/concettina/4.jpg","photos/concettina/5.jpg","photos/corricella/1.jpg","photos/corricella/2.jpg","photos/corricella/3.jpg","photos/damaria/1.jpg","photos/damaria/2.jpg","photos/damaria/3.jpg","photos/dante_descartes/1.jpg","photos/dante_descartes/2.jpg","photos/dante_descartes/3.jpg","photos/diaz/1.jpg","photos/diaz/2.jpg","photos/diaz/3.jpg","photos/elmo/1.jpg","photos/elmo/2.jpg","photos/elmo/3.jpg","photos/elmo/4.jpg","photos/elmo/5.jpg","photos/enoteca_belledonne/1.jpg","photos/enoteca_belledonne/2.jpg","photos/enoteca_belledonne/3.jpg","photos/escape_napoli/1.jpg","photos/escape_napoli/2.jpg","photos/escape_napoli/3.jpg","photos/esterina/1.jpg","photos/esterina/2.jpg","photos/esterina/3.jpg","photos/friggitoria_vomero/1.jpg","photos/friggitoria_vomero/2.jpg","photos/friggitoria_vomero/3.jpg","photos/galleria_borbonica/1.jpg","photos/galleria_borbonica/2.jpg","photos/galleria_borbonica/3.jpg","photos/galleria_umberto/1.jpg","photos/galleria_umberto/2.jpg","photos/galleria_umberto/3.jpg","photos/gay_odin/1.jpg","photos/gay_odin/2.jpg","photos/gay_odin/3.jpg","photos/gran_caffe_gambrinus/1.jpg","photos/gran_caffe_gambrinus/2.jpg","photos/gran_caffe_gambrinus/3.jpg","photos/inkomics_cafe/1.jpg","photos/inkomics_cafe/2.jpg","photos/inkomics_cafe/3.jpg","photos/jamon/1.jpg","photos/jamon/2.jpg","photos/jamon/3.jpg","photos/jorit_san_gennaro/1.jpg","photos/jorit_san_gennaro/2.jpg","photos/jorit_san_gennaro/3.jpg","photos/kalo/1.jpg","photos/kalo/2.jpg","photos/kalo/3.jpg","photos/lego/1.jpg","photos/lego/2.jpg","photos/lego/3.jpg","photos/libreria_berisio/1.jpg","photos/libreria_berisio/2.jpg","photos/libreria_berisio/3.jpg","photos/libreria_io_ci_sto/1.jpg","photos/libreria_io_ci_sto/2.jpg","photos/libreria_io_ci_sto/3.jpg","photos/lungomare_vesuvius_frame/1.jpg","photos/lungomare_vesuvius_frame/2.jpg","photos/lungomare_vesuvius_frame/3.jpg","photos/madre/1.jpg","photos/madre/2.jpg","photos/madre/3.jpg","photos/mappatella_gym/1.jpg","photos/mappatella_gym/2.jpg","photos/mappatella_gym/3.jpg","photos/mappatella_gym/4.jpg","photos/mappatella_gym/5.jpg","photos/maradona/1.jpg","photos/maradona/2.jpg","photos/maradona/3.jpg","photos/marechiaro_finestrella/1.jpg","photos/marechiaro_finestrella/2.jpg","photos/marechiaro_finestrella/3.jpg","photos/marechiaro_finestrella/4.jpg","photos/marechiaro_finestrella/5.jpg","photos/marinella/1.jpg","photos/marinella/2.jpg","photos/marinella/3.jpg","photos/mattonella/1.jpg","photos/mattonella/2.jpg","photos/mattonella/3.jpg","photos/mcfit_napoli_torraca/1.jpg","photos/mcfit_napoli_torraca/2.jpg","photos/mcfit_napoli_torraca/3.jpg","photos/mcfit_napoli_torraca/4.jpg","photos/mcfit_napoli_torraca/5.jpg","photos/mennella/1.jpg","photos/mennella/2.jpg","photos/mennella/3.jpg","photos/mexico/1.jpg","photos/mexico/2.jpg","photos/mexico/3.jpg","photos/mexico/4.jpg","photos/mexico/5.jpg","photos/michele/1.jpg","photos/michele/2.jpg","photos/michele/3.jpg","photos/michele/4.jpg","photos/michele/5.jpg","photos/molo_beverello/1.jpg","photos/molo_beverello/2.jpg","photos/molo_beverello/3.jpg","photos/museo_pietrarsa/1.jpg","photos/museo_pietrarsa/2.jpg","photos/museo_pietrarsa/3.jpg","photos/museo_pietrarsa/4.jpg","photos/museo_pietrarsa/5.jpg","photos/oak_napoli/1.jpg","photos/oak_napoli/2.jpg","photos/oak_napoli/3.jpg","photos/ovo/1.jpg","photos/ovo/2.jpg","photos/ovo/3.jpg","photos/ovo/4.jpg","photos/ovo/5.jpg","photos/palazzo_venezia_garden/1.jpg","photos/palazzo_venezia_garden/2.jpg","photos/palazzo_venezia_garden/3.jpg","photos/pausilya/1.jpg","photos/pausilya/2.jpg","photos/pausilya/3.jpg","photos/perditempo/1.jpg","photos/perditempo/2.jpg","photos/perditempo/3.jpg","photos/perditempo/4.jpg","photos/perditempo/5.jpg","photos/pescheria_azzurra/1.jpg","photos/pescheria_azzurra/2.jpg","photos/pescheria_azzurra/3.jpg","photos/pescheria_azzurra/4.jpg","photos/pescheria_azzurra/5.jpg","photos/piazza_bellini/1.jpg","photos/piazza_bellini/2.jpg","photos/piazza_bellini/3.jpg","photos/piazza_bellini/4.jpg","photos/piazza_bellini/5.jpg","photos/pignasecca/1.jpg","photos/pignasecca/2.jpg","photos/pignasecca/3.jpg","photos/plebiscito/1.jpg","photos/plebiscito/2.jpg","photos/plebiscito/3.jpg","photos/pompeii/1.jpg","photos/pompeii/2.jpg","photos/pompeii/3.jpg","photos/pompeii/4.jpg","photos/pompeii/5.jpg","photos/poppella/1.jpg","photos/poppella/2.jpg","photos/poppella/3.jpg","photos/poppella/4.jpg","photos/poppella/5.jpg","photos/porta_nolana/1.jpg","photos/porta_nolana/2.jpg","photos/porta_nolana/3.jpg","photos/professore/1.jpg","photos/professore/2.jpg","photos/professore/3.jpg","photos/purgatorio_ad_arco/1.jpg","photos/purgatorio_ad_arco/2.jpg","photos/purgatorio_ad_arco/3.jpg","photos/rafele_o_lattaro/1.jpg","photos/rafele_o_lattaro/2.jpg","photos/rafele_o_lattaro/3.jpg","photos/rafele_o_lattaro/4.jpg","photos/rafele_o_lattaro/5.jpg","photos/san_lorenzo_scavi/1.jpg","photos/san_lorenzo_scavi/2.jpg","photos/san_lorenzo_scavi/3.jpg","photos/san_lorenzo_scavi/4.jpg","photos/san_lorenzo_scavi/5.jpg","photos/sanita/1.jpg","photos/sanita/2.jpg","photos/sanita/3.jpg","photos/sanita_luce_mural/1.jpg","photos/sanita_luce_mural/2.jpg","photos/sanita_luce_mural/3.jpg","photos/sansevero/1.jpg","photos/sansevero/2.jpg","photos/sansevero/3.jpg","photos/sansevero/4.jpg","photos/sansevero/5.jpg","photos/sansone/1.jpg","photos/sansone/2.jpg","photos/sansone/3.jpg","photos/sansone/4.jpg","photos/sansone/5.jpg","photos/scalinata_pedamentina/1.jpg","photos/scalinata_pedamentina/2.jpg","photos/scalinata_pedamentina/3.jpg","photos/scaturchio/1.jpg","photos/scaturchio/2.jpg","photos/scaturchio/3.jpg","photos/scaturchio/4.jpg","photos/scaturchio/5.jpg","photos/sorbillo/1.jpg","photos/sorbillo/2.jpg","photos/sorbillo/3.jpg","photos/sorbillo/4.jpg","photos/sorbillo/5.jpg","photos/sotterranea/1.jpg","photos/sotterranea/2.jpg","photos/sotterranea/3.jpg","photos/sotterranea/4.jpg","photos/sotterranea/5.jpg","photos/starita/1.jpg","photos/starita/2.jpg","photos/starita/3.jpg","photos/starita/4.jpg","photos/starita/5.jpg","photos/stufe_nerone/1.jpg","photos/stufe_nerone/2.jpg","photos/stufe_nerone/3.jpg","photos/tandem/1.jpg","photos/tandem/2.jpg","photos/tandem/3.jpg","photos/terme_agnano/1.jpg","photos/terme_agnano/2.jpg","photos/terme_agnano/3.jpg","photos/terrazza_sant_antonio/1.jpg","photos/terrazza_sant_antonio/2.jpg","photos/terrazza_sant_antonio/3.jpg","photos/terrazza_sant_antonio/4.jpg","photos/terrazza_sant_antonio/5.jpg","photos/toledo_station/1.jpg","photos/toledo_station/2.jpg","photos/toledo_station/3.jpg","photos/toledo_station/4.jpg","photos/toledo_station/5.jpg","photos/upnea/1.jpg","photos/upnea/2.jpg","photos/upnea/3.jpg","photos/venti/1.jpg","photos/venti/2.jpg","photos/venti/3.jpg","photos/vesuvius/1.jpg","photos/vesuvius/2.jpg","photos/vesuvius/3.jpg","photos/vesuvius/4.jpg","photos/vesuvius/5.jpg","photos/via_portalba_books/1.jpg","photos/via_portalba_books/2.jpg","photos/via_portalba_books/3.jpg","photos/villa_comunale_lungomare/1.jpg","photos/villa_comunale_lungomare/2.jpg","photos/villa_comunale_lungomare/3.jpg","photos/vineria_bandita/1.jpg","photos/vineria_bandita/2.jpg","photos/vineria_bandita/3.jpg","photos/virgiliano/1.jpg","photos/virgiliano/2.jpg","photos/virgiliano/3.jpg","photos/volver_cafe/1.jpg","photos/volver_cafe/2.jpg","photos/volver_cafe/3.jpg","photos/wine_ammor/1.jpg","photos/wine_ammor/2.jpg","photos/wine_ammor/3.jpg","photos/wine_ammor/4.jpg","photos/wine_ammor/5.jpg"].map((p) => BASE + p);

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
