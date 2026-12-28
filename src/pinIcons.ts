import type { Spot } from "./spots";

// Bespoke shaped miniature pins for every category.
// Every pin uses a 32x42 viewBox with its grounded stem tip at (16, 41.2)
// so MapLibre's bottom-anchor keeps tip error under 1px.

function visitedBadge(): string {
  return (
    '<g class="pin-check-badge" aria-hidden="true">' +
    '<circle cx="24.5" cy="9.5" r="5.6" fill="#2C6A70" stroke="#FBF7F0" stroke-width="1.4"/>' +
    '<path class="pin-check" d="M21.8 9.6l1.8 1.8 3.6-3.8"/>' +
    "</g>"
  );
}

// 1. Pizza: crisp miniature Neapolitan pizza slice (puffy golden-terracotta crust,
//    warm cream mozzarella, tomato-copper base, tiny sage basil dot) on a short grounded stem.
function pizzaSvg(id: string): string {
  return (
    '<svg class="pin-svg pin-svg-pizza" viewBox="0 0 32 42" aria-hidden="true">' +
    '<defs><linearGradient id="pz-' + id + '" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#E59A5C"/><stop offset="1" stop-color="#B85C2B"/>' +
    "</linearGradient></defs>" +
    '<path class="pin-stem" d="M16 32.5V41.2" stroke="#A85326" stroke-width="2.8" stroke-linecap="round"/>' +
    '<g class="pin-shape">' +
    // Slice outer silhouette with cream border
    '<path d="M4.2 11.4Q16 4.8 27.8 11.4L16 33.4Z" fill="#C95932" stroke="#FBF7F0" stroke-width="1.8" stroke-linejoin="round"/>' +
    // Melted mozzarella cream layer
    '<path d="M7.2 13.4Q16 9.2 24.8 13.4L16 30.2Z" fill="#FBF2DE"/>' +
    // Puffy Neapolitan crust arc along top
    '<path d="M4.4 11.4Q16 4.8 27.6 11.4" fill="none" stroke="url(#pz-' + id + ')" stroke-width="4.4" stroke-linecap="round"/>' +
    '<path d="M5.4 10.6Q16 4.8 26.6 10.6" fill="none" stroke="#F6C894" stroke-width="1.1" stroke-linecap="round" opacity="0.8"/>' +
    // Tomato / pepperoni spots
    '<circle cx="12.6" cy="16.4" r="1.9" fill="#C7542E"/>' +
    '<circle cx="19.5" cy="16.8" r="1.7" fill="#C7542E"/>' +
    '<circle cx="15.8" cy="23.4" r="1.7" fill="#C7542E"/>' +
    // Fresh sage basil leaf dot
    '<ellipse cx="16.3" cy="19.1" rx="2.1" ry="1.25" transform="rotate(-24 16.3 19.1)" fill="#638756"/>' +
    "</g>" +
    visitedBadge() +
    "</svg>"
  );
}

// 2. Coffee: charming porcelain-cream espresso cup & saucer with rich espresso rim
//    and delicate rising steam wisps on a short grounded stem.
function coffeeSvg(): string {
  return (
    '<svg class="pin-svg pin-svg-coffee" viewBox="0 0 32 42" aria-hidden="true">' +
    '<path class="pin-stem" d="M16 31.5V41.2" stroke="#A85326" stroke-width="2.8" stroke-linecap="round"/>' +
    '<g class="pin-shape">' +
    // Steam wisps
    '<path d="M12.3 11.4c-1.2-1.4 1-2.5-.1-4.1M16.2 10.6c-1.2-1.4 1-2.6-.1-4.3M20 11.6c-1-1.2.9-2.2 0-3.6" fill="none" stroke="#FBF6EC" stroke-width="1.5" stroke-linecap="round" opacity="0.95"/>' +
    '<path d="M12.3 11.4c-1.2-1.4 1-2.5-.1-4.1M16.2 10.6c-1.2-1.4 1-2.6-.1-4.3M20 11.6c-1-1.2.9-2.2 0-3.6" fill="none" stroke="#C76E3B" stroke-width="0.9" stroke-linecap="round" opacity="0.8"/>' +
    // Cup handle
    '<path d="M22.2 17.2h2.2a2.8 2.8 0 0 1 0 5.6h-2.6" fill="none" stroke="#FBF7F0" stroke-width="3.2" stroke-linecap="round"/>' +
    '<path d="M22.2 17.2h2.2a2.8 2.8 0 0 1 0 5.6h-2.6" fill="none" stroke="#C76E3B" stroke-width="1.7" stroke-linecap="round"/>' +
    // Saucer
    '<ellipse cx="15.8" cy="29.4" rx="11.4" ry="3.1" fill="#C76E3B" stroke="#FBF7F0" stroke-width="1.5"/>' +
    '<ellipse cx="15.8" cy="28.8" rx="8.6" ry="1.8" fill="#E4955F" opacity="0.7"/>' +
    // Porcelain cup body
    '<path d="M7.6 15.6h15.2v6.6a7.6 7.6 0 0 1-15.2 0Z" fill="#FBF6EC" stroke="#C76E3B" stroke-width="1.6" stroke-linejoin="round"/>' +
    // Rich espresso crema rim
    '<ellipse cx="15.2" cy="15.6" rx="7.6" ry="2.3" fill="#5A331E" stroke="#FBF7F0" stroke-width="1.2"/>' +
    '<ellipse cx="14.2" cy="15.3" rx="3.4" ry="0.9" fill="#9A5B32" opacity="0.75"/>' +
    // Subtle copper stripe on cup
    '<path d="M9.6 22.8c2.6 1.3 8.6 1.3 11.2 0" fill="none" stroke="#C76E3B" stroke-width="1.2" stroke-linecap="round" opacity="0.6"/>' +
    "</g>" +
    visitedBadge() +
    "</svg>"
  );
}

// 3. Eats: warm ceramic trattoria plate/cloche with crisp fork & knife silhouette
//    on a short grounded stem.
function eatsSvg(): string {
  return (
    '<svg class="pin-svg pin-svg-eats" viewBox="0 0 32 42" aria-hidden="true">' +
    '<path class="pin-stem" d="M16 31.8V41.2" stroke="#A85326" stroke-width="2.8" stroke-linecap="round"/>' +
    '<g class="pin-shape">' +
    // Outer warm copper plate rim
    '<circle cx="16" cy="20.2" r="12" fill="#C76E3B" stroke="#FBF7F0" stroke-width="1.7"/>' +
    // Warm ceramic inner plate
    '<circle cx="16" cy="20.2" r="8.8" fill="#FBF5E8" stroke="#E4955F" stroke-width="1"/>' +
    // Tiny cloche lid arc at top of plate
    '<path d="M10.4 18.8a5.6 5.6 0 0 1 11.2 0Z" fill="#D97E46" opacity="0.22"/>' +
    // Fork (left)
    '<path d="M11.6 14.3v3.2M13.1 14.3v3.2M14.6 14.3v3.2" stroke="#7A3C1C" stroke-width="1.15" stroke-linecap="round"/>' +
    '<path d="M11.1 17.2h4c0 1.5-.8 2.2-2 2.2s-2-.7-2-2.2Z" fill="#7A3C1C"/>' +
    '<path d="M13.1 19.2v6.6" stroke="#7A3C1C" stroke-width="1.5" stroke-linecap="round"/>' +
    // Knife (right)
    '<path d="M19.2 14.3c1.6 1.1 2 3.8.9 5.8h-.9Z" fill="#7A3C1C"/>' +
    '<path d="M19.2 14.3v11.5" stroke="#7A3C1C" stroke-width="1.5" stroke-linecap="round"/>' +
    "</g>" +
    visitedBadge() +
    "</svg>"
  );
}

// 4. Sights: miniature classical Neapolitan castle battlement tower / archway
//    on a short grounded stem.
function sightsSvg(): string {
  return (
    '<svg class="pin-svg pin-svg-sights" viewBox="0 0 32 42" aria-hidden="true">' +
    '<path class="pin-stem" d="M16 31.2V41.2" stroke="#A85326" stroke-width="2.8" stroke-linecap="round"/>' +
    '<g class="pin-shape">' +
    // Crenellated stone & copper tower silhouette
    '<path d="M6.6 11.2h4.2v3h3.1v-3h4.2v3h3.1v-3h4.2v6.2l-1.5 1.4v12.4H8.1V18.8l-1.5-1.4Z" fill="#C76E3B" stroke="#FBF7F0" stroke-width="1.6" stroke-linejoin="round"/>' +
    // Warm limestone stone-band highlight
    '<rect x="9.4" y="18.6" width="13.2" height="1.5" rx="0.6" fill="#FBF7F0" opacity="0.75"/>' +
    // Classical arched doorway
    '<path d="M12.7 31.2v-6.1a3.3 3.3 0 0 1 6.6 0v6.1Z" fill="#4A2A18" stroke="#FBF7F0" stroke-width="1.1"/>' +
    // Warm lantern glow inside arch
    '<circle cx="16" cy="25.8" r="1.4" fill="#FFD38A"/>' +
    "</g>" +
    visitedBadge() +
    "</svg>"
  );
}

// 5. Vesuvius: miniature sculpted volcano cone with crater rim & steam puff
//    on a short grounded stem.
function vesuviusSvg(): string {
  return (
    '<svg class="pin-svg pin-svg-volcano" viewBox="0 0 32 42" aria-hidden="true">' +
    '<path class="pin-stem" d="M16 31.2V41.2" stroke="#8C4A27" stroke-width="2.8" stroke-linecap="round"/>' +
    '<g class="pin-shape">' +
    // Steam puff above crater
    '<path d="M15.2 10.6c-1.4-1.3 1.1-2.5-.2-4.1M18.2 11.2c-1-1.1.8-2 0-3.3" fill="none" stroke="#FBF6EC" stroke-width="1.5" stroke-linecap="round"/>' +
    // Sculpted volcanic cone
    '<path d="M4.2 31.2 12.1 14.2h2.4l1.5 2.4 1.5-2.4h2.4l7.9 17Z" fill="#9E5734" stroke="#FBF7F0" stroke-width="1.6" stroke-linejoin="round"/>' +
    // Sunlit ridge facet
    '<path d="M16 16.6 17.5 14.2h2.4l6.5 16.2H16Z" fill="#C76E3B" opacity="0.65"/>' +
    // Warm crater rim glow
    '<ellipse cx="16" cy="14.9" rx="3.4" ry="1.1" fill="#F2A65A"/>' +
    "</g>" +
    visitedBadge() +
    "</svg>"
  );
}

// 6. LEGO Certified Store: classic red 2x2 brick with 4 studs on a short red stem.
function legoSvg(): string {
  const stud = (cx: number, cy: number) =>
    '<ellipse cx="' + cx + '" cy="' + (cy + 1.1) + '" rx="3.1" ry="1.7" fill="#A3161A"/>' +
    '<ellipse cx="' + cx + '" cy="' + cy + '" rx="3.1" ry="1.7" fill="#F04A45"/>' +
    '<ellipse cx="' + (cx - 0.7) + '" cy="' + (cy - 0.4) + '" rx="1.3" ry="0.6" fill="#FF8A80" opacity="0.8"/>';
  return (
    '<svg class="pin-svg pin-svg-lego" viewBox="0 0 32 42" aria-hidden="true">' +
    '<path class="lego-stem" d="M16 30.5V41.2" stroke="#B81D1D" stroke-width="3" stroke-linecap="round"/>' +
    '<g class="pin-shape">' +
    '<path class="lego-face" d="M3.5 15.2 23 19.6V31.4L3.5 27Z" fill="#D12B2B" stroke="#FBF7F0" stroke-width="1.2" stroke-linejoin="round"/>' +
    '<path d="M23 19.6 29 15.6V27.4L23 31.4Z" fill="#A81C20" stroke="#FBF7F0" stroke-width="1.2" stroke-linejoin="round"/>' +
    '<path d="M3.5 15.2 9.5 11.2 29 15.6 23 19.6Z" fill="#E23A36" stroke="#FBF7F0" stroke-width="1.2" stroke-linejoin="round"/>' +
    stud(11.2, 14.2) +
    stud(17.4, 15.6) +
    stud(15.2, 12.9) +
    stud(21.4, 14.3) +
    "</g>" +
    visitedBadge() +
    "</svg>"
  );
}


// 7. Gelato: warm waffle cone with two pastel cream/pistachio scoops on a grounded stem.
function gelatoSvg(): string {
  return (
    '<svg class="pin-svg pin-svg-gelato" viewBox="0 0 32 42" aria-hidden="true">' +
    '<path class="pin-stem" d="M16 32.8V41.2" stroke="#A86B38" stroke-width="2.8" stroke-linecap="round"/>' +
    '<g class="pin-shape">' +
    '<path d="M9.6 19.6h12.8L16 34Z" fill="#D59A5A" stroke="#FBF7F0" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<circle cx="12.5" cy="15.8" r="4.9" fill="#FFF3D8" stroke="#FBF7F0" stroke-width="1.5"/>' +
    '<circle cx="19.5" cy="15.8" r="4.9" fill="#A9C995" stroke="#FBF7F0" stroke-width="1.5"/>' +
    '<circle cx="16" cy="11.2" r="4.7" fill="#E89A8C" stroke="#FBF7F0" stroke-width="1.5"/>' +
    '<circle cx="14.7" cy="9.7" r="1.2" fill="#FFF9EE" opacity="0.85"/>' +
    "</g>" +
    visitedBadge() +
    "</svg>"
  );
}

// 8. Markets: striped awning stall with golden mango produce basket.
function marketsSvg(): string {
  return (
    '<svg class="pin-svg pin-svg-markets" viewBox="0 0 32 42" aria-hidden="true">' +
    '<path class="pin-stem" d="M16 32.2V41.2" stroke="#4D7538" stroke-width="2.8" stroke-linecap="round"/>' +
    '<g class="pin-shape">' +
    '<rect x="6.2" y="13.8" width="19.6" height="18.2" rx="3.2" fill="#F4A63B" stroke="#FBF7F0" stroke-width="1.6"/>' +
    '<path d="M5.4 15.2 8.2 9.4h15.6l2.8 5.8Z" fill="#C95932" stroke="#FBF7F0" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<path d="M11 9.6v5.4M16 9.6v5.4M21 9.6v5.4" stroke="#FBF7F0" stroke-width="1.5"/>' +
    '<ellipse cx="13.5" cy="24.2" rx="4.2" ry="3.3" fill="#FFD15C" stroke="#9B4D18" stroke-width="1"/>' +
    '<ellipse cx="19.2" cy="23.6" rx="3.7" ry="3.1" fill="#E57A35" stroke="#9B4D18" stroke-width="1"/>' +
    '<path d="M14.5 20.6c1.1-1.6 3-1.8 4-.8" fill="none" stroke="#3F7A44" stroke-width="1.6" stroke-linecap="round"/>' +
    "</g>" +
    visitedBadge() +
    "</svg>"
  );
}

// 9. Wine: stemmed Campanian red wine glass on a grounded stem.
function wineSvg(): string {
  return (
    '<svg class="pin-svg pin-svg-wine" viewBox="0 0 32 42" aria-hidden="true">' +
    '<path class="pin-stem" d="M16 32.4V41.2" stroke="#782736" stroke-width="2.8" stroke-linecap="round"/>' +
    '<g class="pin-shape">' +
    '<path d="M9.4 9.2h13.2l-1.2 10.6a5.5 5.5 0 0 1-10.8 0Z" fill="#8C2D40" stroke="#FBF7F0" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<path d="M10.4 15.2h11.2l-.7 4.4a4.9 4.9 0 0 1-9.8 0Z" fill="#B53D52"/>' +
    '<path d="M16 25.4v6.2M11.6 31.6h8.8" stroke="#FBF7F0" stroke-width="2.2" stroke-linecap="round"/>' +
    '<path d="M16 25.4v6.2M12.2 31.6h7.6" stroke="#782736" stroke-width="1.3" stroke-linecap="round"/>' +
    '<ellipse cx="13.4" cy="13.2" rx="1.1" ry="2.2" fill="#FFF3E8" opacity="0.6"/>' +
    "</g>" +
    visitedBadge() +
    "</svg>"
  );
}

// 10. Spas: warm teal mineral spring bowl with rising volcanic steam.
function spasSvg(): string {
  return (
    '<svg class="pin-svg pin-svg-spas" viewBox="0 0 32 42" aria-hidden="true">' +
    '<path class="pin-stem" d="M16 32.2V41.2" stroke="#245C66" stroke-width="2.8" stroke-linecap="round"/>' +
    '<g class="pin-shape">' +
    '<path d="M11.5 14.5c-1.1-1.6.9-2.8 0-4.4M16 13.6c-1.1-1.6.9-2.8 0-4.4M20.5 14.5c-1.1-1.6.9-2.8 0-4.4" fill="none" stroke="#FBF7F0" stroke-width="1.6" stroke-linecap="round"/>' +
    '<path d="M6.2 19.2h19.6a9.8 9.8 0 0 1-19.6 0Z" fill="#2C6A70" stroke="#FBF7F0" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<ellipse cx="16" cy="19.2" rx="9.2" ry="2.4" fill="#6BB8B9" stroke="#FBF7F0" stroke-width="1.3"/>' +
    "</g>" +
    visitedBadge() +
    "</svg>"
  );
}


// 11. Viewpoints: golden-parchment framed camera / belvedere lookout pin.
function viewpointsSvg(): string {
  return (
    '<svg class="pin-svg pin-svg-viewpoints" viewBox="0 0 32 42" aria-hidden="true">' +
    '<path class="pin-stem" d="M16 32.2V41.2" stroke="#9E6A28" stroke-width="2.8" stroke-linecap="round"/>' +
    '<g class="pin-shape">' +
    '<rect x="5.4" y="13.2" width="21.2" height="16.6" rx="3.8" fill="#D4963A" stroke="#FBF7F0" stroke-width="1.6"/>' +
    '<path d="M11.2 13.2 12.8 9.8h6.4l1.6 3.4Z" fill="#B87A24" stroke="#FBF7F0" stroke-width="1.4" stroke-linejoin="round"/>' +
    '<circle cx="16" cy="21.5" r="4.8" fill="#2C6A70" stroke="#FBF7F0" stroke-width="1.5"/>' +
    '<circle cx="16" cy="21.5" r="2.1" fill="#FBF7F0" opacity="0.85"/>' +
    '<circle cx="22.8" cy="16.8" r="1.2" fill="#FFF3D6"/>' +
    "</g>" +
    visitedBadge() +
    "</svg>"
  );
}

/** Inner SVG markup for a spot pin. The tip of every pin is at (16, 41.2), the bottom centre of the 32x42 box. */
export function pinSvg(s: Spot): string {
  if (s.id === "lego") return legoSvg();
  if (s.id === "vesuvius") return vesuviusSvg();
  switch (s.cat) {
    case "Pizza":
      return pizzaSvg(s.id);
    case "Coffee":
      return coffeeSvg();
    case "Gelato":
      return gelatoSvg();
    case "Eats":
      return eatsSvg();
    case "Markets":
      return marketsSvg();
    case "Wine":
      return wineSvg();
    case "Spas":
      return spasSvg();
    case "Viewpoints":
      return viewpointsSvg();
    default:
      return sightsSvg();
  }
}
