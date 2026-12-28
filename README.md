# Napoli 3D trip map

A street-accurate 3D map of Napoli for David and Alejandra's trip, Friday 15 to Monday 18 January 2027 (Dublin to Naples).

Live site: https://davej91.github.io/napoli-map/

## What it does

- Real 3D vector map of Napoli (MapLibre GL JS) with extruded buildings, tilt, rotate and zoom.
- 19 verified spots: 5 coffee, 5 eats, 4 starter pizzerias and 5 sights, each pinned at its geocoded OpenStreetMap position.
- Category filters (All, Pizza, Coffee, Eats, Sights) and neighbourhood jumps (All Napoli, Centro Storico, Quartieri Spagnoli, Waterfront, Vomero).
- Tap a copper pin to open its card: address, tip, opening-day caveat, a "Mark Visited" stamp saved in the browser, and a one-tap Google Maps link.
- Spot directory with stamped progress, plus an "Opening days" view for Fri 15 to Mon 18 Jan.
- Live location dot on mobile (needs location permission over HTTPS).

## Stack

Vite, React, TypeScript, MapLibre GL JS and lucide-react. Map tiles, glyphs and styles come from [OpenFreeMap](https://openfreemap.org) (OpenStreetMap data), with no API key.

## Develop

```bash
npm install
npm run dev
```

The dev server and build use the base path `/napoli-map/`, so open http://localhost:5173/napoli-map/.

```bash
npm run build    # type-check and build to dist/
npm run preview  # serve dist/ locally
```

## Deploy

Pushing to `main` builds the site and publishes `dist/` to GitHub Pages through `.github/workflows/deploy.yml`. In the repository settings, set Pages source to "GitHub Actions".

## Data

Spot names, addresses, tips, opening-day caveats and coordinates come from the verified trip research of 28 December 2026. Please do not change coordinates or caveats without re-checking the source.
