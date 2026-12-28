// Verified spot data for David & Ale's Sogni di Napoli trip, Fri 15 to Mon 18 Jan 2027.
// Source: /workspace/napoli-map/preview-app/page_source.tsx (SPOTS) and build2.py (geocoded lat/lng).
// Coordinates are verified OpenStreetMap geocodes; do not alter.

export type Cat = "Pizza" | "Coffee" | "Gelato" | "Eats" | "Markets" | "Wine" | "Spas" | "Viewpoints" | "Sights";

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
  /** Only shown on the map when Rainy mode is active (keeps sunny map uncluttered). */
  rainyOnly?: boolean;
  /** Running/park hub shown when the Runs & Parks overlay is toggled on. */
  runPark?: boolean;
  /** Curated gallery/shop shown when the Galleries & Shops toggle is on. */
  shopGallery?: boolean;
  /** Opt-in local novelty/pick shown when Local Novelties toggle is on. */
  novelty?: boolean;
  /** Cosy January winter refuge (tagged on existing or opt-in spots). */
  cosyJanuary?: boolean;
  /** Shown when Cosy January or Rainy mode is on (keeps sunny default map calm). */
  cosyOnly?: boolean;
  /** Subtle elevation callout for hilltop spots (e.g. "~250m · funicular recommended"). */
  elevationNote?: string;
  /** Golden-hour & couple selfie framing tip for viewpoints. */
  selfieTip?: string;
  /** Opt-in viewpoint / couple selfie layer. */
  viewpoint?: boolean;
  /** Opt-in Bookshops, Murals & Curiosities layer. */
  curiosity?: boolean;
  /** Opt-in Dioramas & Models layer (indoor rainy-friendly). */
  dioramaModel?: boolean;
  /** Opt-in Protein & Fitness layer. */
  proteinFitness?: boolean;
  /** Verified official booking page (HTTP 200 at verification). */
  bookingUrl?: string;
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
    "caveat": "Closed Sundays",
    "maps": "Diaz Microtorrefazione Via dei Tribunali 25 Napoli",
    "lat": 40.8502142,
    "lng": 14.2548599,
    "day": "mon",
    "time": "15:00"
  },
  {
    "id": "venti",
    "elevationNote": "~215m · Vomero hilltop, funicular recommended",
    "name": "Ventimetriquadri",
    "cat": "Coffee",
    "address": "Via Gianlorenzo Bernini 64/a",
    "area": "Vomero",
    "tip": "Third-wave specialty coffee and pour-over in Vomero.",
    "caveat": "Closed day unclear",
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
    "cosyJanuary": true,
    "name": "Osteria della Mattonella",
    "cat": "Eats",
    "address": "Via Giovanni Nicotera 13",
    "area": "Pizzofalcone, by Quartieri Spagnoli",
    "tip": "Classic pasta alla Genovese and spaghetti alle vongole. Tables are booked same day only, by phone 081 416541 between 11:00 and 13:00.",
    "caveat": "Closed Wed; Sun lunch only 12:30 to 15:30",
    "maps": "Osteria della Mattonella Via Giovanni Nicotera 13 Napoli",
    "lat": 40.8366061,
    "lng": 14.2440842
  },
  {
    "id": "tandem",
    "cosyJanuary": true,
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
    "caveat": "Open Fridays",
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
    "address": "Via dei Tribunali 35",
    "area": "Centro Storico, Forcella",
    "tip": "Mon 14:15. Classic pizza fritta: order the classic with ricotta, provola, cicoli, black pepper and tomato. Open daily 12:00 to 23:30.",
    "maps": "Sorbillo Zia Esterina Via dei Tribunali 35 Napoli",
    "lat": 40.8507541,
    "lng": 14.2564314,
    "day": "mon",
    "time": "14:15",
    "caveat": "Open daily 12:00 to 23:30",
    "friendShoutout": "Sara's pick for pizza fritta"
  },
  {
    "id": "michele",
    "name": "L'Antica Pizzeria da Michele",
    "cat": "Pizza",
    "address": "Via Cesare Sersale 1",
    "area": "Forcella, near Porta Nolana",
    "tip": "Fri 21:30, go straight there after landing. Order a Margherita with double mozzarella and share a marinara. Closes at 23:00.",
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
    "caveat": "Sun lunch 12:00 to 15:30 and dinner 19:00 to 23:30",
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
    "elevationNote": "~250m · Vomero hilltop, funicular recommended",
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
    "time": "16:15",
    "bookingUrl": "https://ticket.museosansevero.it/"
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
    "elevationNote": "1,281m · volcanic summit cone",
    "name": "Mount Vesuvius Crater",
    "cat": "Sights",
    "address": "Gran Cono del Vesuvio, Parco Nazionale del Vesuvio",
    "area": "Day Trip",
    "tip": "Sat 08:45, crater entry around 10:30. Book online. Circumvesuviana to Ercolano Scavi, then the shuttle to Piazzale Quota 1000 and a steep 20 to 30 minute walk to the rim. January access is 09:00 to 15:00. Tickets are named, so bring ID.",
    "caveat": "January access 09:00 to 15:00; closes on orange or higher weather alerts; tickets online only, released 30 days ahead",
    "maps": "Vesuvio Gran Cono cratere",
    "lat": 40.8213963,
    "lng": 14.4261967,
    "day": "sat",
    "time": "08:45",
    "dayTrip": true,
    "bookingUrl": "https://vesuviopark.vivaticket.it/"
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
    "tip": "Mon 08:15, doors open 09:00. Winter hours 09:00 to 17:00, last entry 15:30. Single ticket €26 from 1 Jan 2027. Circumvesuviana to Pompei Scavi - Villa dei Misteri. Three hours covers the highlights: the Forum, the Stabian Baths, the House of the Faun and the Villa of the Mysteries.",
    "maps": "Pompei Scavi Villa dei Misteri Porta Marina",
    "lat": 40.7484812,
    "lng": 14.4819266,
    "day": "mon",
    "time": "08:15",
    "dayTrip": true,
    "bookingUrl": "https://pompeii.vivaticket.it/"
  },
  {
    "id": "lego",
    "elevationNote": "~210m · Vomero hilltop, funicular recommended",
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
    "tip": "Procida detour, sunny Sunday. Caremar winter sailing: 08:55 hydrofoil out to Procida and 14:55 boat back. €17.40 Caremar fare each way plus €3.50 landing tax, 30 to 40 minutes across the bay. Either the Procida detour or the 12:30 Sunday lunch at Concettina, not both.",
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
    "area": "Pignasecca / Montecalvario",
    "tip": "Optional stop. Donato De Caprio's famous Pignasecca salumeria and panini counter, piled with prosciutti and cured meats.",
    "caveat": "Optional stop",
    "maps": "Con Mollica o Senza Via Pignasecca 29, 80134 Napoli",
    "lat": 40.8455537,
    "lng": 14.2480722,
    "friendShoutout": "Dominik's panini pick"
  },
  {
    "id": "gay_odin",
    "name": "Gay-Odin",
    "cat": "Gelato",
    "address": "Via Benedetto Croce 61",
    "area": "Spaccanapoli",
    "tip": "Historic 1894 Neapolitan chocolate house. Order cioccolato foresta and dark chocolate gelato.",
    "maps": "Gay-Odin Via Benedetto Croce 61 Napoli",
    "lat": 40.8482,
    "lng": 14.253
  },
  {
    "id": "casa_infante",
    "name": "Casa Infante",
    "cat": "Gelato",
    "address": "Via Benedetto Croce 47",
    "area": "Spaccanapoli",
    "tip": "100% natural artisan gelato: Sorrento lemon, Vesuvius apricot, babà, sfogliatella, and bright vegan sorbets.",
    "maps": "Casa Infante Via Benedetto Croce 47 Napoli",
    "lat": 40.8484,
    "lng": 14.2525
  },
  {
    "id": "mennella",
    "name": "Mennella Il Gelato",
    "cat": "Gelato",
    "address": "Via Toledo / Piazza Dante",
    "area": "Centro Storico",
    "tip": "1969 local institution making buffalo-milk gelato, Bronte pistachio, Giffoni hazelnut, and thick whipped panna.",
    "maps": "Mennella Il Gelato Piazza Dante Napoli",
    "lat": 40.8489,
    "lng": 14.2504
  },
  {
    "id": "bilancione",
    "elevationNote": "~135m · Posillipo ridge",
    "name": "Gelateria Bilancione",
    "cat": "Gelato",
    "address": "Via Posillipo 238",
    "area": "Posillipo",
    "tip": "1977 hilltop classic with sweeping Bay of Naples and Vesuvius views. Great reward after a Posillipo run.",
    "maps": "Gelateria Bilancione Via Posillipo 238 Napoli",
    "lat": 40.8109,
    "lng": 14.2055
  },
  {
    "id": "pignasecca",
    "name": "Mercato della Pignasecca",
    "cat": "Markets",
    "address": "Via Pignasecca",
    "area": "Quartieri Spagnoli",
    "tip": "Lively street market for fresh fruit, mangoes, and winter citrus. Best before 10:00, bring small cash.",
    "caveat": "Mon to Sat 08:00 to 14:00",
    "maps": "Mercato della Pignasecca Napoli",
    "lat": 40.8473,
    "lng": 14.2471
  },
  {
    "id": "antignano",
    "elevationNote": "~215m · Vomero hilltop, funicular recommended",
    "name": "Mercato di Antignano",
    "cat": "Markets",
    "address": "Via Antignano",
    "area": "Vomero",
    "tip": "Clean hilltop Vomero market with generous fruit stalls for ripe mangoes, blood oranges, and local produce.",
    "caveat": "Mon to Sat 07:00 to 14:00",
    "maps": "Mercato di Antignano Via Antignano Napoli",
    "lat": 40.8472,
    "lng": 14.229
  },
  {
    "id": "porta_nolana",
    "name": "Mercato di Porta Nolana",
    "cat": "Markets",
    "address": "Piazza Nolana",
    "area": "Porta Nolana",
    "tip": "Old-school neighbourhood produce and fish market open Sunday morning too. Great for fruit and street energy.",
    "caveat": "Mon to Sat 07:00 to 14:00, Sun 08:00 to 14:00",
    "maps": "Mercato di Porta Nolana Piazza Nolana Napoli",
    "lat": 40.8511,
    "lng": 14.2673
  },
  {
    "id": "upnea",
    "name": "Salumeria UPnea",
    "cat": "Wine",
    "address": "Via San Giovanni Maggiore Pignatelli 34",
    "area": "Centro Storico",
    "tip": "Smoked buffalo mozzarella, Campanian salumi, prosciutto, and generous local wine tasting boards.",
    "maps": "Salumeria UPnea Via San Giovanni Maggiore Pignatelli 34 Napoli",
    "lat": 40.8468,
    "lng": 14.2557
  },
  {
    "id": "enoteca_belledonne",
    "name": "Enoteca Belledonne",
    "cat": "Wine",
    "address": "Vico Belledonne a Chiaia 18",
    "area": "Chiaia",
    "tip": "Historic 1960s Chiaia enoteca run by the Scognamillo brothers. Italian and Spanish cured meats, Altamura crostoni, and Campanian pours.",
    "caveat": "Wine bar Fri to Sat 16:30 to 01:00, Sun 18:30 to 00:00",
    "maps": "Enoteca Belledonne Vico Belledonne a Chiaia 18 Napoli",
    "lat": 40.8351273,
    "lng": 14.2394275
  },
  {
    "id": "oak_napoli",
    "name": "OAK Wine and Craft Beer Bar",
    "cat": "Wine",
    "address": "Vico della Quercia 10",
    "area": "Centro Storico",
    "tip": "Lively little wooden-counter wine and craft beer bar two steps off Via Toledo with natural pours and salumi boards.",
    "caveat": "Daily from 15:00 (Fri to Sat until midnight)",
    "maps": "OAK Vico della Quercia 10 Napoli",
    "lat": 40.8471357,
    "lng": 14.250357
  },
  {
    "id": "vineria_bandita",
    "elevationNote": "~210m · Vomero hilltop, funicular recommended",
    "name": "Vineria Bandita",
    "cat": "Wine",
    "address": "Via Michele Kerbaker 57",
    "area": "Vomero",
    "tip": "Intimate Vomero natural-wine bar pouring small-producer artisanal bottles alongside cheese and prosciutto.",
    "caveat": "Closed Mon; open Fri to Sun 18:00 to 00:30",
    "maps": "Vineria Bandita Via Michele Kerbaker 57 Napoli",
    "lat": 40.844468,
    "lng": 14.232614
  },
  {
    "id": "jamon",
    "name": "Jamon",
    "cat": "Wine",
    "address": "Piazza San Domenico Maggiore",
    "area": "Centro Storico",
    "tip": "Tiny piazza gem for curated Italian wines, hand-carved prosciutto, and aged Campanian cheeses.",
    "maps": "Jamon Piazza San Domenico Maggiore Napoli",
    "lat": 40.8486,
    "lng": 14.2546
  },
  {
    "id": "wine_ammor",
    "name": "Wine & Ammor",
    "cat": "Wine",
    "address": "Vico Lungo del Gelso 45",
    "area": "Quartieri Spagnoli",
    "tip": "Preserved 1820 herbalist shop pouring Campanian wines with Parma ham and fresh buffalo mozzarella.",
    "maps": "Wine & Ammor Vico Lungo del Gelso 45 Napoli",
    "lat": 40.8407,
    "lng": 14.2468
  },
  {
    "id": "pausilya",
    "elevationNote": "~35m · Posillipo coastal cliff",
    "name": "Pausilya Therme di Donn'Anna",
    "cat": "Spas",
    "address": "Via Posillipo 19",
    "area": "Posillipo",
    "tip": "Sea-view mineral spring day spa beside Palazzo Donn'Anna. 2-hour sauna, steam, cold plunge, and thermal pools (€50).",
    "caveat": "Advance booking recommended",
    "maps": "Pausilya Therme di Donn'Anna Via Posillipo 19 Napoli",
    "lat": 40.8208,
    "lng": 14.2143,
    "rainyBackup": true
  },
  {
    "id": "terme_agnano",
    "name": "Terme di Agnano & Stufe di San Germano",
    "cat": "Spas",
    "address": "Via Agnano agli Astroni 24",
    "area": "Agnano",
    "tip": "Six indoor/outdoor volcanic thermal pools (35 to 40°C), two Finnish saunas, and natural volcanic cave saunas. From €35.",
    "caveat": "Closed Mon; open until 01:00 Fri to Sat; booking required",
    "maps": "Terme di Agnano Via Agnano agli Astroni 24 Napoli",
    "lat": 40.8318,
    "lng": 14.1704,
    "rainyBackup": true,
    "regional": true
  },
  {
    "id": "stufe_nerone",
    "cosyJanuary": true,
    "name": "Terme Stufe di Nerone",
    "cat": "Spas",
    "address": "Via Stufe di Nerone 37, Bacoli",
    "area": "Campi Flegrei",
    "tip": "80°C volcanic springs and 53°C natural rock steam caves. €40 day entry (evening discount not confirmed), magical in January rain.",
    "caveat": "Closed Wed; winter 08:00 to 23:00 Mon, Tue, Thu, Fri and 08:00 to 20:00 Sat, Sun; booking required",
    "maps": "Terme Stufe di Nerone Via Stufe di Nerone 37 Bacoli",
    "lat": 40.8274782,
    "lng": 14.0759773,
    "rainyBackup": true,
    "regional": true,
    "dayTrip": true,
    "bookingUrl": "https://www.termestufedinerone.it/en/booking"
  },
  {
    "id": "villa_comunale_lungomare",
    "name": "Villa Comunale & Lungomare 5K",
    "cat": "Sights",
    "address": "Via Francesco Caracciolo",
    "area": "Lungomare",
    "tip": "Flat, breezy seafront run with Vesuvius across the bay. 5.8 km out-and-back from Castel dell'Ovo to Mergellina.",
    "caveat": "Villa Comunale open 07:00 to 21:00 in Jan",
    "maps": "Villa Comunale Via Francesco Caracciolo Napoli",
    "lat": 40.832699,
    "lng": 14.2367967,
    "runPark": true
  },
  {
    "id": "capodimonte",
    "elevationNote": "~150m · Capodimonte royal hilltop",
    "name": "Real Bosco di Capodimonte",
    "cat": "Sights",
    "address": "Via Miano / Porta Grande",
    "area": "Capodimonte",
    "tip": "134 hectares of shaded royal woodland avenues for a quiet 5 to 8 km loop. About 10 minutes' walk from the AVPN pizza school.",
    "caveat": "Bosco open daily 07:00 to 17:00 in Jan",
    "maps": "Real Bosco di Capodimonte Napoli",
    "lat": 40.8742505,
    "lng": 14.2551127,
    "runPark": true
  },
  {
    "id": "virgiliano",
    "elevationNote": "~150m · Posillipo cliffside park",
    "name": "Parco Virgiliano",
    "cat": "Sights",
    "address": "Viale Publio Virgilio Marone",
    "area": "Posillipo",
    "tip": "Cliff-top panoramic park on Posillipo with views over Nisida, Procida, Ischia, Capri, and Vesuvius. Great sunset run finish.",
    "caveat": "Open 07:00 to 21:00 in Jan",
    "maps": "Parco Virgiliano Napoli",
    "lat": 40.7985171,
    "lng": 14.1795057,
    "runPark": true,
    "regional": true
  },
  {
    "id": "escape_napoli",
    "name": "Escape Napoli (English)",
    "cat": "Sights",
    "address": "Via Vittorio Emanuele III 51",
    "area": "Piazza Municipio",
    "tip": "English-language escape room (Enigma of Time) right by Piazza Municipio. Brilliant 60-minute rainy-day backup.",
    "caveat": "Daily by advance reservation",
    "maps": "Escape Napoli Via Vittorio Emanuele III 51 Napoli",
    "lat": 40.8393775,
    "lng": 14.251577,
    "rainyBackup": true,
    "rainyOnly": true,
    "bookingUrl": "https://www.escapenapoli.com/english/book-now"
  },
  {
    "id": "aenigma_escape_room",
    "name": "AENIGMA Escape Room (English)",
    "cat": "Sights",
    "address": "Vico San Geronimo 1",
    "area": "Centro Storico",
    "tip": "English-language escape room off Via Mezzocannone (2097: Escape from Rikers Island). Open late Fri to Sun.",
    "caveat": "Fri to Sun 12:00 to 02:00, booking required",
    "maps": "AENIGMA Escape Room Vico San Geronimo 1 Napoli",
    "lat": 40.8466,
    "lng": 14.25565,
    "rainyBackup": true,
    "rainyOnly": true
  },
  {
    "id": "madre",
    "name": "MADRE, Museo d'Arte Contemporanea Donnaregina",
    "cat": "Sights",
    "address": "Via Luigi Settembrini 79",
    "area": "Centro Storico, near Via dei Tribunali",
    "tip": "Calm, spacious contemporary art inside a restored 19th-century palazzo, with a quiet courtyard, bold colour-drenched installations and a rooftop terrace with a big NAPOLI sign over the old town rooftops. A good rainy-day refuge.",
    "caveat": "Open on all four trip days (Fri 15 to Mon 18 Jan 2027). Closed Tuesdays.",
    "rainyBackup": true,
    "maps": "MADRE, Museo d'Arte Contemporanea Donnaregina Via Luigi Settembrini 79, 80139 Napoli",
    "lat": 40.8551228,
    "lng": 14.2585862,
    "shopGallery": true
  },
  {
    "id": "galleria_umberto",
    "name": "Galleria Umberto I",
    "cat": "Sights",
    "address": "Galleria Umberto I, between Via San Carlo and Via Toledo",
    "area": "San Ferdinando, beside Teatro di San Carlo",
    "tip": "A soaring Belle Époque arcade of glass and iron, opened in 1890, with a great glass dome over the crossing and a patterned marble floor. Cafés, bookshops and everyday shops sit under the galleries.",
    "caveat": "Covered, so it is a lovely rainy-day stop, right between Piazza del Pleb",
    "rainyBackup": true,
    "maps": "Galleria Umberto I Galleria Umberto I, between Via San Carlo and Via Toledo, 80132 Napoli",
    "lat": 40.838514,
    "lng": 14.24924,
    "shopGallery": true
  },
  {
    "id": "marinella",
    "name": "E. Marinella",
    "cat": "Sights",
    "address": "Riviera di Chiaia 287",
    "area": "Chiaia waterfront",
    "tip": "A tiny, legendary shop opened by Eugenio Marinella in 1914 as a 'little corner of England', still in its original Art Nouveau style, with marble doorway, blue awning and walls of hand-finished silk ties and pocket squares.",
    "maps": "E. Marinella Riviera di Chiaia 287, 80121 Napoli",
    "lat": 40.8331767,
    "lng": 14.2408595,
    "shopGallery": true
  },
  {
    "id": "dante_descartes",
    "name": "Libreria Dante & Descartes",
    "cat": "Sights",
    "address": "Piazza del Gesù Nuovo 14",
    "area": "Piazza del Gesù Nuovo, by Santa Chiara",
    "tip": "A beloved independent Neapolitan bookshop of new, used and rare books, run by bookseller and publisher Raimondo Di Maio, with tables of books spilling onto the pavement and shelves packed floor to ceiling. The sign reads 'Libri perduti e ritrovati', lost and found books.",
    "caveat": "Closed Sun; Mon to Sat",
    "maps": "Libreria Dante & Descartes Piazza del Gesù Nuovo 14, 80134 Napoli",
    "lat": 40.846949,
    "lng": 14.2522352,
    "shopGallery": true
  },
  {
    "id": "volver_cafe",
    "name": "Volver Café",
    "cat": "Coffee",
    "address": "Via Vincenzo Bellini 54 (some listings say 56)",
    "area": "Centro Storico",
    "tip": "Cosy Centro Storico board-game & cocktail bar with a big game shelf, hot chocolate, and theme nights. Games mostly in Italian.",
    "caveat": "Wed to Sun 16:00 to 00:00 (closed Mon and Tue); hours can vary",
    "maps": "Volver Café Via Vincenzo Bellini 54 Napoli",
    "lat": 40.850227,
    "lng": 14.250655,
    "rainyBackup": true,
    "rainyOnly": true
  },
  {
    "id": "inkomics_cafe",
    "elevationNote": "~220m · Vomero / Arenella hilltop",
    "name": "InKomics Café (Bar Fumetteria)",
    "cat": "Coffee",
    "address": "Via Vincenzo Mosca 27",
    "area": "Vomero / Arenella",
    "tip": "Naples' first comic-book café: manga, graphic novels, board games, coffee, and cosy rainy-day tables.",
    "caveat": "Mon to Sat 10:00 to 20:00",
    "maps": "InKomics Café Via Vincenzo Mosca 27 Napoli",
    "lat": 40.8498444,
    "lng": 14.2335744,
    "rainyBackup": true,
    "rainyOnly": true
  },
  {
    "id": "friggitoria_vomero",
    "elevationNote": "~210m · by Vomero funicular",
    "name": "Friggitoria Vomero",
    "cat": "Eats",
    "address": "Via Domenico Cimarosa 44",
    "area": "Vomero",
    "tip": "Beloved fry counter right by the Vomero funicular. Order frittatina di maccheroni, arancini, zeppole, and potato crocchè.",
    "caveat": "Mon to Sat 09:30 to 14:30 & 17:00 to 22:00 (closed Sun)",
    "maps": "Friggitoria Vomero Via Domenico Cimarosa 44 Napoli",
    "lat": 40.8428218,
    "lng": 14.2328223,
    "novelty": true
  },
  {
    "id": "scaturchio",
    "name": "Pasticceria Scaturchio (since 1905)",
    "cat": "Coffee",
    "address": "Piazza San Domenico Maggiore 19",
    "area": "Centro Storico",
    "tip": "Historic 1905 pastry institution. Order the famous Ministeriale (chocolate-rum medallion), babà, and warm sfogliatella riccia.",
    "caveat": "Daily 07:00 to 21:00",
    "maps": "Pasticceria Scaturchio Piazza San Domenico Maggiore 19 Napoli",
    "lat": 40.8482041,
    "lng": 14.2549306,
    "novelty": true
  },
  {
    "id": "piazza_bellini",
    "name": "Piazza Bellini",
    "cat": "Wine",
    "address": "Piazza Bellini",
    "area": "Centro Storico",
    "tip": "Artsy student piazza with exposed ancient Greek city walls and lively outdoor aperitivo bars where locals actually drink.",
    "maps": "Piazza Bellini Napoli",
    "lat": 40.8499402,
    "lng": 14.2521762,
    "novelty": true
  },
  {
    "id": "toledo_station",
    "name": "Toledo Metro Art Station",
    "cat": "Sights",
    "address": "Via Toledo",
    "area": "Via Toledo",
    "tip": "Line 1 art station featuring Bob Wilson and Karim Rashid's blue mosaic Crater de Luz shaft. €1.50 metro ticket, brilliant 10-min rainy-day gem.",
    "maps": "Toledo Metro Station Via Toledo Napoli",
    "lat": 40.8432,
    "lng": 14.2487,
    "rainyBackup": true,
    "novelty": true
  },
  {
    "id": "san_lorenzo_scavi",
    "name": "San Lorenzo Maggiore Roman Market",
    "cat": "Sights",
    "address": "Piazza San Gaetano 316",
    "area": "Centro Storico",
    "tip": "1st-century Roman cobbled street with ancient shops and a bakery beneath a Gothic basilica. Daily 09:30 to 17:30, €9.",
    "caveat": "Daily 09:30 to 17:30 (€9)",
    "maps": "San Lorenzo Maggiore Piazza San Gaetano 316 Napoli",
    "lat": 40.8509,
    "lng": 14.2577,
    "rainyBackup": true,
    "novelty": true
  },
  {
    "id": "borgo_marinari",
    "name": "Borgo Marinari",
    "cat": "Sights",
    "address": "Borgo Marinari",
    "area": "Waterfront",
    "tip": "Tiny pastel fishing marina tucked behind Castel dell'Ovo. Ideal for a winter-sun aperitivo by the boats before sunset.",
    "maps": "Borgo Marinari Napoli",
    "lat": 40.8283639,
    "lng": 14.2484808,
    "novelty": true
  },
  {
    "id": "gran_caffe_gambrinus",
    "name": "Gran Caffè Gambrinus",
    "cat": "Coffee",
    "address": "Via Chiaia 1/2",
    "area": "Piazza Trieste e Trento",
    "tip": "Gilded 1860 Belle Epoque salons, mirrors, and chandeliers right off the windy seafront. Order thick cioccolata calda, caffè alla nocciola, or warm sfogliatella.",
    "caveat": "Daily from 08:00; salon tables cost more than standing at the bar",
    "maps": "Gran Caffè Gambrinus Via Chiaia 1 Napoli",
    "lat": 40.8367224,
    "lng": 14.2485101,
    "rainyBackup": true,
    "cosyJanuary": true,
    "cosyOnly": true
  },
  {
    "id": "libreria_berisio",
    "name": "Libreria Berisio",
    "cat": "Wine",
    "address": "Via Port'Alba 28",
    "area": "Centro Storico",
    "tip": "Historic bookshop turned cosy evening book bar with floor-to-ceiling wooden shelves. Sip a glass of Campanian red or cocktail surrounded by old books.",
    "caveat": "Daily 10:00 to 13:30, then evening from about 18:00; until 02:00 Fri and Sat, until 01:00 Sun to Thu",
    "maps": "Libreria Berisio Via Port'Alba 28 Napoli",
    "lat": 40.8493379,
    "lng": 14.2510742,
    "rainyBackup": true,
    "cosyJanuary": true,
    "cosyOnly": true
  },
  {
    "id": "galleria_borbonica",
    "name": "Galleria Borbonica (Bourbon Tunnel)",
    "cat": "Sights",
    "address": "Vico del Grottone 4",
    "area": "San Ferdinando",
    "tip": "19th-century Bourbon royal escape tunnels and WWII shelter with vintage cars underground. Fully sheltered from January rain and wind (€15 Standard).",
    "caveat": "Fri to Sun 10:00, 12:00, 15:00, 17:00 (closed Mon; booking required)",
    "maps": "Galleria Borbonica Vico del Grottone 4 Napoli",
    "lat": 40.8354768,
    "lng": 14.246277,
    "rainyBackup": true,
    "cosyJanuary": true,
    "cosyOnly": true,
    "bookingUrl": "https://shop.visitaregalleriaborbonica.com/it/ticket/home/index/10"
  },
  {
    "id": "terrazza_sant_antonio",
    "name": "Terrazza di Sant'Antonio a Posillipo",
    "cat": "Viewpoints",
    "address": "Via Minucio Felice (13 Discese)",
    "area": "Posillipo",
    "tip": "Naples' #1 postcard balcony framing the iconic umbrella pine, Castel dell'Ovo, the curved bay, and Mount Vesuvius.",
    "selfieTip": "Best 45 min before sunset: stand by the right balustrade to frame both of you with the pine tree and Vesuvius glowing pink.",
    "elevationNote": "~145m · Posillipo hilltop (short taxi or funicular from Mergellina)",
    "maps": "Terrazza di Sant'Antonio a Posillipo Napoli",
    "lat": 40.8226,
    "lng": 14.2178,
    "viewpoint": true
  },
  {
    "id": "belvedere_san_martino",
    "name": "Belvedere di San Martino",
    "cat": "Viewpoints",
    "address": "Largo San Martino",
    "area": "Vomero",
    "tip": "Sweeping terrace beside Certosa di San Martino looking straight down Spaccanapoli splitting the old town in two, with Vesuvius behind.",
    "selfieTip": "Golden hour lights up the terracotta roofs below. Lean against the stone parapet with Spaccanapoli's straight line behind you.",
    "elevationNote": "~250m · Vomero hilltop, funicular recommended",
    "maps": "Largo San Martino Belvedere Napoli",
    "lat": 40.8434,
    "lng": 14.2412,
    "viewpoint": true
  },
  {
    "id": "scalinata_pedamentina",
    "name": "Scalinata della Pedamentina",
    "cat": "Viewpoints",
    "address": "Via Pedamentina San Martino",
    "area": "Vomero to Centro",
    "tip": "414 historic stone steps zigzagging down from Castel Sant'Elmo past terraced citrus gardens with dramatic bay panoramas.",
    "selfieTip": "Walk down after sunset or in crisp morning light; pause at the second hairpin bend for a cinematic stair-framed shot with Vesuvius.",
    "elevationNote": "~245m descending to ~60m · walk down from Vomero",
    "maps": "Via Pedamentina San Martino Napoli",
    "lat": 40.8438,
    "lng": 14.2428,
    "viewpoint": true
  },
  {
    "id": "lungomare_vesuvius_frame",
    "name": "Lungomare Vesuvius Frame",
    "cat": "Viewpoints",
    "address": "Via Partenope (by Castel dell'Ovo)",
    "area": "Waterfront",
    "tip": "Wide pedestrian seafront promenade right beside Castel dell'Ovo with an unobstructed view of Vesuvius rising across the water.",
    "selfieTip": "Golden hour turns the bay into liquid copper. Sit on the low sea wall facing east for an effortless couple silhouette.",
    "elevationNote": "Sea level · flat promenade",
    "maps": "Via Partenope Castel dell'Ovo Napoli",
    "lat": 40.8299,
    "lng": 14.2454,
    "viewpoint": true
  },
  {
    "id": "marechiaro_finestrella",
    "name": "Borgo di Marechiaro & La Finestrella",
    "cat": "Viewpoints",
    "address": "Calata Ponticello a Marechiaro",
    "area": "Posillipo",
    "tip": "Romantic cliffside fishing hamlet famous for its tiny flower-framed stone window overlooking the bay, Capri, and Vesuvius.",
    "selfieTip": "Late afternoon sun hits the tuff cliffs warmly. Frame your shot at the little stone terrace beside La Finestrella.",
    "elevationNote": "~65m · Posillipo coastal descent",
    "maps": "La Finestrella di Marechiaro Napoli",
    "lat": 40.7964,
    "lng": 14.1912,
    "regional": true,
    "viewpoint": true
  },
  {
    "id": "belvedere_capodimonte",
    "name": "Belvedere di Capodimonte",
    "cat": "Viewpoints",
    "address": "Via Miano / Royal Palace Terrace",
    "area": "Capodimonte",
    "tip": "Grand royal hilltop meadow terrace looking out over the entire Naples skyline, Sant'Elmo, and Vesuvius across the gulf.",
    "selfieTip": "Crisp morning light after a Bosco woodland run gives crystal-clear visibility across the bay to Capri.",
    "elevationNote": "~150m · Capodimonte hilltop",
    "maps": "Belvedere di Capodimonte Napoli",
    "lat": 40.8664,
    "lng": 14.2504,
    "viewpoint": true
  },
  {
    "id": "libreria_io_ci_sto",
    "name": "Libreria IoCiSto",
    "cat": "Sights",
    "address": "Via Domenico Cimarosa 20",
    "area": "Vomero",
    "tip": "Community-owned indie bookshop 45 m from Piazza Fuga funicular. Check the 'Old is Gold' second-hand bins (€3 to €10).",
    "caveat": "Midday break 13:30 to 17:00; best Fri, Sat or Mon",
    "elevationNote": "~210m · by Vomero funicular",
    "maps": "Libreria IoCiSto Via Domenico Cimarosa 20 Napoli",
    "lat": 40.8428934,
    "lng": 14.2336702,
    "rainyBackup": true,
    "curiosity": true
  },
  {
    "id": "perditempo",
    "name": "Perditempo - Libri, vini e vinili",
    "cat": "Wine",
    "address": "Via San Pietro a Maiella 8",
    "area": "Centro Storico",
    "tip": "Cosy bookshop and vinyl record shop that turns into a relaxed evening wine and beer bar steps from Piazza Bellini.",
    "caveat": "Evenings only: from 19:00 Fri to Sun, 20:00 Mon",
    "maps": "Perditempo Via San Pietro a Maiella 8 Napoli",
    "lat": 40.8496605,
    "lng": 14.2525986,
    "rainyBackup": true,
    "curiosity": true
  },
  {
    "id": "via_portalba_books",
    "name": "Via Port'Alba Bookshop Alley",
    "cat": "Sights",
    "address": "Via Port'Alba",
    "area": "Centro Storico",
    "tip": "Historic pedestrian alleyway of second-hand bookstalls and prints linking Piazza Dante and Piazza Bellini.",
    "maps": "Via Port'Alba Napoli",
    "lat": 40.8493938,
    "lng": 14.2513044,
    "rainyBackup": true,
    "curiosity": true
  },
  {
    "id": "banksy_madonna_pistol",
    "name": "Banksy's Madonna with a Pistol",
    "cat": "Sights",
    "address": "Piazza dei Gerolomini",
    "area": "Centro Storico",
    "tip": "Italy's only confirmed Banksy stencil, preserved behind perspex right off Via dei Tribunali.",
    "maps": "Madonna con la pistola Banksy Piazza dei Gerolomini Napoli",
    "lat": 40.8515702,
    "lng": 14.2588397,
    "curiosity": true
  },
  {
    "id": "jorit_san_gennaro",
    "name": "Jorit's San Gennaro Mural",
    "cat": "Sights",
    "address": "Piazza Crocelle ai Mannesi",
    "area": "Forcella",
    "tip": "Towering hyper-realist portrait of Naples' patron saint painted by street artist Jorit beside San Giorgio Maggiore.",
    "maps": "Murale San Gennaro Jorit Via Duomo Napoli",
    "lat": 40.8501324,
    "lng": 14.2606525,
    "curiosity": true
  },
  {
    "id": "sanita_luce_mural",
    "name": "Tono Cruz's 'Luce' Mural",
    "cat": "Sights",
    "address": "Piazza Sanità 12",
    "area": "Rione Sanità",
    "tip": "Luminous portrait mural facing the Basilica di Santa Maria della Sanità, right in the heart of Rione Sanità.",
    "maps": "Piazza Sanità 12 Napoli",
    "lat": 40.8591816,
    "lng": 14.2492034,
    "curiosity": true
  },
  {
    "id": "palazzo_venezia_garden",
    "name": "Palazzo Venezia Hanging Garden",
    "cat": "Sights",
    "address": "Via Benedetto Croce 19",
    "area": "Spaccanapoli",
    "tip": "Hidden 15th-century Venetian embassy courtyard with a quiet secret hanging garden tucked above bustling Spaccanapoli.",
    "maps": "Palazzo Venezia Via Benedetto Croce 19 Napoli",
    "lat": 40.8480867,
    "lng": 14.253801,
    "rainyBackup": true,
    "curiosity": true
  },
  {
    "id": "purgatorio_ad_arco",
    "name": "Chiesa del Purgatorio ad Arco",
    "cat": "Sights",
    "address": "Via dei Tribunali 39",
    "area": "Centro Storico",
    "tip": "Atmospheric baroque church guarded by bronze skulls, home to Naples' ancient cult of the 'anime pezzentelle' (underground hypogeum). €8 ticket (upper church free).",
    "caveat": "Mon to Sat 10:00 to 17:00, Sun 10:00 to 14:00; English tour Sat 11:00 by email to progettomuseo.purgatorioadarco@gmail.com; €8",
    "maps": "Chiesa di Santa Maria delle Anime del Purgatorio ad Arco Napoli",
    "lat": 40.8506404,
    "lng": 14.2556847,
    "rainyBackup": true,
    "curiosity": true
  },
  {
    "id": "certosa_san_martino_cuciniello",
    "name": "Certosa e Museo di San Martino (Cuciniello Presepe)",
    "cat": "Sights",
    "address": "Largo San Martino 5",
    "area": "Vomero",
    "elevationNote": "~250m · Vomero hilltop, funicular recommended",
    "tip": "Baroque hilltop charterhouse housing the 800-piece Cuciniello Presepe (1879) with dawn-to-night lighting, Perrone glass cases, and naval model ships.",
    "caveat": "Open Fri to Mon 08:30 to 18:30 (Presepe opens 09:30; closed Tue); €6",
    "maps": "Certosa e Museo di San Martino Largo San Martino 5 Napoli",
    "lat": 40.8435955,
    "lng": 14.2410155,
    "rainyBackup": true,
    "dioramaModel": true
  },
  {
    "id": "bottega_ferrigno_1836",
    "name": "Bottega Ferrigno 1836",
    "cat": "Sights",
    "address": "Via San Gregorio Armeno 10",
    "area": "Centro Storico",
    "tip": "Historic 5th-generation terracotta nativity & miniature architectural workshop on Naples' famous artisan alley.",
    "caveat": "Mon to Sat 09:00 to 18:00, Sun 09:00 to 14:00",
    "maps": "Bottega Ferrigno 1836 Via San Gregorio Armeno 10 Napoli",
    "lat": 40.8497774,
    "lng": 14.2579807,
    "rainyBackup": true,
    "dioramaModel": true
  },
  {
    "id": "museo_pietrarsa",
    "name": "Museo Nazionale Ferroviario di Pietrarsa",
    "cat": "Sights",
    "address": "Via Pietrarsa",
    "area": "Portici / Bayfront",
    "tip": "Seaside 1840s locomotive foundry with vintage steam trains and the massive 41 m² 'Trecento Treni' model railway diorama.",
    "caveat": "Closed Mon; open Fri to Sun (hours vary by season, check before going); €9 entry",
    "maps": "Museo Nazionale Ferroviario di Pietrarsa Napoli",
    "lat": 40.8219764,
    "lng": 14.3203346,
    "regional": true,
    "rainyBackup": true,
    "dioramaModel": true
  },
  {
    "id": "pescheria_azzurra",
    "name": "Pescheria Azzurra",
    "cat": "Eats",
    "address": "Via Portamedina 3/4/5",
    "area": "Pignasecca",
    "tip": "Bustling Pignasecca fishmonger & street-food counter: ask for grilled octopus (polpo alla griglia) or octopus salad for ~36 to 45g lean protein.",
    "maps": "Pescheria Azzurra Via Portamedina Napoli",
    "lat": 40.8466283,
    "lng": 14.2471116,
    "proteinFitness": true
  },
  {
    "id": "rafele_o_lattaro",
    "name": "Salumeria Rafele 'O Lattaro",
    "cat": "Markets",
    "address": "Via dei Tribunali 40",
    "area": "Centro Storico",
    "tip": "Traditional dairy & salumeria right on Via dei Tribunali: fresh mozzarella di bufala (~42g protein per 250g ball), buffalo ricotta, and bresaola.",
    "maps": "Salumeria Rafele O Lattaro Via dei Tribunali 40 Napoli",
    "lat": 40.8505477,
    "lng": 14.2559295,
    "rainyBackup": true,
    "proteinFitness": true
  },
  {
    "id": "mappatella_gym",
    "name": "Mappatella Beach Outdoor Gym",
    "cat": "Sights",
    "address": "Rotonda Diaz, Via Francesco Caracciolo",
    "area": "Lungomare / Chiaia",
    "tip": "Free seaside outdoor calisthenics & strength park right beside Lido Mappatella on the Lungomare (opened Feb 2025) with bay & Vesuvius views.",
    "maps": "Rotonda Diaz Lido Mappatella Napoli",
    "lat": 40.8316247,
    "lng": 14.2312935,
    "proteinFitness": true
  },
  {
    "id": "mcfit_napoli_torraca",
    "name": "McFIT Napoli (Largo Torraca)",
    "cat": "Sights",
    "address": "Largo Francesco Torraca 33",
    "area": "Centro / Via Toledo",
    "tip": "Full indoor weights & cardio gym steps from Via Toledo and Piazza Municipio for a rainy-day lift.",
    "caveat": "Day pass ~€20 (bring photo ID & towel)",
    "maps": "McFIT Napoli Largo Francesco Torraca 33",
    "lat": 40.8411386,
    "lng": 14.2503575,
    "rainyBackup": true,
    "proteinFitness": true
  }
];

export const CATS: ("All" | Cat)[] = ["All", "Pizza", "Coffee", "Gelato", "Eats", "Markets", "Wine", "Spas", "Viewpoints", "Sights"];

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
  { spotId: "attanasio", name: "Sfogliatelle Attanasio", note: "Open on Friday (verified). Saturday 08:00 sfogliatella stop stays as planned." },
  { spotId: "diaz", name: "Diaz Microtorrefazione", note: "Closed on Sundays. Open on the Monday 15:00 visit." },
  { spotId: "venti", name: "Ventimetriquadri", note: "Mapped at Via Gianlorenzo Bernini 64/a. Listings show it open on Monday; one lists Friday closed." },
  { spotId: "mattonella", name: "Osteria della Mattonella", note: "Closed Wednesday. Sunday lunch only, 12:30 to 15:30 (official site). Monday to Saturday lunch and dinner. Same-day bookings by phone 081 416541, 11:00 to 13:00." },
  { spotId: "starita", name: "Pizzeria Starita a Materdei", note: "Open Sunday for lunch 12:00 to 15:30 and dinner 19:00 to 23:30. Closed Mondays." },
  { spotId: "sansevero", name: "Cappella Sansevero", note: "Open every day 9 AM to 7 PM except Tuesday, so open all four trip days. Booking required." },
];

export function mapsUrl(s: Spot): string {
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(s.maps);
}
