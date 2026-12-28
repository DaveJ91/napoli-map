// Verified spot data for David and Alejandra's Napoli trip, Fri 15 to Mon 18 Jan 2027.
// Source: /workspace/napoli-map/preview-app/page_source.tsx (SPOTS) and build2.py (geocoded lat/lng).
// Coordinates are verified OpenStreetMap geocodes; do not alter.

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
  /** Itinerary day from Ale's official itinerary. Bonus spots have no day. */
  day?: TripDay;
  /** Scheduled time from the itinerary, e.g. "19:00". */
  time?: string;
  /** Rainy-day backup: joins Saturday when Rainy mode is on. */
  rainyBackup?: boolean;
  /** Outside the city (Vesuvius, Pompeii). Left out of the "All Napoli" framing. */
  dayTrip?: boolean;
  /** Outside the "All Napoli" framing and drawn at regional scale (Vesuvius, Pompeii, Procida). */
  regional?: boolean;
  /** Friend recommendation quote shown on the spot card. */
  friendShoutout?: string;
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
    "lng": 14.2497145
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
    "lng": 14.240248
  },
  {
    "id": "diaz",
    "name": "Diaz Microtorrefazione",
    "cat": "Coffee",
    "address": "Via dei Tribunali 25",
    "area": "Centro Storico",
    "tip": "Mon 15:00, with San Gregorio Armeno nearby. Order a single-origin espresso, tiramisù and a coffee negroni.",
    "caveat": "Closed day differs by listing",
    "maps": "Diaz Microtorrefazione Via dei Tribunali 25 Napoli",
    "lat": 40.8502142,
    "lng": 14.2548599,
    "day": "mon",
    "time": "15:00"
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
    "lng": 14.2316852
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
    "lng": 14.248517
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
    "lng": 14.2440842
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
    "lng": 14.2563281
  },
  {
    "id": "attanasio",
    "name": "Sfogliatelle Attanasio",
    "cat": "Eats",
    "address": "Vico Ferrovia 1",
    "area": "Near Napoli Centrale",
    "tip": "Sat 08:00. Order a hot sfogliatella riccia and add a frolla to compare. They do not sell coffee, so grab one across the street.",
    "caveat": "Friday closure differs by listing",
    "maps": "Sfogliatelle Attanasio Vico Ferrovia 1 Napoli",
    "lat": 40.853221,
    "lng": 14.2689331,
    "day": "sat",
    "time": "08:00",
    "friendShoutout": "Sara's pick: sfogliatella right by Stazione Centrale"
  },
  {
    "id": "poppella",
    "name": "Pasticceria Poppella",
    "cat": "Eats",
    "address": "Via Arena della Sanità 28/29",
    "area": "Rione Sanità",
    "tip": "Rione Sanità flagship, home of the fiocco di neve. Open daily 06:00 to 00:00, right next to the Sun 11:15 Rione Sanità walk and 12:30 Concettina.",
    "maps": "Pasticceria Poppella Via Arena della Sanità 28 Napoli",
    "lat": 40.857393,
    "lng": 14.2535798,
    "day": "sun",
    "time": "10:30",
    "friendShoutout": "Sara & Yithzak's pick: 'Never tasted anything like it'"
  },
  {
    "id": "esterina",
    "name": "Antica Pizza Fritta da Zia Esterina Sorbillo",
    "cat": "Eats",
    "address": "Via dei Tribunali 49",
    "area": "Centro Storico, Forcella",
    "tip": "Mon 14:15. Classic pizza fritta: order the classic with ricotta, provola, cicoli, black pepper and tomato. Closed Sundays.",
    "maps": "Sorbillo Zia Esterina Via dei Tribunali 49 Napoli",
    "lat": 40.8507541,
    "lng": 14.2564314,
    "day": "mon",
    "time": "14:15",
    "caveat": "Closed Sundays",
    "friendShoutout": "Sara's pick for pizza fritta"
  },
  {
    "id": "michele",
    "name": "L'Antica Pizzeria da Michele",
    "cat": "Pizza",
    "address": "Via Cesare Sersale 1",
    "area": "Forcella, near Porta Nolana",
    "tip": "Fri 21:30, go straight there after landing. Order a Margherita with double mozzarella and share a marinara. Closes between 22:00 and 23:00.",
    "starter": true,
    "maps": "L'Antica Pizzeria da Michele Via Cesare Sersale 1 Napoli",
    "lat": 40.8497493,
    "lng": 14.263352,
    "day": "fri",
    "time": "21:30",
    "friendShoutout": "Backed by Sara"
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
    "friendShoutout": "Dominik's most memorable pizza in Naples"
  },
  {
    "id": "kalo",
    "name": "50 Kalò",
    "cat": "Pizza",
    "address": "Piazza della Repubblica 2",
    "area": "Mergellina",
    "tip": "Booked for Sat 19:00. Order the frittatina di bucatini, the 50 Kalò marinara with escarole, and a margherita con bufala. Go to Piazza della Repubblica 2, not the Piazza Sannazaro branch.",
    "starter": true,
    "maps": "50 Kalò Piazza della Repubblica 2 Napoli",
    "lat": 40.8317029,
    "lng": 14.2255084,
    "day": "sat",
    "time": "19:00",
    "caveat": "Booked",
    "friendShoutout": "Backed by Sara"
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
    "lng": 14.2463847
  },
  {
    "id": "ovo",
    "name": "Castel dell'Ovo",
    "cat": "Sights",
    "address": "Borgo Marinari",
    "area": "Waterfront",
    "tip": "Sat 16:15. Start here and walk the Lungomare west towards Mergellina, with sunset around 17:00.",
    "maps": "Castel dell'Ovo Napoli",
    "lat": 40.8277417,
    "lng": 14.2480285,
    "day": "sat",
    "time": "16:15"
  },
  {
    "id": "elmo",
    "name": "Castel Sant'Elmo",
    "cat": "Sights",
    "address": "Via Tito Angelini 22",
    "area": "Vomero",
    "tip": "Sun 15:30. Star-shaped hilltop fortress with the best view in Naples. Catch the sunset around 17:00, then walk down the Pedamentina, 400+ steps, before dark.",
    "maps": "Castel Sant'Elmo Via Tito Angelini 22 Napoli",
    "lat": 40.8437067,
    "lng": 14.2392516,
    "day": "sun",
    "time": "15:30"
  },
  {
    "id": "sansevero",
    "name": "Cappella Sansevero",
    "cat": "Sights",
    "address": "Via Francesco de Sanctis 19/21",
    "area": "Centro Storico",
    "tip": "Mon 16:15. Home of the Veiled Christ. Booking is obligatory, and online tickets open 60 days ahead.",
    "caveat": "Book ahead",
    "maps": "Cappella Sansevero Via Francesco de Sanctis 19 Napoli",
    "lat": 40.8492993,
    "lng": 14.2549332,
    "day": "mon",
    "time": "16:15"
  },
  {
    "id": "sotterranea",
    "name": "Napoli Sotterranea",
    "cat": "Sights",
    "address": "Piazza San Gaetano 68",
    "area": "Centro Storico",
    "tip": "Rainy-day backup. Underground Greek and Roman aqueducts beneath Centro Storico. Tours leave from the entrance on Piazza San Gaetano. In Rainy mode it joins Saturday in place of Vesuvius.",
    "maps": "Napoli Sotterranea Piazza San Gaetano Napoli",
    "lat": 40.8510787,
    "lng": 14.256847,
    "rainyBackup": true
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
    "lng": 14.2485652
  },
  {
    "id": "damaria",
    "name": "Da Maria, Trattoria Napoletana",
    "cat": "Eats",
    "address": "Vico Tiratoio 7, 80132 Napoli",
    "area": "Quartieri Spagnoli",
    "tip": "Sat 14:00. Order the fish pasta of the day or the off-menu monkfish paccheri, plus polpette and octopus salad. Lunch ends around 15:30.",
    "maps": "Da Maria, Trattoria Napoletana Vico Tiratoio 7, 80132 Napoli",
    "lat": 40.8381453,
    "lng": 14.246264,
    "day": "sat",
    "time": "14:00"
  },
  {
    "id": "maradona",
    "name": "Maradona Mural, Largo Maradona",
    "cat": "Sights",
    "address": "Largo Maradona, Via Emanuele de Deo, Quartieri Spagnoli, 80132 Napoli",
    "area": "Quartieri Spagnoli",
    "tip": "Sat 15:00. The 1990 Diego Maradona mural, restored and reopened in November 2026, with fans, flags and shrines beneath it.",
    "caveat": "Restored Nov 2026",
    "maps": "Maradona Mural, Largo Maradona Largo Maradona, Via Emanuele de Deo, Quartieri Spagnoli, 80132 Napoli",
    "lat": 40.841403,
    "lng": 14.245246,
    "day": "sat",
    "time": "15:00",
    "friendShoutout": "Yithzak's must-do photo stop"
  },
  {
    "id": "vesuvius",
    "name": "Mount Vesuvius Crater",
    "cat": "Sights",
    "address": "Gran Cono del Vesuvio, Parco Nazionale del Vesuvio",
    "area": "Day Trip",
    "tip": "Sat 08:45, crater entry around 10:30. Book online. Circumvesuviana to Ercolano Scavi, then the shuttle to Piazzale Quota 1000 and a steep 20 to 30 minute walk to the rim. The crater closes in rain.",
    "caveat": "Crater closes in rain",
    "maps": "Vesuvio Gran Cono cratere",
    "lat": 40.8213963,
    "lng": 14.4261967,
    "day": "sat",
    "time": "08:45",
    "dayTrip": true
  },
  {
    "id": "sanita",
    "name": "Rione Sanità & Palazzo dello Spagnolo",
    "cat": "Sights",
    "address": "Via Vergini 19, Rione Sanità, 80137 Napoli",
    "area": "Rione Sanità",
    "tip": "Sun 11:15. Rione Sanità walk: the double staircase of Palazzo dello Spagnolo and the church of Santa Maria della Sanità.",
    "maps": "Rione Sanità & Palazzo dello Spagnolo Via Vergini 19, Rione Sanità, 80137 Napoli",
    "lat": 40.8567388,
    "lng": 14.2543427,
    "day": "sun",
    "time": "11:15"
  },
  {
    "id": "concettina",
    "name": "Concettina ai Tre Santi",
    "cat": "Pizza",
    "address": "Via Arena della Sanità 7bis, Rione Sanità, 80137 Napoli",
    "area": "Rione Sanità",
    "tip": "Sun 12:30, World Pizza Day. Book ahead on +39 081 290037. Order the Fondazione San Gennaro, a frittatina alla genovese, and share the fried pizza.",
    "caveat": "Book ahead",
    "maps": "Concettina ai Tre Santi Via Arena della Sanità 7bis, Rione Sanità, 80137 Napoli",
    "lat": 40.8574315,
    "lng": 14.2523228,
    "day": "sun",
    "time": "12:30",
    "friendShoutout": "Yithzak's #1 pizzeria (bonus points in a Napoli shirt)"
  },
  {
    "id": "carmela",
    "name": "Trattoria da Carmela",
    "cat": "Eats",
    "address": "Via dei Tribunali 376, 80130 Napoli",
    "area": "Centro Storico",
    "tip": "Sun 20:00. Best-rated table on the list, so book ahead. Order pasta alla genovese, paccheri with clams or octopus spaghetti, and tiramisù.",
    "caveat": "Book ahead",
    "maps": "Trattoria da Carmela Via dei Tribunali 376, 80130 Napoli",
    "lat": 40.8500481,
    "lng": 14.254673,
    "day": "sun",
    "time": "20:00"
  },
  {
    "id": "pompeii",
    "name": "Pompeii",
    "cat": "Sights",
    "address": "Porta Marina ticket office, Via Villa dei Misteri, 80045 Pompei",
    "area": "Day Trip",
    "tip": "Mon 08:15, doors open 09:00. Circumvesuviana to Pompei Scavi - Villa dei Misteri. Three hours covers the highlights: the Forum, the Stabian Baths, the House of the Faun and the Villa of the Mysteries.",
    "maps": "Pompei Scavi Villa dei Misteri Porta Marina",
    "lat": 40.7484812,
    "lng": 14.4819266,
    "day": "mon",
    "time": "08:15",
    "dayTrip": true
  },
  {
    "id": "lego",
    "name": "LEGO Certified Store Napoli",
    "cat": "Sights",
    "address": "Via Alessandro Scarlatti 110",
    "area": "Vomero",
    "tip": "Open daily 10:00 to 20:00, including Sunday. A 7-minute walk from Castel Sant'Elmo: a great stop before heading down the Pedamentina steps on Sunday, or a cosy rainy-day detour.",
    "caveat": "Daily 10:00 to 20:00",
    "maps": "LEGO Certified Store Via Alessandro Scarlatti 110 Napoli",
    "lat": 40.8438658,
    "lng": 14.2302157
  },
  {
    "id": "molo_beverello",
    "name": "Molo Beverello",
    "cat": "Sights",
    "address": "Molo Beverello, Via Acton, 80133 Napoli",
    "area": "Waterfront",
    "tip": "Procida detour, sunny Sunday. 09:00 hydrofoil out to Procida and 15:00 boat back: €17.40 each way, 30 to 40 minutes across the bay.",
    "caveat": "Procida detour",
    "maps": "Molo Beverello Molo Beverello, Via Acton, 80133 Napoli",
    "lat": 40.8373523,
    "lng": 14.25475
  },
  {
    "id": "corricella",
    "name": "Marina Corricella & Terra Murata, Procida",
    "cat": "Sights",
    "address": "Marina Corricella, Terra Murata, 80079 Procida (NA)",
    "area": "Procida",
    "tip": "Procida detour, 10:00. Pastel harbour houses stacked above the fishing boats of Marina Corricella, with the fortified walls of Terra Murata just uphill.",
    "caveat": "Procida detour",
    "maps": "Marina Corricella & Terra Murata, Procida Marina Corricella, Terra Murata, 80079 Procida (NA)",
    "lat": 40.7616227,
    "lng": 14.0290472,
    "dayTrip": true,
    "regional": true
  },
  {
    "id": "caracale",
    "name": "Ristorante Caracalé, Procida",
    "cat": "Eats",
    "address": "Via Marina Corricella 62, 80079 Procida (NA)",
    "area": "Procida",
    "tip": "Procida detour, 12:30. Seafood lunch on the harbour terrace above Marina Corricella. Open weekends only in winter, so it suits a Sunday.",
    "caveat": "Weekends only in winter",
    "maps": "Ristorante Caracalé, Procida Via Marina Corricella 62, 80079 Procida (NA)",
    "lat": 40.7617549,
    "lng": 14.0304745,
    "dayTrip": true,
    "regional": true
  },
  {
    "id": "avpn",
    "name": "AVPN Scuola di Pizza",
    "cat": "Pizza",
    "address": "Via Capodimonte 19/a, 80131 Napoli",
    "area": "Capodimonte",
    "tip": "Optional stop. Official headquarters of the Associazione Verace Pizza Napoletana, home of the Pizzaiolo Napoletano per un Giorno pizza-making class.",
    "caveat": "Optional stop",
    "maps": "AVPN Scuola di Pizza Via Capodimonte 19/a, 80131 Napoli",
    "lat": 40.8675337,
    "lng": 14.2485397
  },
  {
    "id": "con_mollica",
    "name": "Con Mollica o Senza",
    "cat": "Eats",
    "address": "Via Pignasecca 29, 80134 Napoli",
    "area": "Centro Storico",
    "tip": "Optional stop. Donato De Caprio's famous Pignasecca salumeria and panini counter, piled with prosciutti and cured meats.",
    "caveat": "Optional stop",
    "maps": "Con Mollica o Senza Via Pignasecca 29, 80134 Napoli",
    "lat": 40.8455537,
    "lng": 14.2480722,
    "friendShoutout": "Dominik's panini pick"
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
  },
  {
    "id": "sanita",
    "label": "Rione Sanità",
    "lat": 40.8572,
    "lng": 14.2534,
    "span": 1100,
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

/** Day titles from Ale's official itinerary. */
export const DAY_TITLES: Record<TripDay, string> = {
  fri: "Land, drop bags, eat pizza",
  sat: "Volcano, Maradona, serious pizza",
  sun: "World Pizza Day",
  mon: "Pompeii and one last masterpiece",
};

/** Stop order for each day, from Ale's official itinerary. Spots moved to a day later are added at the end. */
export const DAY_STOP_ORDER: Record<TripDay, string[]> = {
  fri: ["michele"],
  sat: ["attanasio", "vesuvius", "damaria", "maradona", "ovo", "kalo"],
  sun: ["poppella", "sanita", "concettina", "elmo", "carmela"],
  mon: ["pompeii", "esterina", "diaz", "sansevero"],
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
