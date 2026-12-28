import type { Spot } from "./spots";

// Category glyphs drawn inside the hammered-copper teardrop head (centre 16, 15.2 in the 32x42 pin).
// Warm cream, high contrast against the copper.
const CREAM = "#FBF6EC";

const GLYPHS: Record<string, string> = {
  // Pizza slice: crust arc on top, tip pointing down, three toppings.
  pizza:
    '<path d="M9.3 11.3Q16 8.1 22.7 11.3L16 22.4Z" fill="' + CREAM + '"/>' +
    '<path d="M9.3 11.3Q16 8.1 22.7 11.3" fill="none" stroke="' + CREAM + '" stroke-width="2.2" stroke-linecap="round"/>' +
    '<circle cx="14.3" cy="13.4" r="1.25" fill="#B85E2E"/>' +
    '<circle cx="17.9" cy="13.6" r="1.1" fill="#B85E2E"/>' +
    '<circle cx="16" cy="17.3" r="1.15" fill="#B85E2E"/>',
  // Espresso cup with handle, saucer and two steam curls.
  coffee:
    '<path d="M10.2 13.6h9.2v2.6a4.6 4.6 0 0 1-9.2 0Z" fill="' + CREAM + '"/>' +
    '<path d="M19.4 14.6h1.1a1.9 1.9 0 0 1 0 3.8h-1.4" fill="none" stroke="' + CREAM + '" stroke-width="1.3"/>' +
    '<path d="M9.2 21.6h11.4" stroke="' + CREAM + '" stroke-width="1.5" stroke-linecap="round"/>' +
    '<path d="M13.2 11.6c-1-1 .9-1.7 0-3M16.8 11.6c-1-1 .9-1.7 0-3" fill="none" stroke="' + CREAM + '" stroke-width="1.1" stroke-linecap="round" opacity="0.9"/>',
  // Fork and knife.
  eats:
    '<path d="M11.2 8.6v4.2M13 8.6v4.2M14.8 8.6v4.2" stroke="' + CREAM + '" stroke-width="1.2" stroke-linecap="round"/>' +
    '<path d="M10.6 12.4h4.8c0 1.8-1 2.6-2.4 2.6s-2.4-.8-2.4-2.6Z" fill="' + CREAM + '"/>' +
    '<path d="M13 15v7" stroke="' + CREAM + '" stroke-width="1.6" stroke-linecap="round"/>' +
    '<path d="M19.6 8.6c1.8 1.2 2.2 4.4 1 6.6h-1Z" fill="' + CREAM + '"/>' +
    '<path d="M19.6 8.6v13.4" stroke="' + CREAM + '" stroke-width="1.6" stroke-linecap="round"/>',
  // Classical temple: pediment, three columns, stepped base.
  sights:
    '<path d="M8.6 12.6 16 8.4l7.4 4.2Z" fill="' + CREAM + '"/>' +
    '<rect x="9.2" y="13.3" width="13.6" height="1.3" fill="' + CREAM + '"/>' +
    '<rect x="10.2" y="15.2" width="1.9" height="5.2" fill="' + CREAM + '"/>' +
    '<rect x="15.05" y="15.2" width="1.9" height="5.2" fill="' + CREAM + '"/>' +
    '<rect x="19.9" y="15.2" width="1.9" height="5.2" fill="' + CREAM + '"/>' +
    '<rect x="9.2" y="20.9" width="13.6" height="1.4" fill="' + CREAM + '"/>',
  // Volcano cone with a crater notch and a small steam puff.
  volcano:
    '<path d="M7.8 21.6 13.2 11.4h1.6l1.2 1.8 1.2-1.8h1.6l5.4 10.2Z" fill="' + CREAM + '"/>' +
    '<path d="M16 9.6c-1.2-1 .8-1.8 0-3" fill="none" stroke="' + CREAM + '" stroke-width="1.1" stroke-linecap="round" opacity="0.9"/>',
};

const TEARDROP = "M16 41.2C16 41.2 3.2 26.6 3.2 15.4a12.8 12.8 0 0 1 25.6 0C28.8 26.6 16 41.2 16 41.2Z";

function glyphFor(s: Spot): string {
  if (s.id === "vesuvius") return GLYPHS.volcano;
  return GLYPHS[s.cat.toLowerCase()] ?? GLYPHS.sights;
}

/** Inner SVG markup for a spot pin. The tip of every pin is at (16, 41.2), the bottom centre of the 32x42 box. */
export function pinSvg(s: Spot): string {
  if (s.id === "lego") return legoSvg();
  return (
    '<svg class="pin-svg" viewBox="0 0 32 42" aria-hidden="true">' +
    '<defs><linearGradient id="pin-g-' + s.id + '" x1="0" y1="0" x2="1" y2="1">' +
    '<stop class="pin-fill-a" offset="0" stop-color="#E4955F"/>' +
    '<stop class="pin-fill-b" offset="0.55" stop-color="#C76E3B"/>' +
    '<stop class="pin-fill-c" offset="1" stop-color="#A85326"/>' +
    "</linearGradient>" +
    '<radialGradient id="pin-h-' + s.id + '" cx="0.34" cy="0.26" r="0.45">' +
    '<stop offset="0" stop-color="#FFE6CC" stop-opacity="0.95"/>' +
    '<stop offset="1" stop-color="#FFE6CC" stop-opacity="0"/>' +
    "</radialGradient></defs>" +
    '<path class="pin-outline" d="' + TEARDROP + '" fill="url(#pin-g-' + s.id + ')" stroke="#FBEEDD" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<path d="' + TEARDROP + '" fill="url(#pin-h-' + s.id + ')"/>' +
    '<g class="pin-glyph">' + glyphFor(s) + "</g>" +
    '<path class="pin-check" d="M11.6 15.4l3.1 3.1 5.9-6.2"/>' +
    "</svg>"
  );
}

// LEGO Certified Store: a red 2x2 brick seen at a slight angle, on a short red stem down to the tip.
function legoSvg(): string {
  const stud = (cx: number, cy: number) =>
    '<ellipse cx="' + cx + '" cy="' + (cy + 1.1) + '" rx="3.1" ry="1.7" fill="#A3161A"/>' +
    '<ellipse cx="' + cx + '" cy="' + cy + '" rx="3.1" ry="1.7" fill="#F04A45"/>' +
    '<ellipse cx="' + (cx - 0.7) + '" cy="' + (cy - 0.4) + '" rx="1.3" ry="0.6" fill="#FF8A80" opacity="0.8"/>';
  return (
    '<svg class="pin-svg pin-svg-lego" viewBox="0 0 32 42" aria-hidden="true">' +
    '<path class="lego-stem" d="M16 30.5V41.2" stroke="#B81D1D" stroke-width="3" stroke-linecap="round"/>' +
    // front and side faces
    '<path class="lego-face" d="M3.5 15.2 23 19.6V31.4L3.5 27Z" fill="#D12B2B" stroke="#FBEEDD" stroke-width="1.2" stroke-linejoin="round"/>' +
    '<path d="M23 19.6 29 15.6V27.4L23 31.4Z" fill="#A81C20" stroke="#FBEEDD" stroke-width="1.2" stroke-linejoin="round"/>' +
    // top face
    '<path d="M3.5 15.2 9.5 11.2 29 15.6 23 19.6Z" fill="#E23A36" stroke="#FBEEDD" stroke-width="1.2" stroke-linejoin="round"/>' +
    stud(11.2, 14.2) +
    stud(17.4, 15.6) +
    stud(15.2, 12.9) +
    stud(21.4, 14.3) +
    '<g class="pin-check pin-check-lego" transform="translate(0 8)"><path d="M11.6 15.4l3.1 3.1 5.9-6.2"/></g>' +
    "</svg>"
  );
}
