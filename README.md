# Sogni di Napoli

[![CI](https://github.com/DaveJ91/napoli-map/actions/workflows/ci.yml/badge.svg)](https://github.com/DaveJ91/napoli-map/actions/workflows/ci.yml)
[![Deploy to GitHub Pages](https://github.com/DaveJ91/napoli-map/actions/workflows/deploy.yml/badge.svg)](https://github.com/DaveJ91/napoli-map/actions/workflows/deploy.yml)

A street-accurate 3D map, live opening-hours companion, and offline PWA guide to Naples for Friday 15 to Monday 18 January 2027.

### Live Deployments

- **Full App:** https://davej91.github.io/napoli-map/
- **Read-Only Guest Mode** (no personal names or write controls): https://davej91.github.io/napoli-map/?guest=1

---

## Features

- **3D Vector Map & Terrain:** MapLibre GL JS with extruded 3D buildings, DEM elevation terrain, Three.js architectural hero storefronts, tilt/rotate/compass controls, and Morning / Golden / Evening lighting moods.
- **89 Verified Spots across 9 Categories:** 37 Sights, 11 Eats, 9 Coffee, 9 Wine, 6 Pizza, 6 Viewpoints, 4 Gelato, 4 Markets, and 3 Spas, all pinned at verified OpenStreetMap coordinates.
- **On-the-Ground Companion:**
  - Live **Europe/Rome opening status** badges (`Open`, `Closes soon`, `Closed`) with past-midnight spillover handling and closure warnings.
  - **Right Now** smart picker ranking the top 3 open spots nearby (boosts indoor picks in Rainy Mode).
  - **Rainy Mode** (auto-swaps Vesuvius for Napoli Sotterranea + highlights indoor spots) and **Procida Detour** (sunny-Sunday ferry route).
  - Live **Open-Meteo** Naples weather and live GPS distance / walking time.
- **Signature Menus & Nutrition:** 23 curated menus (124 dishes) with protein estimates, one-tap `+ Log`, and a 140g daily protein tracker.
- **Trip Journal & Couple Features:** Blind 1 to 10 taste tests with Napoli Champions leaderboard, Polaroid memory stamps, 17 quests & fitness challenges, Garmin GPX walked trail overlay, Garmin Vitality check-in (with optional device-local Grok Vision screenshot extraction), Bookings tracker, spontaneous custom pins, The Napoli Cipher (`VESUVI-US`), and a downloadable Napoli Wrapped keepsake card.
- **Pocket Guides:** Italian Ordering Guide with offline Web Speech pronunciation, Neapolitan menu decoder, Logistics & Shows guides, 3 scenic running routes, 8 guided tours, and 7 opt-in Naples Story Pins.
- **Offline-First PWA:** Service worker auto-generated at build time with a content-hashed cache version and all 327 spot photos.
- **Read-Only Guest Mode (`?guest=1`):** Zero personal names, no write actions, and skips loading the sync backend bundle entirely.

---

## Architecture

```text
src/
  App.tsx                  Map lifecycle & top-level orchestration
  hooks/
    useTripSync.ts         Lazy-loaded Supabase Postgres + Realtime + Storage sync + local cache
    useDeviceServices.ts   Open-Meteo weather, online/SW status, Rome clock, toasts
  map/
    routeOverlay.ts        Cached 60fps SVG route overlay, framing & atmosphere helpers
  components/              Modular HUD, cards, and drawer (TopBar, MapControls, SpotCard, ExploreDrawer...)
  styles/                  5 cascade-ordered stylesheets (base, couple, bookings-pass6, layout-guides, game-features)
  __tests__/               Vitest unit tests (openingHours, coupleFeatures, vitals, bookings & cipher)
  supabase.ts              Supabase client (publishable key) + trip-photos Storage helpers
  spots.ts                 89 verified spots + O(1) SPOT_BY_ID lookup map
  openingHours.ts          Europe/Rome live hours evaluator & Right Now picker
  heroStorefronts.ts       Lazy-loaded Three.js 3D architectural landmark layer
supabase/
  migrations/              Version-controlled Postgres schema, RLS policies, Realtime & Storage setup
```

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, MapLibre GL JS, Three.js (lazy-loaded), Lucide icons
- **Map Data:** [OpenFreeMap](https://openfreemap.org) vector tiles (OpenStreetMap, no API key required) and Open-Meteo weather
- **Backend (100% Free Tier):** [Supabase](https://supabase.com) Postgres (8 normalized tables with `CHECK` constraints & RLS), single multiplexed Realtime WebSocket channel for 2-phone live sync, and Storage (`trip-photos` bucket for Polaroids & custom pins). Dynamically imported so Guest Mode (`?guest=1`) downloads zero backend JS.
- **Quality & Testing:** Oxlint, ESLint, TypeScript (`tsc -b`), Vitest, and custom copy/font guardrails

---

## Local Development

```bash
npm ci
npm run dev
```

The dev server uses the `/napoli-map/` base path, so open http://localhost:5173/napoli-map/ (or http://localhost:5173/napoli-map/?guest=1 for Guest Mode).

### Scripts

```bash
npm run dev       # Start local dev server
npm run lint      # Oxlint + ESLint (zero warnings enforced)
npm test          # Run Vitest unit test suite
npm run build     # Typecheck (tsc -b) + Vite production build + SW manifest generation
npm run check     # Run full CI gate locally (lint, tsc, test, build, guardrails)
npm run preview   # Preview production build locally
```

---

## CI/CD Pipeline

- **CI (`.github/workflows/ci.yml`):** Runs on every pull request and push to `main` (Oxlint + ESLint with zero warnings, `tsc -b`, Vitest, Vite build, and `scripts/check-guardrails.mjs`).
- **Deploy (`.github/workflows/deploy.yml`):** Automatically runs the full verification suite and deploys `dist/` to GitHub Pages on every merge to `main` (and supports manual triggers via `workflow_dispatch`).
- **Supabase Keep-Alive (`.github/workflows/supabase-keepalive.yml`):** Lightweight read-only REST ping twice a week so the Supabase Free project stays warm without auto-pausing.

### Optional Supabase Environment Overrides

To point a fork or preview build at your own Supabase project, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` at build time and apply the SQL migration in `supabase/migrations/`.

## Data Integrity

Spot names, addresses, tips, opening-day caveats, and coordinates come from verified trip research (28 December 2026). Do not alter coordinates or opening caveats without re-verifying the source.
