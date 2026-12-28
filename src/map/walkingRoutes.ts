import type { Spot } from "../spots";

/** Minimal geographic coordinate accepted by walking route helpers. */
export type LngLatPoint = {
  lng: number;
  lat: number;
};

/** Optional flags checked to bypass urban snapping for regional day trips. */
export type RouteEndpoint = LngLatPoint & {
  id?: string;
  area?: string;
  elevationNote?: string;
  dayTrip?: boolean;
  regional?: boolean;
};

/** One consecutive walking leg between two stops. */
export type WalkLeg = {
  fromId: string;
  toId: string;
  coords: [number, number][];
  distanceKm: number;
  walkMinutes: number;
  hillWarning: string | null;
  snapped: boolean;
};

/** Street-snapped polyline and walk analytics for an itinerary day. */
export type DayWalkSummary = {
  legs: WalkLeg[];
  polyline: [number, number][];
  totalKm: number;
  totalMinutes: number;
  hillWarnings: string[];
};

/** Walking distance, ETA, and hill hint between an origin coordinate and a spot. */
export type WalkEstimate = {
  distanceKm: number;
  walkMinutes: number;
  hillWarning: string | null;
};

type HillZone = "vomero" | "capodimonte" | "posillipo";

type GraphNode = {
  id: string;
  coord: [number, number];
  elevM: number;
  hillZone?: HillZone;
};

type GraphEdge = {
  to: string;
  distKm: number;
  cost: number;
};

const EARTH_RADIUS_KM = 6371.0088;
const MAX_SNAP_KM = 0.45;
const WALK_SPEED_KMH = 4.5;
const STEEP_CLIMB_THRESHOLD_M = 65;

const VOMERO_HILL_WARNING =
  "Steep climb to Vomero (~215m to 250m): take the Centrale, Montesanto, or Chiaia funicular.";
const CAPODIMONTE_HILL_WARNING =
  "Steep climb up Capodimonte hill (~150m): consider a taxi or bus from Museo.";
const POSILLIPO_HILL_WARNING =
  "Steep climb along the Posillipo ridge (~140m): consider the Mergellina funicular or a taxi.";
const VESUVIUS_HILL_WARNING =
  "Mount Vesuvius crater (~1,281m): steep 25 min volcanic gravel climb from Piazzale Quota 1000.";

/**
 * Curated Naples pedestrian street waypoint graph covering the historic centre,
 * waterfront promenade, Quartieri Spagnoli, Rione Sanita, Capodimonte, Vomero
 * (including Pedamentina and the three funicular corridors), and Posillipo.
 */
const GRAPH_NODES: readonly GraphNode[] = [
  // Corso Umberto / Stazione Centrale / Porta Nolana / Forcella
  { id: "garibaldi", coord: [14.2688, 40.8531], elevM: 14 },
  { id: "porta_capuana", coord: [14.2646, 40.8538], elevM: 18 },
  { id: "porta_nolana", coord: [14.2673, 40.8511], elevM: 13 },
  { id: "sersale_michele", coord: [14.2633, 40.8498], elevM: 16 },
  { id: "corso_umberto_east", coord: [14.2645, 40.8492], elevM: 14 },
  { id: "piazza_nicola_amore", coord: [14.261, 40.8476], elevM: 15 },
  { id: "piazza_bovio", coord: [14.2562, 40.8442], elevM: 16 },
  { id: "piazza_municipio", coord: [14.252, 40.8404], elevM: 12 },

  // Via Duomo & Via Foria
  { id: "duomo_spaccanapoli", coord: [14.2602, 40.8497], elevM: 20 },
  { id: "duomo_tribunali", coord: [14.2594, 40.8514], elevM: 24 },
  { id: "duomo_settembrini", coord: [14.2586, 40.8534], elevM: 28 },
  { id: "via_foria_madre", coord: [14.2583, 40.8552], elevM: 32 },
  { id: "piazza_cavour", coord: [14.2528, 40.8548], elevM: 36 },

  // Via dei Tribunali (Decumano Maggiore) & Via San Gregorio Armeno
  { id: "san_gaetano", coord: [14.2573, 40.851], elevM: 28 },
  { id: "tribunali_esterina", coord: [14.2563, 40.8507], elevM: 30 },
  { id: "tribunali_sorbillo", coord: [14.2554, 40.8504], elevM: 31 },
  { id: "tribunali_diaz", coord: [14.2547, 40.8501], elevM: 32 },
  { id: "tribunali_west", coord: [14.2533, 40.8499], elevM: 34 },
  { id: "san_gregorio_mid", coord: [14.2579, 40.8499], elevM: 25 },

  // Spaccanapoli (Via Benedetto Croce / San Biagio dei Librai) & cross-alleys
  { id: "spaccanapoli_san_gregorio", coord: [14.258, 40.8493], elevM: 24 },
  { id: "piazzetta_nilo", coord: [14.2564, 40.8488], elevM: 26 },
  { id: "san_domenico", coord: [14.2548, 40.8485], elevM: 28 },
  { id: "sansevero_lane", coord: [14.2549, 40.8493], elevM: 30 },
  { id: "benedetto_croce", coord: [14.2531, 40.8482], elevM: 30 },
  { id: "piazza_del_gesu", coord: [14.252, 40.8475], elevM: 31 },
  { id: "mezzocannone_mid", coord: [14.2558, 40.8467], elevM: 22 },

  // Piazza Bellini, Via Port'Alba, Piazza Dante, Museo
  { id: "piazza_bellini", coord: [14.2521, 40.8499], elevM: 35 },
  { id: "via_portalba", coord: [14.2512, 40.8494], elevM: 35 },
  { id: "piazza_dante", coord: [14.2498, 40.8491], elevM: 35 },
  { id: "via_bellini_volver", coord: [14.2508, 40.8511], elevM: 38 },
  { id: "museo_nazionale", coord: [14.2512, 40.8534], elevM: 42 },

  // Via Toledo, Pignasecca, Quartieri Spagnoli, Piazza del Plebiscito
  { id: "toledo_pignasecca", coord: [14.2494, 40.8471], elevM: 33 },
  { id: "via_pignasecca", coord: [14.2473, 40.8467], elevM: 38 },
  { id: "piazza_montesanto", coord: [14.2454, 40.8468], elevM: 48 },
  { id: "piazza_carita", coord: [14.2493, 40.845], elevM: 28 },
  { id: "via_medina", coord: [14.2508, 40.8434], elevM: 22 },
  { id: "toledo_metro", coord: [14.2487, 40.8432], elevM: 26 },
  { id: "toledo_dedeo", coord: [14.2486, 40.8414], elevM: 24 },
  { id: "piazzetta_augusteo", coord: [14.2482, 40.839], elevM: 22 },
  { id: "galleria_umberto", coord: [14.2493, 40.8385], elevM: 18 },
  { id: "trieste_trento", coord: [14.2485, 40.8371], elevM: 18 },
  { id: "piazza_plebiscito", coord: [14.2485, 40.8358], elevM: 18 },
  { id: "largo_maradona", coord: [14.2453, 40.8414], elevM: 48 },
  { id: "vico_tiratoio", coord: [14.2463, 40.8382], elevM: 34 },
  { id: "pizzofalcone_nicotera", coord: [14.2442, 40.8366], elevM: 42 },

  // Waterfront, Molo Beverello, Santa Lucia, Via Chiaia, Riviera di Chiaia, Lungomare
  { id: "molo_beverello", coord: [14.2547, 40.8374], elevM: 4 },
  { id: "via_acton", coord: [14.252, 40.8342], elevM: 8 },
  { id: "santa_lucia", coord: [14.2504, 40.8318], elevM: 10 },
  { id: "castel_dell_ovo", coord: [14.248, 40.8285], elevM: 4 },
  { id: "via_partenope_east", coord: [14.2478, 40.8299], elevM: 5 },
  { id: "via_partenope_west", coord: [14.2452, 40.83], elevM: 5 },
  { id: "piazza_vittoria", coord: [14.2412, 40.8316], elevM: 6 },
  { id: "via_chiaia", coord: [14.245, 40.8358], elevM: 22 },
  { id: "piazza_dei_martiri", coord: [14.2422, 40.8344], elevM: 14 },
  { id: "belledonne_chiaia", coord: [14.2396, 40.8348], elevM: 16 },
  { id: "riviera_chiaia_mid", coord: [14.2368, 40.8336], elevM: 8 },
  { id: "parco_margherita", coord: [14.2356, 40.8364], elevM: 28 },
  { id: "piazza_amedeo", coord: [14.2334, 40.8368], elevM: 30 },
  { id: "riviera_chiaia_west", coord: [14.2292, 40.8332], elevM: 8 },
  { id: "lungomare_villa", coord: [14.2368, 40.8321], elevM: 4 },
  { id: "lungomare_diaz", coord: [14.2313, 40.832], elevM: 4 },
  { id: "piazza_repubblica", coord: [14.2256, 40.8314], elevM: 5 },
  { id: "caracciolo_mergellina", coord: [14.2212, 40.8282], elevM: 4 },
  { id: "piazza_sannazaro", coord: [14.2198, 40.8258], elevM: 6 },

  // Rione Sanita, Materdei, Capodimonte Hill
  { id: "via_santa_teresa", coord: [14.2498, 40.8562], elevM: 50 },
  { id: "via_vergini", coord: [14.2543, 40.8567], elevM: 38 },
  { id: "arena_sanita_poppella", coord: [14.2536, 40.8574], elevM: 40 },
  { id: "arena_sanita_concettina", coord: [14.2523, 40.8574], elevM: 42 },
  { id: "piazza_sanita", coord: [14.2494, 40.8588], elevM: 48 },
  { id: "salvator_rosa_low", coord: [14.248, 40.852], elevM: 62 },
  { id: "materdei_starita", coord: [14.2464, 40.8559], elevM: 88 },
  { id: "tondo_capodimonte", coord: [14.2478, 40.8632], elevM: 95, hillZone: "capodimonte" },
  { id: "via_capodimonte_avpn", coord: [14.2485, 40.8675], elevM: 135, hillZone: "capodimonte" },
  { id: "belvedere_capodimonte", coord: [14.2504, 40.8664], elevM: 150, hillZone: "capodimonte" },
  { id: "bosco_capodimonte", coord: [14.2551, 40.8742], elevM: 150, hillZone: "capodimonte" },

  // Corso Vittorio Emanuele, Pedamentina, Funicolari & Vomero Plateau
  { id: "cve_montesanto", coord: [14.2442, 40.8442], elevM: 78 },
  { id: "cve_sansone", coord: [14.2402, 40.8395], elevM: 92 },
  { id: "pedamentina_steps", coord: [14.2428, 40.8438], elevM: 165, hillZone: "vomero" },
  { id: "belvedere_san_martino", coord: [14.2412, 40.8434], elevM: 245, hillZone: "vomero" },
  { id: "castel_sant_elmo", coord: [14.2393, 40.8437], elevM: 250, hillZone: "vomero" },
  { id: "morghen_funicolare", coord: [14.2374, 40.8438], elevM: 220, hillZone: "vomero" },
  { id: "piazza_fuga", coord: [14.2342, 40.8428], elevM: 210, hillZone: "vomero" },
  { id: "cimarosa_funicolare", coord: [14.2328, 40.8429], elevM: 210, hillZone: "vomero" },
  { id: "piazza_vanvitelli", coord: [14.2325, 40.844], elevM: 212, hillZone: "vomero" },
  { id: "via_scarlatti_lego", coord: [14.2302, 40.8439], elevM: 210, hillZone: "vomero" },
  { id: "via_bernini_venti", coord: [14.2317, 40.8453], elevM: 215, hillZone: "vomero" },
  { id: "mercato_antignano", coord: [14.229, 40.8472], elevM: 215, hillZone: "vomero" },
  { id: "arenella_inkomics", coord: [14.2336, 40.8498], elevM: 220, hillZone: "vomero" },
  { id: "salvator_rosa_upper", coord: [14.2408, 40.8528], elevM: 150 },

  // Posillipo Coastal Ridge
  { id: "sant_antonio_posillipo", coord: [14.2178, 40.8226], elevM: 145, hillZone: "posillipo" },
  { id: "via_posillipo_pausilya", coord: [14.2143, 40.8208], elevM: 35 },
  { id: "via_posillipo_mid", coord: [14.2095, 40.8152], elevM: 90, hillZone: "posillipo" },
  { id: "via_posillipo_bilancione", coord: [14.2055, 40.8109], elevM: 135, hillZone: "posillipo" },
];

const GRAPH_EDGE_PAIRS: readonly [string, string][] = [
  // Corso Umberto / Stazione Centrale / Porta Nolana / Forcella
  ["garibaldi", "porta_capuana"],
  ["garibaldi", "porta_nolana"],
  ["garibaldi", "corso_umberto_east"],
  ["porta_nolana", "corso_umberto_east"],
  ["porta_nolana", "sersale_michele"],
  ["corso_umberto_east", "sersale_michele"],
  ["corso_umberto_east", "piazza_nicola_amore"],
  ["sersale_michele", "duomo_spaccanapoli"],
  ["sersale_michele", "piazza_nicola_amore"],
  ["piazza_nicola_amore", "duomo_spaccanapoli"],
  ["piazza_nicola_amore", "piazza_bovio"],
  ["piazza_bovio", "piazza_municipio"],
  ["piazza_bovio", "mezzocannone_mid"],
  ["piazza_bovio", "via_medina"],

  // Via Duomo & Via Foria
  ["duomo_spaccanapoli", "duomo_tribunali"],
  ["duomo_tribunali", "duomo_settembrini"],
  ["duomo_tribunali", "porta_capuana"],
  ["duomo_settembrini", "via_foria_madre"],
  ["via_foria_madre", "piazza_cavour"],
  ["via_foria_madre", "porta_capuana"],

  // Via dei Tribunali & San Gregorio Armeno
  ["duomo_tribunali", "san_gaetano"],
  ["san_gaetano", "tribunali_esterina"],
  ["tribunali_esterina", "tribunali_sorbillo"],
  ["tribunali_sorbillo", "tribunali_diaz"],
  ["tribunali_diaz", "tribunali_west"],
  ["tribunali_west", "piazza_bellini"],
  ["san_gaetano", "san_gregorio_mid"],
  ["san_gregorio_mid", "spaccanapoli_san_gregorio"],

  // Spaccanapoli & Centro Storico cross-alleys
  ["duomo_spaccanapoli", "spaccanapoli_san_gregorio"],
  ["spaccanapoli_san_gregorio", "piazzetta_nilo"],
  ["piazzetta_nilo", "san_domenico"],
  ["piazzetta_nilo", "mezzocannone_mid"],
  ["san_domenico", "sansevero_lane"],
  ["sansevero_lane", "tribunali_diaz"],
  ["sansevero_lane", "tribunali_sorbillo"],
  ["san_domenico", "benedetto_croce"],
  ["benedetto_croce", "piazza_del_gesu"],
  ["piazza_del_gesu", "toledo_pignasecca"],
  ["piazza_del_gesu", "piazza_carita"],
  ["piazza_del_gesu", "via_portalba"],
  ["piazza_del_gesu", "piazza_bellini"],
  ["piazza_del_gesu", "mezzocannone_mid"],

  // Piazza Bellini / Port'Alba / Piazza Dante / Museo
  ["piazza_bellini", "via_portalba"],
  ["via_portalba", "piazza_dante"],
  ["piazza_bellini", "via_bellini_volver"],
  ["piazza_dante", "via_bellini_volver"],
  ["via_bellini_volver", "museo_nazionale"],
  ["museo_nazionale", "piazza_cavour"],

  // Via Toledo / Pignasecca / Quartieri Spagnoli / Plebiscito
  ["piazza_dante", "toledo_pignasecca"],
  ["toledo_pignasecca", "via_pignasecca"],
  ["via_pignasecca", "piazza_montesanto"],
  ["toledo_pignasecca", "piazza_carita"],
  ["piazza_carita", "via_medina"],
  ["piazza_carita", "toledo_metro"],
  ["via_medina", "piazza_municipio"],
  ["toledo_metro", "toledo_dedeo"],
  ["toledo_metro", "largo_maradona"],
  ["toledo_dedeo", "largo_maradona"],
  ["toledo_dedeo", "piazzetta_augusteo"],
  ["toledo_dedeo", "piazza_municipio"],
  ["piazzetta_augusteo", "galleria_umberto"],
  ["piazzetta_augusteo", "trieste_trento"],
  ["piazzetta_augusteo", "vico_tiratoio"],
  ["galleria_umberto", "piazza_municipio"],
  ["galleria_umberto", "trieste_trento"],
  ["trieste_trento", "piazza_plebiscito"],
  ["trieste_trento", "via_chiaia"],
  ["trieste_trento", "vico_tiratoio"],
  ["largo_maradona", "vico_tiratoio"],
  ["largo_maradona", "via_pignasecca"],
  ["vico_tiratoio", "pizzofalcone_nicotera"],
  ["pizzofalcone_nicotera", "via_chiaia"],
  ["pizzofalcone_nicotera", "piazza_plebiscito"],

  // Waterfront / Molo Beverello / Santa Lucia / Chiaia / Lungomare
  ["piazza_municipio", "molo_beverello"],
  ["molo_beverello", "via_acton"],
  ["via_acton", "piazza_plebiscito"],
  ["via_acton", "santa_lucia"],
  ["piazza_plebiscito", "santa_lucia"],
  ["santa_lucia", "via_partenope_east"],
  ["santa_lucia", "castel_dell_ovo"],
  ["castel_dell_ovo", "via_partenope_east"],
  ["via_partenope_east", "via_partenope_west"],
  ["via_partenope_west", "piazza_vittoria"],
  ["via_chiaia", "piazza_dei_martiri"],
  ["piazza_dei_martiri", "piazza_vittoria"],
  ["piazza_dei_martiri", "belledonne_chiaia"],
  ["belledonne_chiaia", "piazza_vittoria"],
  ["belledonne_chiaia", "riviera_chiaia_mid"],
  ["belledonne_chiaia", "parco_margherita"],
  ["piazza_vittoria", "riviera_chiaia_mid"],
  ["piazza_vittoria", "lungomare_villa"],
  ["riviera_chiaia_mid", "parco_margherita"],
  ["riviera_chiaia_mid", "lungomare_villa"],
  ["riviera_chiaia_mid", "riviera_chiaia_west"],
  ["parco_margherita", "piazza_amedeo"],
  ["piazza_amedeo", "riviera_chiaia_west"],
  ["riviera_chiaia_west", "piazza_repubblica"],
  ["riviera_chiaia_west", "lungomare_diaz"],
  ["lungomare_villa", "lungomare_diaz"],
  ["lungomare_diaz", "piazza_repubblica"],
  ["piazza_repubblica", "caracciolo_mergellina"],
  ["caracciolo_mergellina", "piazza_sannazaro"],

  // Rione Sanita / Materdei / Capodimonte Hill
  ["piazza_cavour", "via_vergini"],
  ["via_vergini", "arena_sanita_poppella"],
  ["arena_sanita_poppella", "arena_sanita_concettina"],
  ["arena_sanita_concettina", "piazza_sanita"],
  ["arena_sanita_concettina", "via_santa_teresa"],
  ["museo_nazionale", "via_santa_teresa"],
  ["via_santa_teresa", "piazza_sanita"],
  ["piazza_dante", "salvator_rosa_low"],
  ["museo_nazionale", "salvator_rosa_low"],
  ["salvator_rosa_low", "materdei_starita"],
  ["materdei_starita", "via_santa_teresa"],
  ["materdei_starita", "piazza_sanita"],
  ["piazza_sanita", "tondo_capodimonte"],
  ["tondo_capodimonte", "via_capodimonte_avpn"],
  ["tondo_capodimonte", "belvedere_capodimonte"],
  ["via_capodimonte_avpn", "belvedere_capodimonte"],
  ["via_capodimonte_avpn", "bosco_capodimonte"],
  ["belvedere_capodimonte", "bosco_capodimonte"],

  // Corso Vittorio Emanuele / Pedamentina / Funicolari / Vomero
  ["piazza_montesanto", "cve_montesanto"],
  ["cve_montesanto", "cve_sansone"],
  ["cve_sansone", "piazza_amedeo"],
  ["cve_sansone", "largo_maradona"],
  ["cve_sansone", "piazzetta_augusteo"],
  ["cve_montesanto", "pedamentina_steps"],
  ["pedamentina_steps", "belvedere_san_martino"],
  ["belvedere_san_martino", "castel_sant_elmo"],
  ["piazza_montesanto", "morghen_funicolare"],
  ["morghen_funicolare", "castel_sant_elmo"],
  ["morghen_funicolare", "piazza_fuga"],
  ["piazzetta_augusteo", "piazza_fuga"],
  ["cve_sansone", "piazza_fuga"],
  ["parco_margherita", "cimarosa_funicolare"],
  ["piazza_amedeo", "cimarosa_funicolare"],
  ["piazza_fuga", "cimarosa_funicolare"],
  ["piazza_fuga", "piazza_vanvitelli"],
  ["cimarosa_funicolare", "piazza_vanvitelli"],
  ["cimarosa_funicolare", "via_scarlatti_lego"],
  ["piazza_vanvitelli", "via_scarlatti_lego"],
  ["piazza_vanvitelli", "via_bernini_venti"],
  ["via_scarlatti_lego", "via_bernini_venti"],
  ["via_scarlatti_lego", "mercato_antignano"],
  ["via_bernini_venti", "mercato_antignano"],
  ["via_bernini_venti", "arenella_inkomics"],
  ["mercato_antignano", "arenella_inkomics"],
  ["arenella_inkomics", "salvator_rosa_upper"],
  ["salvator_rosa_upper", "materdei_starita"],
  ["salvator_rosa_upper", "salvator_rosa_low"],

  // Posillipo Coastal Ridge
  ["piazza_sannazaro", "sant_antonio_posillipo"],
  ["piazza_sannazaro", "via_posillipo_pausilya"],
  ["sant_antonio_posillipo", "via_posillipo_pausilya"],
  ["via_posillipo_pausilya", "via_posillipo_mid"],
  ["via_posillipo_mid", "via_posillipo_bilancione"],
];

const NODE_BY_ID: ReadonlyMap<string, GraphNode> = new Map(GRAPH_NODES.map((n) => [n.id, n]));

const ADJACENCY: ReadonlyMap<string, readonly GraphEdge[]> = (() => {
  const map = new Map<string, GraphEdge[]>();
  for (const node of GRAPH_NODES) map.set(node.id, []);
  for (const [aId, bId] of GRAPH_EDGE_PAIRS) {
    const a = NODE_BY_ID.get(aId);
    const b = NODE_BY_ID.get(bId);
    if (!a || !b) continue;
    const distKm = haversineKm(a.coord, b.coord);
    const elevDiffM = Math.abs(b.elevM - a.elevM);
    // Gentle elevation weighting keeps flat historic corridors preferred over unnecessary hill detours.
    const cost = distKm + elevDiffM * 0.0012;
    map.get(aId)!.push({ to: bId, distKm, cost });
    map.get(bId)!.push({ to: aId, distKm, cost });
  }
  return map;
})();

/** Great-circle distance in kilometres between two [lng, lat] points. */
export function haversineKm(a: [number, number], b: [number, number]): number {
  const toRad = Math.PI / 180;
  const dLat = (b[1] - a[1]) * toRad;
  const dLng = (b[0] - a[0]) * toRad;
  const lat1 = a[1] * toRad;
  const lat2 = b[1] * toRad;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

function polylineDistanceKm(coords: readonly [number, number][]): number {
  let total = 0;
  for (let i = 1; i < coords.length; i++) {
    total += haversineKm(coords[i - 1], coords[i]);
  }
  return total;
}

function nearestNode(pt: LngLatPoint): { node: GraphNode; distKm: number } {
  const target: [number, number] = [pt.lng, pt.lat];
  let bestNode = GRAPH_NODES[0];
  let bestDist = Infinity;
  for (const node of GRAPH_NODES) {
    const d = haversineKm(target, node.coord);
    if (d < bestDist) {
      bestDist = d;
      bestNode = node;
    }
  }
  return { node: bestNode, distKm: bestDist };
}

function dijkstraNodeIds(startId: string, endId: string): string[] | null {
  if (startId === endId) return [startId];

  const dist = new Map<string, number>();
  const prev = new Map<string, string>();
  const visited = new Set<string>();
  dist.set(startId, 0);

  // Graph has ~90 nodes, so a simple linear extract-min is fast and zero-overhead.
  while (visited.size < GRAPH_NODES.length) {
    let current: string | null = null;
    let best = Infinity;
    for (const [id, d] of dist) {
      if (!visited.has(id) && d < best) {
        best = d;
        current = id;
      }
    }
    if (current === null || best === Infinity) break;
    if (current === endId) break;
    visited.add(current);

    const edges = ADJACENCY.get(current);
    if (!edges) continue;
    for (const edge of edges) {
      if (visited.has(edge.to)) continue;
      const alt = best + edge.cost;
      if (alt < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, alt);
        prev.set(edge.to, current);
      }
    }
  }

  if (!prev.has(endId)) return null;
  const path: string[] = [];
  let cur: string | undefined = endId;
  while (cur !== undefined) {
    path.push(cur);
    if (cur === startId) break;
    cur = prev.get(cur);
  }
  path.reverse();
  return path[0] === startId ? path : null;
}

function parseElevationHint(endpoint: RouteEndpoint): number | null {
  const note = endpoint.elevationNote;
  if (!note) return null;
  const match = note.match(/~?(\d[\d,]*)\s*m/i);
  if (!match) return null;
  const parsed = Number(match[1].replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

function detectEndpointHillZone(endpoint: RouteEndpoint): HillZone | null {
  const text = `${endpoint.area ?? ""} ${endpoint.elevationNote ?? ""} ${endpoint.id ?? ""}`.toLowerCase();
  if (text.includes("vomero") || text.includes("sant'elmo") || text.includes("elmo") || text.includes("san martino") || text.includes("arenella")) {
    return "vomero";
  }
  if (text.includes("capodimonte")) {
    return "capodimonte";
  }
  if (text.includes("posillipo") || text.includes("virgiliano") || text.includes("bilancione")) {
    return "posillipo";
  }
  return null;
}

function isVesuviusEndpoint(endpoint: RouteEndpoint): boolean {
  if (endpoint.id === "vesuvius") return true;
  const note = (endpoint.elevationNote ?? "").toLowerCase();
  return note.includes("volcanic") || note.includes("1,281m");
}

function estimateEndpointElevation(endpoint: RouteEndpoint, snap: { node: GraphNode; distKm: number }): number {
  const fromHint = parseElevationHint(endpoint);
  if (fromHint !== null) return fromHint;
  if (snap.distKm <= MAX_SNAP_KM) return snap.node.elevM;
  return 20;
}

type InternalRouteResult = {
  coords: [number, number][];
  distanceKm: number;
  walkMinutes: number;
  hillWarning: string | null;
  snapped: boolean;
};

function computeLegInternal(from: RouteEndpoint, to: RouteEndpoint): InternalRouteResult {
  const fromCoord: [number, number] = [from.lng, from.lat];
  const toCoord: [number, number] = [to.lng, to.lat];
  const directKm = haversineKm(fromCoord, toCoord);

  if (directKm < 0.01) {
    return {
      coords: [fromCoord, toCoord],
      distanceKm: 0,
      walkMinutes: 0,
      hillWarning: null,
      snapped: false,
    };
  }

  const startSnap = nearestNode(from);
  const endSnap = nearestNode(to);
  const isOutOfCity = Boolean(from.dayTrip || to.dayTrip) || startSnap.distKm > MAX_SNAP_KM || endSnap.distKm > MAX_SNAP_KM;

  let coords: [number, number][];
  let nodeIds: string[] = [];
  let snapped = false;

  if (!isOutOfCity) {
    const routed = dijkstraNodeIds(startSnap.node.id, endSnap.node.id);
    if (routed && routed.length > 0) {
      nodeIds = routed;
      // Prune redundant start/end snapped nodes when endpoints already lie past them along the corridor.
      const trimmedIds = [...routed];
      if (trimmedIds.length >= 2) {
        const firstCoord = NODE_BY_ID.get(trimmedIds[0])!.coord;
        const secondCoord = NODE_BY_ID.get(trimmedIds[1])!.coord;
        if (
          haversineKm(fromCoord, firstCoord) < 0.025 ||
          haversineKm(fromCoord, secondCoord) <= haversineKm(firstCoord, secondCoord)
        ) {
          trimmedIds.shift();
        }
      }
      if (trimmedIds.length >= 2) {
        const lastCoord = NODE_BY_ID.get(trimmedIds[trimmedIds.length - 1])!.coord;
        const prevCoord = NODE_BY_ID.get(trimmedIds[trimmedIds.length - 2])!.coord;
        if (
          haversineKm(toCoord, lastCoord) < 0.025 ||
          haversineKm(prevCoord, toCoord) <= haversineKm(prevCoord, lastCoord)
        ) {
          trimmedIds.pop();
        }
      }

      if (trimmedIds.length === 1 && haversineKm(fromCoord, toCoord) < 0.14) {
        // Very short same-block walk: keep direct segment without a hairpin jog to a corner node.
        const midCoord = NODE_BY_ID.get(trimmedIds[0])!.coord;
        const viaNodeKm = haversineKm(fromCoord, midCoord) + haversineKm(midCoord, toCoord);
        if (viaNodeKm > directKm * 1.35) {
          coords = [fromCoord, toCoord];
        } else {
          coords = [fromCoord, midCoord, toCoord];
        }
      } else {
        coords = [fromCoord, ...trimmedIds.map((id) => NODE_BY_ID.get(id)!.coord), toCoord];
      }
      snapped = true;
    } else {
      coords = [fromCoord, toCoord];
    }
  } else {
    coords = [fromCoord, toCoord];
  }

  const rawDistanceKm = polylineDistanceKm(coords);
  const startElev = estimateEndpointElevation(from, startSnap);
  const endElev = estimateEndpointElevation(to, endSnap);

  // Measure positive elevation gain along the snapped street path (or endpoint delta for direct segments).
  let ascentM = 0;
  let climbedZone: HillZone | null = null;
  if (snapped && nodeIds.length > 0) {
    let prevElev = startElev;
    for (const id of nodeIds) {
      const node = NODE_BY_ID.get(id)!;
      if (node.elevM > prevElev) {
        ascentM += node.elevM - prevElev;
      }
      if (node.hillZone && node.elevM - startElev >= STEEP_CLIMB_THRESHOLD_M) {
        climbedZone = node.hillZone;
      }
      prevElev = node.elevM;
    }
    if (endElev > prevElev) {
      ascentM += endElev - prevElev;
    }
  } else if (endElev > startElev) {
    ascentM = endElev - startElev;
  }

  const netGainM = Math.max(0, endElev - startElev);
  const effectiveAscentM = Math.max(ascentM, netGainM);
  const targetZone = detectEndpointHillZone(to) ?? (endSnap.distKm <= MAX_SNAP_KM ? endSnap.node.hillZone ?? null : null);

  let hillWarning: string | null = null;
  if (isVesuviusEndpoint(to)) {
    hillWarning = VESUVIUS_HILL_WARNING;
  } else if (targetZone && netGainM >= STEEP_CLIMB_THRESHOLD_M) {
    hillWarning = warningForZone(targetZone);
  } else if (climbedZone && effectiveAscentM >= STEEP_CLIMB_THRESHOLD_M) {
    hillWarning = warningForZone(climbedZone);
  } else if (netGainM >= 95 && !to.dayTrip) {
    hillWarning = `Steep uphill climb (~${Math.round(netGainM)}m gain): allow extra time or take transit.`;
  }

  // Horizontal walk time (~4.5 km/h) plus Naismith climb penalty (~1 min per 10m ascent, capped for summit day trips).
  const cappedClimbM = isVesuviusEndpoint(to) ? 250 : effectiveAscentM;
  const horizontalMinutes = (rawDistanceKm / WALK_SPEED_KMH) * 60;
  const climbPenaltyMinutes = cappedClimbM / 10;
  const walkMinutes = Math.max(1, Math.round(horizontalMinutes + climbPenaltyMinutes));
  const distanceKm = Math.round(rawDistanceKm * 100) / 100;

  return { coords, distanceKm, walkMinutes, hillWarning, snapped };
}

function warningForZone(zone: HillZone): string {
  switch (zone) {
    case "vomero":
      return VOMERO_HILL_WARNING;
    case "capodimonte":
      return CAPODIMONTE_HILL_WARNING;
    case "posillipo":
      return POSILLIPO_HILL_WARNING;
  }
}

/**
 * Builds a street-snapped Naples pedestrian polyline between two points using
 * Dijkstra over the historic & seafront street graph, gracefully falling back
 * to a direct segment for day trips or out-of-city coordinates (>450m from graph).
 */
export function buildWalkingPath(from: RouteEndpoint, to: RouteEndpoint): [number, number][] {
  return computeLegInternal(from, to).coords;
}

/**
 * Computes street-snapped walking legs, combined polyline, total distance (km, 1 decimal),
 * total walking time (minutes at ~4.5 km/h plus hill climb penalty), and deduplicated
 * steep-climb hints for an ordered list of itinerary stops.
 */
export function computeDayWalkSummary(stops: readonly Spot[]): DayWalkSummary {
  if (stops.length === 0) {
    return { legs: [], polyline: [], totalKm: 0, totalMinutes: 0, hillWarnings: [] };
  }
  if (stops.length === 1) {
    return {
      legs: [],
      polyline: [[stops[0].lng, stops[0].lat]],
      totalKm: 0,
      totalMinutes: 0,
      hillWarnings: [],
    };
  }

  const legs: WalkLeg[] = [];
  const polyline: [number, number][] = [];
  const warningSet = new Set<string>();
  let rawTotalKm = 0;
  let totalMinutes = 0;

  for (let i = 0; i < stops.length - 1; i++) {
    const from = stops[i];
    const to = stops[i + 1];
    const res = computeLegInternal(from, to);

    legs.push({
      fromId: from.id,
      toId: to.id,
      coords: res.coords,
      distanceKm: res.distanceKm,
      walkMinutes: res.walkMinutes,
      hillWarning: res.hillWarning,
      snapped: res.snapped,
    });

    rawTotalKm += polylineDistanceKm(res.coords);
    totalMinutes += res.walkMinutes;
    if (res.hillWarning) warningSet.add(res.hillWarning);

    for (let j = 0; j < res.coords.length; j++) {
      const pt = res.coords[j];
      const prev = polyline[polyline.length - 1];
      if (!prev || prev[0] !== pt[0] || prev[1] !== pt[1]) {
        polyline.push(pt);
      }
    }
  }

  return {
    legs,
    polyline,
    totalKm: Math.round(rawTotalKm * 10) / 10,
    totalMinutes,
    hillWarnings: [...warningSet],
  };
}

/**
 * Estimates street-snapped walking distance (km), duration (minutes), and any
 * steep-climb hint from a live origin coordinate (user GPS or previous stop) to a target Spot.
 */
export function estimateWalkBetween(from: LngLatPoint, to: Spot): WalkEstimate {
  const res = computeLegInternal(from, to);
  return {
    distanceKm: res.distanceKm,
    walkMinutes: res.walkMinutes,
    hillWarning: res.hillWarning,
  };
}
