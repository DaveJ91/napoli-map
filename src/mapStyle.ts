import type { StyleSpecification, ExpressionSpecification, SkySpecification } from "maplibre-gl";

// Driftwood / Warm Oak / Sea-Glass Teal map style over OpenFreeMap's free
// OpenStreetMap vector tiles (no API key). Golden-hour variant: dense 3D
// buildings with architectural colour variation, cobbled lanes, stone piazzas,
// sage parks and a layered shoreline.
export const TILE_SOURCE_URL = "https://tiles.openfreemap.org/planet";
export const OVERVIEW_BUILDINGS_URL = import.meta.env.BASE_URL + "buildings-overview.json";

const P = {
  driftwood: "#EADFCC",
  driftwoodDeep: "#D8C8B4",
  oakLight: "#C8A986",
  oak: "#B48D64",
  oakDeep: "#9E774F",
  teal: "#28646B",
  tealDeep: "#1B484C",
  tealLight: "#4A8B8F",
  tealShallow: "#6FA6A4",
  copper: "#C76E3B",
  parchment: "#F6F0E4",
  parchmentLight: "#FBF7F0",
  ink: "#3B2618",
  inkSoft: "#5C4332",
};

const nameField: ExpressionSpecification = ["coalesce", ["get", "name:latin"], ["get", "name"]];
const lineGeom: ExpressionSpecification = ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false];
const polyGeom: ExpressionSpecification = ["match", ["geometry-type"], ["Polygon", "MultiPolygon"], true, false];

// Height used for extrusion. OpenFreeMap carries render_height from z14; the
// merged z13 footprints have none, so fall back to a warm mid-rise height and
// vary it slightly by footprint id so blocks are not all identical.
const heightOf: ExpressionSpecification = [
  "case",
  ["all", ["has", "render_height"], [">", ["to-number", ["get", "render_height"]], 0]],
  ["to-number", ["get", "render_height"]],
  ["+", 13, ["*", 5, ["%", ["coalesce", ["id"], 0], 3]]],
];

// Stable pseudo-random value in 0..3 per building, from its id or height.
const variant: ExpressionSpecification = [
  "%",
  ["+", ["coalesce", ["id"], 0], ["round", ["*", 7, ["coalesce", ["to-number", ["get", "render_height"]], 0]]]],
  4,
];

function palette(colors: [string, string, string, string]): ExpressionSpecification {
  return ["match", variant, 0, colors[0], 1, colors[1], 2, colors[2], colors[3]];
}

// Overview footprints: real height where OSM has it, otherwise a varied mid-rise
// height keyed on the feature id so neighbouring blocks differ.
const overviewHeight: ExpressionSpecification = [
  "case",
  ["has", "h"],
  ["get", "h"],
  ["+", 11, ["*", 2.5, ["%", ["coalesce", ["id"], 0], 5]]],
];
const overviewVariant: ExpressionSpecification = ["%", ["+", ["coalesce", ["id"], 0], ["round", ["*", 3, overviewHeight]]], 4];
function overviewPalette(colors: [string, string, string, string]): ExpressionSpecification {
  return ["match", overviewVariant, 0, colors[0], 1, colors[1], 2, colors[2], colors[3]];
}
const overviewColor: ExpressionSpecification = [
  "step",
  overviewHeight,
  overviewPalette(["#DCC39E", "#D6B58A", "#CFA877", "#D9BC93"]),
  9,
  overviewPalette(["#D2B088", "#C9A276", "#D8B183", "#C49A6E"]),
  16,
  overviewPalette(["#C39A6C", "#B98A5E", "#C8916A", "#BE9468"]),
  24,
  overviewPalette(["#B0855A", "#A87A52", "#B27C55", "#A6724C"]),
  36,
  overviewPalette(["#9E774F", "#976A47", "#A06E4A", "#8F6644"]),
];

// Architectural palette by height band: low blocks lean limestone and ochre,
// mid-rise warm oak, taller blocks deeper sienna and weathered oak.
const buildingColor: ExpressionSpecification = [
  "step",
  heightOf,
  palette(["#DCC39E", "#D6B58A", "#CFA877", "#D9BC93"]),
  9,
  palette(["#D2B088", "#C9A276", "#D8B183", "#C49A6E"]),
  16,
  palette(["#C39A6C", "#B98A5E", "#C8916A", "#BE9468"]),
  24,
  palette(["#B0855A", "#A87A52", "#B27C55", "#A6724C"]),
  36,
  palette(["#9E774F", "#976A47", "#A06E4A", "#8F6644"]),
];

export const GOLDEN_SKY: SkySpecification = {
  "sky-color": "#7EAAC4",
  "sky-horizon-blend": 0.65,
  "horizon-color": "#F5CFA0",
  "horizon-fog-blend": 0.72,
  "fog-color": "#EFE1C8",
  "fog-ground-blend": 0.6,
};

export const napoliStyle: StyleSpecification = {
  version: 8,
  transition: { duration: 480, delay: 0 },
  name: "Napoli Golden Hour",
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: {
    "naples-dem": {
      type: "raster-dem",
      tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
      encoding: "terrarium",
      tileSize: 256,
      maxzoom: 13,
    },
    "naples-hillshade-dem": {
      type: "raster-dem",
      tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
      encoding: "terrarium",
      tileSize: 256,
      maxzoom: 13,
    },
    openmaptiles: {
      type: "vector",
      url: TILE_SOURCE_URL,
      attribution:
        '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank">&copy; OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>',
    },
  },
  // Warm Mediterranean horizon haze blending sky into the Bay of Naples and Vesuvius.
  sky: GOLDEN_SKY,
  // Low afternoon sun from the west-south-west, warm amber tint for sculpted relief.
  light: { anchor: "map", color: "#FFD9A6", intensity: 0.54, position: [1.15, 242, 26] },
  layers: [
    { id: "background", type: "background", paint: { "background-color": P.driftwood } },

    // Greens: soft sage-olive with gentle warmth
    {
      id: "landcover-wood",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "landcover",
      filter: ["==", ["get", "class"], "wood"],
      paint: { "fill-color": "#B9BE8E", "fill-opacity": 0.75 },
    },
    {
      id: "landcover-green",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "landcover",
      filter: ["==", ["get", "class"], "grass"],
      paint: {
        "fill-color": ["match", ["get", "subclass"], ["garden", "park"], "#C3C79A", "#C9CBA2"],
        "fill-opacity": 0.8,
      },
    },
    {
      id: "park",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "park",
      paint: { "fill-color": "#C1C698", "fill-opacity": 0.8 },
    },
    {
      id: "park-edge",
      type: "line",
      source: "openmaptiles",
      "source-layer": "park",
      paint: { "line-color": "#A8AE7E", "line-width": 0.8, "line-opacity": 0.6 },
    },
    {
      id: "landuse-built",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "landuse",
      filter: ["match", ["get", "class"], ["residential", "commercial", "industrial", "retail"], true, false],
      paint: { "fill-color": "#E5D7C2", "fill-opacity": 0.55 },
    },
    {
      id: "landuse-grounds",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "landuse",
      filter: ["match", ["get", "class"], ["university", "school", "hospital", "cemetery"], true, false],
      paint: { "fill-color": "#E3D6BE", "fill-opacity": 0.5 },
    },
    {
      id: "landcover-sand",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "landcover",
      filter: ["==", ["get", "class"], "sand"],
      paint: { "fill-color": "#EAD5A8" },
    },

    // Sea: deep Tyrrhenian teal with multi-band coastal shelf and shallow-water glow
    {
      id: "water",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "water",
      filter: ["!=", ["get", "brunnel"], "tunnel"],
      paint: { "fill-color": P.teal },
    },
    {
      id: "shore-deep-band",
      type: "line",
      source: "openmaptiles",
      "source-layer": "water",
      filter: ["!=", ["get", "brunnel"], "tunnel"],
      paint: {
        "line-color": "#3B7E84",
        "line-opacity": 0.28,
        "line-blur": 14,
        "line-width": ["interpolate", ["linear"], ["zoom"], 9, 18, 13, 46, 17, 96],
      },
    },
    {
      id: "shore-shallow-wide",
      type: "line",
      source: "openmaptiles",
      "source-layer": "water",
      filter: ["!=", ["get", "brunnel"], "tunnel"],
      paint: {
        "line-color": P.tealShallow,
        "line-opacity": 0.24,
        "line-blur": 6,
        "line-width": ["interpolate", ["linear"], ["zoom"], 10, 10, 14, 26, 18, 60],
      },
    },
    {
      id: "shore-shallow",
      type: "line",
      source: "openmaptiles",
      "source-layer": "water",
      filter: ["!=", ["get", "brunnel"], "tunnel"],
      paint: {
        "line-color": "#93C2BA",
        "line-opacity": 0.4,
        "line-blur": 2,
        "line-width": ["interpolate", ["linear"], ["zoom"], 10, 3, 14, 8, 18, 20],
      },
    },
    {
      id: "shore-edge",
      type: "line",
      source: "openmaptiles",
      "source-layer": "water",
      filter: ["!=", ["get", "brunnel"], "tunnel"],
      paint: {
        "line-color": "#EADBC0",
        "line-opacity": 0.78,
        "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.7, 16, 1.8],
      },
    },
    {
      id: "waterway",
      type: "line",
      source: "openmaptiles",
      "source-layer": "waterway",
      paint: { "line-color": P.tealLight, "line-width": 1 },
    },
    {
      id: "pier",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "transportation",
      filter: ["all", polyGeom, ["==", ["get", "class"], "pier"]],
      paint: { "fill-color": "#DFD0B7" },
    },
    {
      id: "pier-outline",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      filter: ["all", polyGeom, ["==", ["get", "class"], "pier"]],
      paint: {
        "line-color": "#A68E70",
        "line-opacity": 0.85,
        "line-width": ["interpolate", ["linear"], ["zoom"], 12, 0.7, 16, 1.8],
      },
    },
    {
      id: "pier-line",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      filter: ["all", lineGeom, ["==", ["get", "class"], "pier"]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#DFD0B7",
        "line-width": ["interpolate", ["linear"], ["zoom"], 12, 1.2, 16, 3.6],
      },
    },

    // Piazzas, pedestrian plazas and courtyards in warm sunlit stone
    {
      id: "piazza",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 12,
      filter: ["all", polyGeom, ["==", ["get", "class"], "path"], ["==", ["get", "subclass"], "pedestrian"]],
      paint: { "fill-color": "#F1E4CC", "fill-opacity": 0.95 },
    },
    {
      id: "piazza-edge",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 13,
      filter: ["all", polyGeom, ["==", ["get", "class"], "path"], ["==", ["get", "subclass"], "pedestrian"]],
      paint: { "line-color": "#D3BE9C", "line-width": 0.8, "line-opacity": 0.8 },
    },

    // Alleys, lanes, footpaths and steps: warm cobblestone with subtle casing
    {
      id: "lane-casing",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 13,
      filter: ["all", lineGeom, ["==", ["get", "class"], "path"]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#D9C5A4",
        "line-opacity": 0.85,
        "line-width": ["interpolate", ["exponential", 1.3], ["zoom"], 13, 1.2, 15, 3, 18, 9],
      },
    },
    {
      id: "lane-footway",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 13,
      filter: ["all", lineGeom, ["==", ["get", "class"], "path"], ["!=", ["get", "subclass"], "steps"]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#F8F0E0",
        "line-width": ["interpolate", ["exponential", 1.3], ["zoom"], 13, 0.6, 15, 1.8, 18, 6],
      },
    },
    {
      id: "lane-steps",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 14,
      filter: ["all", lineGeom, ["==", ["get", "class"], "path"], ["==", ["get", "subclass"], "steps"]],
      paint: {
        "line-color": "#EFE1C8",
        "line-width": ["interpolate", ["exponential", 1.3], ["zoom"], 14, 1.2, 18, 6],
        "line-dasharray": [0.6, 0.5],
      },
    },

    // Roads: soft casing then parchment fill
    {
      id: "road-casing",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 11,
      filter: [
        "all",
        lineGeom,
        ["match", ["get", "class"], ["minor", "service", "secondary", "tertiary", "primary", "trunk", "motorway"], true, false],
      ],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#D2BEA0",
        "line-width": ["interpolate", ["exponential", 1.3], ["zoom"], 11, 1.2, 14, 4.2, 18, 22],
      },
    },
    {
      id: "road-minor",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 12,
      filter: ["all", lineGeom, ["match", ["get", "class"], ["minor", "service"], true, false]],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#FBF5E9",
        "line-width": ["interpolate", ["exponential", 1.3], ["zoom"], 12, 0.4, 14, 2.6, 18, 17],
      },
    },
    {
      id: "road-major",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 9,
      filter: [
        "all",
        lineGeom,
        ["match", ["get", "class"], ["secondary", "tertiary", "primary", "trunk", "motorway"], true, false],
      ],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#FFFBF2",
        "line-width": ["interpolate", ["exponential", 1.3], ["zoom"], 9, 0.6, 14, 3.8, 18, 20],
      },
    },
    {
      id: "rail",
      type: "line",
      source: "openmaptiles",
      "source-layer": "transportation",
      minzoom: 12,
      filter: ["all", lineGeom, ["==", ["get", "class"], "rail"]],
      paint: {
        "line-color": "#B9A58A",
        "line-width": ["interpolate", ["linear"], ["zoom"], 12, 0.6, 18, 3],
        "line-dasharray": [3, 2],
      },
    },

    // 3D buildings from z14: individual buildings with OpenFreeMap render_height.
    {
      id: "naples-hillshade",
      type: "hillshade",
      source: "naples-hillshade-dem",
      paint: {
        "hillshade-illumination-anchor": "viewport",
        "hillshade-highlight-color": "#FFF8EE",
        "hillshade-shadow-color": "#8A6343",
        "hillshade-accent-color": "#B87E52",
        "hillshade-exaggeration": 0.25,
      },
    },
    {
      id: "building-shadow",
      type: "fill",
      source: "openmaptiles",
      "source-layer": "building",
      minzoom: 13.5,
      filter: ["!", ["has", "hide_3d"]],
      paint: {
        "fill-color": "#5A3D28",
        "fill-opacity": ["interpolate", ["linear"], ["zoom"], 13.5, 0, 15.5, 0.16],
        "fill-translate": [3.5, 4],
        "fill-translate-anchor": "map",
      },
    },
    {
      id: "building-3d",
      type: "fill-extrusion",
      source: "openmaptiles",
      "source-layer": "building",
      minzoom: 13,
      filter: ["!", ["has", "hide_3d"]],
      paint: {
        "fill-extrusion-base": [
          "interpolate",
          ["linear"],
          ["zoom"],
          13.0,
          0,
          14.2,
          ["coalesce", ["get", "render_min_height"], 0],
        ],
        "fill-extrusion-height": [
          "interpolate",
          ["linear"],
          ["zoom"],
          13.0,
          0,
          14.2,
          heightOf,
        ],
        "fill-extrusion-color": buildingColor,
        "fill-extrusion-opacity": [
          "interpolate",
          ["linear"],
          ["zoom"],
          13.0,
          0,
          14.2,
          0.92,
        ],
        "fill-extrusion-height-transition": { duration: 280, delay: 0 },
        "fill-extrusion-opacity-transition": { duration: 280, delay: 0 },
        "fill-extrusion-vertical-gradient": true,
      },
    },

    // Labels
    {
      id: "road-label-minor",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "transportation_name",
      minzoom: 15,
      filter: ["match", ["get", "class"], ["minor", "service", "path", "pedestrian", "track"], true, false],
      layout: {
        "symbol-placement": "line",
        "text-field": nameField,
        "text-font": ["Noto Sans Regular"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 15, 10, 18, 12.5],
        "text-max-angle": 30,
      },
      paint: { "text-color": "#5A4030", "text-halo-color": P.parchmentLight, "text-halo-width": 1.4, "text-opacity": 0.68 },
    },
    {
      id: "road-label-major",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "transportation_name",
      minzoom: 13,
      filter: ["match", ["get", "class"], ["secondary", "tertiary", "primary", "trunk", "motorway"], true, false],
      layout: {
        "symbol-placement": "line",
        "text-field": nameField,
        "text-font": ["Noto Sans Regular"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 13, 10.5, 18, 13.5],
        "text-max-angle": 30,
      },
      paint: { "text-color": P.ink, "text-halo-color": P.parchmentLight, "text-halo-width": 1.6, "text-opacity": 0.72 },
    },
    {
      id: "water-label",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "water_name",
      layout: {
        "text-field": nameField,
        "text-font": ["Noto Sans Italic"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 8, 12, 14, 16],
        "text-letter-spacing": 0.12,
      },
      paint: { "text-color": "#DCEBE8", "text-halo-color": P.tealDeep, "text-halo-width": 1 },
    },
    {
      id: "place-neighbourhood",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "place",
      minzoom: 12,
      maxzoom: 17,
      filter: ["match", ["get", "class"], ["suburb", "neighbourhood", "quarter"], true, false],
      layout: {
        visibility: "none",
        "text-field": nameField,
        "text-font": ["Noto Sans Italic"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 12, 12.5, 16, 16],
        "text-letter-spacing": 0.06,
        "text-max-width": 8,
      },
      paint: { "text-color": "#6E4E34", "text-halo-color": "#FBF4E6", "text-halo-width": 1.8, "text-opacity": 0.9 },
    },
    {
      id: "place-town",
      type: "symbol",
      source: "openmaptiles",
      "source-layer": "place",
      filter: ["match", ["get", "class"], ["city", "town", "village"], true, false],
      layout: {
        "text-field": nameField,
        "text-font": ["Noto Sans Italic"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 8, 12, 14, 18],
      },
      paint: { "text-color": P.ink, "text-halo-color": P.parchmentLight, "text-halo-width": 1.6, "text-opacity": 0.72 },
    },
  ],
};

export const overviewLayerColor = overviewColor;

export const overviewLayerOpacity: ExpressionSpecification = [
  "interpolate",
  ["linear"],
  ["zoom"],
  11.0,
  0.92,
  12.7,
  0.92,
  13.2,
  0,
];

export function createOverviewLayerSpec(rainColor?: string) {
  return {
    id: "building-3d-overview",
    type: "fill-extrusion" as const,
    source: "overview",
    minzoom: 11,
    maxzoom: 13.2,
    paint: {
      "fill-extrusion-base": 0,
      "fill-extrusion-height": [
        "interpolate",
        ["linear"],
        ["zoom"],
        11.5,
        ["*", overviewHeight, 1.7],
        13.2,
        overviewHeight,
      ] as ExpressionSpecification,
      "fill-extrusion-color": (rainColor ?? overviewColor) as ExpressionSpecification | string,
      "fill-extrusion-opacity": overviewLayerOpacity,
      "fill-extrusion-opacity-transition": { duration: 400, delay: 0 },
      "fill-extrusion-vertical-gradient": true,
    },
  };
}
