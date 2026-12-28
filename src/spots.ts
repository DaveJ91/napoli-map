// Verified spot data for David and Alejandra's Napoli trip, Fri 15 to Mon 18 Jan 2027.
// Source: /workspace/napoli-map/preview-app/page_source.tsx (SPOTS) and build2.py (geocoded lat/lng).
// Coordinates are the OpenStreetMap geocodes used to place the prototype pins; do not alter.

export type Cat = "Pizza" | "Coffee" | "Eats" | "Sights";

export type TripDay = "fri" | "sat" | "sun" | "mon";

export type Spot = {
  id: string;
  name: string;
  cat: Cat;
  address: string;
  area: string;
  tip: string;
  caveat?: string;
  starter?: boolean;
  maps: string;
  lat: number;
  lng: number;
  /** Draft itinerary day. Easy to change once the final itinerary is set. */
  day?: TripDay;
};

export const SPOTS: Spot[] = [
  {
    "id": "mexico",
    "name": "Caffè Mexico",
    "cat": "Coffee",
    "address": "Piazza Dante 86",
    "area": "Piazza Dante",
    "tip": "Classic Passalacqua counter shot. Say \"senza zucchero\" if you don't want it pre-sweetened.",
    "maps": "Caffè Mexico Piazza Dante 86 Napoli",
    "lat": 40.849374,
    "lng": 14.2497145,
    "day": "sat"
  },
  {
    "id": "sansone",
    "name": "Caffè Sansone",
    "cat": "Coffee",
    "address": "Corso Vittorio Emanuele 610",
    "area": "Corso Vittorio Emanuele",
    "tip": "Specialty micro-roastery on the hill road above Chiaia.",
    "caveat": "Closes 2 PM Sun",
    "maps": "Caffè Sansone Corso Vittorio Emanuele 610 Napoli",
    "lat": 40.839547,
    "lng": 14.240248,
    "day": "sun"
  },
  {
    "id": "diaz",
    "name": "Diaz Microtorrefazione",
    "cat": "Coffee",
    "address": "Via dei Tribunali 25",
    "area": "Centro Storico",
    "tip": "Specialty micro-roaster on Via dei Tribunali, a few doors from Sorbillo.",
    "caveat": "Closed day differs by listing",
    "maps": "Diaz Microtorrefazione Via dei Tribunali 25 Napoli",
    "lat": 40.8502142,
    "lng": 14.2548599,
    "day": "sat"
  },
  {
    "id": "venti",
    "name": "Ventimetriquadri",
    "cat": "Coffee",
    "address": "Via Gianlorenzo Bernini 64/a",
    "area": "Vomero",
    "tip": "Third-wave specialty coffee and pour-over in Vomero.",
    "caveat": "Closed day differs by listing",
    "maps": "Ventimetriquadri Via Gianlorenzo Bernini 64 Napoli",
    "lat": 40.8453234,
    "lng": 14.2316852,
    "day": "mon"
  },
  {
    "id": "professore",
    "name": "Il Vero Bar del Professore",
    "cat": "Coffee",
    "address": "Piazza Trieste e Trento 46",
    "area": "Piazza Trieste e Trento",
    "tip": "Famous for caffè alla nocciola, espresso with hazelnut crema.",
    "maps": "Il Vero Bar del Professore Piazza Trieste e Trento 46 Napoli",
    "lat": 40.83762,
    "lng": 14.248517,
    "day": "mon"
  },
  {
    "id": "mattonella",
    "name": "Osteria della Mattonella",
    "cat": "Eats",
    "address": "Via Giovanni Nicotera 13",
    "area": "Pizzofalcone, by Quartieri Spagnoli",
    "tip": "Classic pasta alla Genovese and spaghetti alle vongole.",
    "caveat": "Sun lunch only",
    "maps": "Osteria della Mattonella Via Giovanni Nicotera 13 Napoli",
    "lat": 40.8366061,
    "lng": 14.2440842,
    "day": "sun"
  },
  {
    "id": "tandem",
    "name": "Tandem",
    "cat": "Eats",
    "address": "Via Giovanni Paladino 51",
    "area": "Centro Storico",
    "tip": "Slow-cooked ragù alla Napoletana, and the cuzzetiello: hollowed bread filled with ragù.",
    "maps": "Tandem Via Giovanni Paladino 51 Napoli",
    "lat": 40.8482364,
    "lng": 14.2563281,
    "day": "sat"
  },
  {
    "id": "attanasio",
    "name": "Sfogliatelle Attanasio",
    "cat": "Eats",
    "address": "Vico Ferrovia 1",
    "area": "Near Napoli Centrale",
    "tip": "Iconic hot sfogliatelle: compare the crisp riccia with the softer frolla.",
    "caveat": "Friday closure differs by listing",
    "maps": "Sfogliatelle Attanasio Vico Ferrovia 1 Napoli",
    "lat": 40.853221,
    "lng": 14.2689331,
    "day": "mon"
  },
  {
    "id": "poppella",
    "name": "Pasticceria Poppella",
    "cat": "Eats",
    "address": "Via Santa Brigida 69/70",
    "area": "San Ferdinando",
    "tip": "Home of the Fiocco di Neve brioche.",
    "maps": "Pasticceria Poppella Via Santa Brigida 69 Napoli",
    "lat": 40.8390578,
    "lng": 14.24905,
    "day": "fri"
  },
  {
    "id": "esterina",
    "name": "Antica Pizza Fritta da Zia Esterina Sorbillo",
    "cat": "Eats",
    "address": "Via dei Tribunali 49",
    "area": "Centro Storico, Forcella",
    "tip": "Classic pizza fritta. Other branches are on Piazza Trieste e Trento and Spaccanapoli.",
    "maps": "Sorbillo Zia Esterina Via dei Tribunali 49 Napoli",
    "lat": 40.8507541,
    "lng": 14.2564314,
    "day": "sat"
  },
  {
    "id": "michele",
    "name": "L'Antica Pizzeria da Michele",
    "cat": "Pizza",
    "address": "Via Cesare Sersale 1",
    "area": "Forcella, near Porta Nolana",
    "tip": "Iconic Margherita and Marinara. Take a ticket and expect a queue.",
    "starter": true,
    "maps": "L'Antica Pizzeria da Michele Via Cesare Sersale 1 Napoli",
    "lat": 40.8497493,
    "lng": 14.263352,
    "day": "fri"
  },
  {
    "id": "sorbillo",
    "name": "Gino e Toto Sorbillo",
    "cat": "Pizza",
    "address": "Via dei Tribunali 32",
    "area": "Centro Storico",
    "tip": "Legendary Centro Storico Margherita. Go early or expect a line.",
    "starter": true,
    "maps": "Gino Sorbillo Via dei Tribunali 32 Napoli",
    "lat": 40.8503878,
    "lng": 14.2553401,
    "day": "sat"
  },
  {
    "id": "kalo",
    "name": "50 Kalò",
    "cat": "Pizza",
    "address": "Piazza Sannazaro 201/b",
    "area": "Mergellina",
    "tip": "Modern dough master near the Mergellina waterfront.",
    "starter": true,
    "maps": "50 Kalò Piazza Sannazaro 201 Napoli",
    "lat": 40.8283858,
    "lng": 14.2200661,
    "day": "sun"
  },
  {
    "id": "starita",
    "name": "Pizzeria Starita a Materdei",
    "cat": "Pizza",
    "address": "Via Materdei 27/28",
    "area": "Materdei",
    "tip": "Historic neighbourhood favourite, famous for the Montanara.",
    "caveat": "Sun dinner only",
    "starter": true,
    "maps": "Pizzeria Starita Via Materdei 28 Napoli",
    "lat": 40.8559192,
    "lng": 14.2463847,
    "day": "sun"
  },
  {
    "id": "ovo",
    "name": "Castel dell'Ovo",
    "cat": "Sights",
    "address": "Borgo Marinari",
    "area": "Waterfront",
    "tip": "Waterfront fortress on its rocky islet and causeway off the Lungomare.",
    "maps": "Castel dell'Ovo Napoli",
    "lat": 40.8277417,
    "lng": 14.2480285,
    "day": "sun"
  },
  {
    "id": "elmo",
    "name": "Castel Sant'Elmo",
    "cat": "Sights",
    "address": "Via Tito Angelini 22",
    "area": "Vomero",
    "tip": "Star-shaped hilltop fortress with the sunset view over Spaccanapoli and Vesuvius.",
    "maps": "Castel Sant'Elmo Via Tito Angelini 22 Napoli",
    "lat": 40.8437067,
    "lng": 14.2392516,
    "day": "sun"
  },
  {
    "id": "sansevero",
    "name": "Cappella Sansevero",
    "cat": "Sights",
    "address": "Via Francesco de Sanctis 19/21",
    "area": "Centro Storico",
    "tip": "Home of the Veiled Christ. Booking is obligatory, and online tickets open 60 days ahead.",
    "caveat": "Book ahead",
    "maps": "Cappella Sansevero Via Francesco de Sanctis 19 Napoli",
    "lat": 40.8492993,
    "lng": 14.2549332,
    "day": "sat"
  },
  {
    "id": "sotterranea",
    "name": "Napoli Sotterranea",
    "cat": "Sights",
    "address": "Piazza San Gaetano 68",
    "area": "Centro Storico",
    "tip": "Underground Greek and Roman aqueducts beneath Centro Storico. Tours leave from the entrance on Piazza San Gaetano.",
    "maps": "Napoli Sotterranea Piazza San Gaetano Napoli",
    "lat": 40.8510787,
    "lng": 14.256847,
    "day": "sat"
  },
  {
    "id": "plebiscito",
    "name": "Piazza del Plebiscito",
    "cat": "Sights",
    "address": "Piazza del Plebiscito",
    "area": "Between Via Toledo and the bay",
    "tip": "The great square with the curved colonnade of San Francesco di Paola, beside the Royal Palace.",
    "maps": "Piazza del Plebiscito Napoli",
    "lat": 40.8358559,
    "lng": 14.2485652,
    "day": "fri"
  }
];

export const CATS: ("All" | Cat)[] = ["All", "Pizza", "Coffee", "Eats", "Sights"];

export type Preset = {
  id: string;
  label: string;
  lat: number;
  lng: number;
  /** Visible width in metres, from the prototype's neighbourhood presets. */
  span: number;
  pitch: number;
  bearing: number;
};

// Neighbourhood presets converted from the prototype's local metre coordinates
// (origin 40.8400 N, 14.2450 E) back to lat/lng.
export const PRESETS: Preset[] = [
  {
    "id": "all",
    "label": "All Napoli",
    "lat": 40.819199,
    "lng": 14.294871,
    "span": 25000,
    "pitch": 38,
    "bearing": 0
  },
  {
    "id": "centro",
    "label": "Centro Storico",
    "lat": 40.849948,
    "lng": 14.25628,
    "span": 1500,
    "pitch": 52,
    "bearing": -18
  },
  {
    "id": "spagnoli",
    "label": "Quartieri Spagnoli",
    "lat": 40.842984,
    "lng": 14.245712,
    "span": 1300,
    "pitch": 52,
    "bearing": -18
  },
  {
    "id": "water",
    "label": "Waterfront",
    "lat": 40.832313,
    "lng": 14.245712,
    "span": 2300,
    "pitch": 50,
    "bearing": -10
  },
  {
    "id": "vomero",
    "label": "Vomero",
    "lat": 40.844703,
    "lng": 14.234907,
    "span": 1700,
    "pitch": 52,
    "bearing": -18
  }
];

export const TRIP_DAYS: { id: TripDay; pill: string; badge: string }[] = [
  { id: "fri", pill: "Fri 15", badge: "Fri 15 Jan" },
  { id: "sat", pill: "Sat 16", badge: "Sat 16 Jan" },
  { id: "sun", pill: "Sun 17", badge: "Sun 17 Jan" },
  { id: "mon", pill: "Mon 18", badge: "Mon 18 Jan" },
];

/** Draft stop order for each day. Spots moved to a day later are added at the end. */
export const DAY_STOP_ORDER: Record<TripDay, string[]> = {
  "fri": [
    "michele",
    "poppella",
    "plebiscito"
  ],
  "sat": [
    "mexico",
    "diaz",
    "sansevero",
    "sotterranea",
    "sorbillo",
    "tandem",
    "esterina"
  ],
  "sun": [
    "sansone",
    "mattonella",
    "ovo",
    "kalo",
    "elmo",
    "starita"
  ],
  "mon": [
    "attanasio",
    "professore",
    "venti"
  ]
};

export function isTripDay(v: unknown): v is TripDay {
  return v === "fri" || v === "sat" || v === "sun" || v === "mon";
}

export type OpeningNote = { spotId: string; name: string; note: string };

// "Opening days, Fri 15 to Mon 18 Jan" table from the prototype page.
export const OPENING_NOTES: OpeningNote[] = [
  { spotId: "sansone", name: "Caffè Sansone", note: "Open Sunday until 2 PM (official site). Monday to Saturday 7 AM to 8 PM." },
  { spotId: "attanasio", name: "Sfogliatelle Attanasio", note: "Some guides list it closed on Friday, others show it open. Plan it for Saturday to Monday to be safe." },
  { spotId: "diaz", name: "Diaz Microtorrefazione", note: "Listings disagree on the closed day: some say Thursday, one says Sunday, and none confirmed Friday." },
  { spotId: "venti", name: "Ventimetriquadri", note: "Mapped at Via Gianlorenzo Bernini 64/a. Listings show it open on Monday; one lists Friday closed." },
  { spotId: "mattonella", name: "Osteria della Mattonella", note: "Sunday lunch only, 1 PM to 3:30 PM (OpenStreetMap)." },
  { spotId: "starita", name: "Pizzeria Starita a Materdei", note: "Sunday dinner only, from 7 PM (OpenStreetMap)." },
  { spotId: "sansevero", name: "Cappella Sansevero", note: "Open every day 9 AM to 7 PM except Tuesday, so open all four trip days. Booking required." },
];

export function mapsUrl(s: Spot): string {
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(s.maps);
}
