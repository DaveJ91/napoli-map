// Suggested 5-10km running routes, walking/food/history tours, and couple fitness challenges.

export type RunRoute = {
  id: string;
  name: string;
  distanceLabel: string;
  profile: string;
  area: string;
  summary: string;
  spotId: string;
  color: string;
  /** [lng, lat] polyline coordinates */
  coords: [number, number][];
};

export const RUN_ROUTES: RunRoute[] = [
  {
    id: "lungomare",
    name: "Lungomare Caracciolo Out & Back",
    distanceLabel: "5.8 to 8 km",
    profile: "Flat seafront",
    area: "Mergellina to Castel dell'Ovo",
    summary: "Breezy seafront promenade from Castel dell'Ovo along Via Partenope and Via Caracciolo to Mergellina (extend to the cruise port for 8 km).",
    spotId: "villa_comunale_lungomare",
    color: "#2C6A70",
    coords: [[14.247675,40.828954],[14.247913,40.829887],[14.246533,40.82993],[14.246445,40.829932],[14.245992,40.829944],[14.24522,40.829965],[14.244996,40.830064],[14.244753,40.830357],[14.24429,40.830918],[14.244235,40.830985],[14.243988,40.831176],[14.243934,40.831202],[14.243637,40.831302],[14.243421,40.831348],[14.243102,40.831412],[14.242815,40.831456],[14.242015,40.831541],[14.241669,40.83157],[14.241536,40.831581],[14.240878,40.831631],[14.240638,40.831652],[14.238387,40.83185],[14.238201,40.83187],[14.235826,40.832068],[14.234515,40.832194],[14.234352,40.83221],[14.233975,40.832189],[14.233624,40.832197],[14.233492,40.832199],[14.233261,40.8322],[14.232832,40.832198],[14.23245,40.832188],[14.231996,40.832164],[14.231675,40.832148],[14.231394,40.832126],[14.231105,40.832099],[14.230848,40.832073],[14.230558,40.832034],[14.229986,40.831947],[14.229386,40.831836],[14.228822,40.831718],[14.228383,40.831615],[14.227958,40.831499],[14.227437,40.831352],[14.227175,40.831272],[14.227032,40.831226],[14.226781,40.83114],[14.226516,40.831039],[14.226244,40.830933],[14.225768,40.830733],[14.225448,40.830598],[14.225155,40.830471],[14.224663,40.830241],[14.224521,40.830169],[14.224125,40.829969],[14.223819,40.829804],[14.223554,40.829651],[14.223189,40.829434],[14.222795,40.829191],[14.222271,40.828862],[14.221838,40.828557],[14.221815,40.82854],[14.221359,40.828194],[14.221126,40.828007],[14.221001,40.82791],[14.220804,40.827748],[14.220693,40.82764],[14.220576,40.827411],[14.220445,40.827161],[14.220375,40.826955],[14.220334,40.82679],[14.220294,40.826612],[14.220298,40.826437],[14.220339,40.826222],[14.220415,40.825985],[14.22057,40.825688],[14.220689,40.825546],[14.221031,40.825212]],
  },
  {
    id: "capodimonte",
    name: "Bosco di Capodimonte Forest Loops",
    distanceLabel: "5 to 10 km",
    profile: "Shaded park avenues",
    area: "Capodimonte",
    summary: "134 hectares of quiet royal woodland avenues around the Royal Palace, 10 minutes from the AVPN pizza school.",
    spotId: "capodimonte",
    color: "#3F7A52",
    coords: [
      [14.2506, 40.8672],
      [14.2528, 40.8691],
      [14.2554, 40.8712],
      [14.2586, 40.8738],
      [14.2598, 40.8768],
      [14.2572, 40.8788],
      [14.2535, 40.8782],
      [14.2502, 40.8755],
      [14.2484, 40.8722],
      [14.2491, 40.8692],
      [14.2506, 40.8672],
    ],
  },
  {
    id: "posillipo",
    name: "Posillipo to Parco Virgiliano",
    distanceLabel: "6 to 10 km",
    profile: "Hilly scenic climb",
    area: "Via Posillipo to Virgiliano",
    summary: "Rolling coastal climb past Palazzo Donn'Anna and Marechiaro up to Parco Virgiliano overlooking Nisida, Procida, and Vesuvius.",
    spotId: "virgiliano",
    color: "#B85C2B",
    coords: [
      [14.2206, 40.8256],
      [14.2165, 40.8226],
      [14.2143, 40.8208],
      [14.2112, 40.8172],
      [14.2082, 40.8136],
      [14.2055, 40.8109],
      [14.2008, 40.8068],
      [14.1952, 40.8035],
      [14.1886, 40.8008],
      [14.1832, 40.7995],
      [14.1795, 40.7985],
    ],
  },
];

export type TourKind = "food" | "walking" | "history";

export type NaplesTour = {
  id: string;
  kind: TourKind;
  name: string;
  duration: string;
  price: string;
  schedule: string;
  meetingPoint: string;
  lng: number;
  lat: number;
  spotId?: string;
  rainyFriendly?: boolean;
  summary: string;
};

export const NAPLES_TOURS: NaplesTour[] = [
  // Food tours
  {
    id: "culinary_backstreets",
    kind: "food",
    name: "Culinary Backstreets Naples",
    duration: "5 hrs",
    price: "$150 (small group 2 to 7)",
    schedule: "Morning departure, booking required",
    meetingPoint: "Porta Capuana / Sanità or Vomero",
    lng: 14.2654,
    lat: 40.8543,
    summary: "Deep-dive culinary walk through backstreet bakeries, family trattorias, and market stalls (Porta Capuana to Sanità, or Vomero to Quartieri Spagnoli).",
  },
  {
    id: "bellini_food_walk",
    kind: "food",
    name: "Piazza Bellini Street Food Walk",
    duration: "2.5 to 3 hrs",
    price: "~$45",
    schedule: "Morning or late afternoon",
    meetingPoint: "Piazza Bellini",
    lng: 14.2520,
    lat: 40.8501,
    summary: "Guided Centro Storico tasting route covering pizza fritta, cuoppo, taralli, limoncello, and artisan gelato.",
  },
  {
    id: "pignasecca_walk",
    kind: "food",
    name: "Napul'é Pignasecca Street Food Walk",
    duration: "2h 15m",
    price: "Tip-based (buy bites as you go)",
    schedule: "11:00 departure",
    meetingPoint: "Piazza Montesanto / Via Pignasecca",
    lng: 14.2471,
    lat: 40.8473,
    spotId: "pignasecca",
    summary: "Pay-what-you-want walk weaving through Pignasecca market stalls and Quartieri Spagnoli fry shops.",
  },
  // Walking tours
  {
    id: "thats_amore",
    kind: "walking",
    name: "Napoli That's Amore Historic Centre Walk",
    duration: "2 hrs",
    price: "Tip-based",
    schedule: "Daily at 10:30",
    meetingPoint: "Piazza del Gesù Nuovo",
    lng: 14.2519,
    lat: 40.8478,
    summary: "Energetic local orientation along Spaccanapoli, San Gregorio Armeno, and hidden baroque cloisters.",
  },
  {
    id: "napoli_pop",
    kind: "walking",
    name: "Napoli Pop Quartieri Spagnoli Street Art Walk",
    duration: "3 hrs",
    price: "Tip-based",
    schedule: "10:00 or 15:00",
    meetingPoint: "Via Toledo / Largo Maradona",
    lng: 14.2469,
    lat: 40.8414,
    spotId: "maradona",
    summary: "Murals, street shrines, Maradona lore, and alleyways of the Spanish Quarter with local storytellers.",
  },
  // History & underground tours (Rainy Mode friendly)
  {
    id: "galleria_borbonica",
    kind: "history",
    name: "Galleria Borbonica",
    duration: "75 to 90 min",
    price: "€15 Standard / €20 Adventure",
    schedule: "Fri to Sun 10:00, 12:00, 15:00, 17:00",
    meetingPoint: "Vico del Grottone 4 (behind Piazza del Plebiscito)",
    lng: 14.2475,
    lat: 40.8342,
    rainyFriendly: true,
    summary: "19th-century Bourbon royal escape tunnels, vintage cars, and WWII air-raid shelters. Booking required.",
  },
  {
    id: "napoli_sotterranea_tour",
    kind: "history",
    name: "Napoli Sotterranea",
    duration: "90 min",
    price: "€15 to €18",
    schedule: "Hourly 10:00 to 17:00",
    meetingPoint: "Piazza San Gaetano 68",
    lng: 14.2567,
    lat: 40.8513,
    spotId: "sotterranea",
    rainyFriendly: true,
    summary: "40 metres underground through ancient Greek-Roman aqueducts and candlelit cisterns under Via dei Tribunali.",
  },
  {
    id: "catacombs_san_gennaro",
    kind: "history",
    name: "Catacombs of San Gennaro",
    duration: "1 hr",
    price: "€10 to €12",
    schedule: "Guided tours daily",
    meetingPoint: "Via Capodimonte 13 (Rione Sanità)",
    lng: 14.2475,
    lat: 40.8641,
    spotId: "sanita",
    rainyFriendly: true,
    summary: "Two-level early Christian catacombs carved in golden tuff stone, right near Concettina ai Tre Santi.",
  },
];

export type FitnessChallenge = {
  id:
    | "lungomare_sunrise_5k"
    | "beat_the_funicular"
    | "capodimonte_woodland_run"
    | "break_out_of_naples_english"
    | "daily_step_gelato_duel"
    | "sleep_score_coffee_bet";
  title: string;
  xp: number;
  description: string;
  spotId?: string;
};

export const FITNESS_CHALLENGES: FitnessChallenge[] = [
  {
    id: "daily_step_gelato_duel",
    title: "Most Steps in One Day: Winner Earns Gelato",
    xp: 150,
    description: "Log both daily step counts on Garmin. Whoever walks more steps in a single day wins a gelato on the other.",
    spotId: "casa_infante",
  },
  {
    id: "sleep_score_coffee_bet",
    title: "Better Sleep Score Buys Coffee",
    xp: 120,
    description: "Compare morning Garmin sleep scores. Whoever slept better buys the other person a Neapolitan coffee.",
    spotId: "mexico",
  },
  {
    id: "lungomare_sunrise_5k",
    title: "Lungomare Sunrise 5K",
    xp: 150,
    description: "Run or brisk-walk the flat seafront from Castel dell'Ovo to Mergellina and back with Vesuvius turning pink.",
    spotId: "villa_comunale_lungomare",
  },
  {
    id: "beat_the_funicular",
    title: "Beat the Funicular: 414 Pedamentina Steps",
    xp: 200,
    description: "Climb the 414 steps of Via Pedamentina San Martino up to Vomero instead of taking the funicular.",
  },
  {
    id: "capodimonte_woodland_run",
    title: "Capodimonte Woodland Run",
    xp: 150,
    description: "Run a 5 to 8 km loop through Real Bosco di Capodimonte, then refuel near the AVPN pizza school.",
    spotId: "capodimonte",
  },
  {
    id: "break_out_of_naples_english",
    title: "Break Out of Naples in English",
    xp: 180,
    description: "Escape within 60 minutes at Escape Napoli or AENIGMA. Ideal rainy-day quest.",
    spotId: "escape_napoli",
  },
];

export type SideQuest = {
  id: "quest_caffe_sospeso" | "quest_cornicello" | "quest_board_game" | "quest_cioccolata_calda" | "quest_scarpetta" | "quest_banksy_hunt" | "quest_build_mini_napoli" | "quest_protein_day";
  title: string;
  xp: number;
  description: string;
  spotId?: string;
};

export const LOCAL_SIDE_QUESTS: SideQuest[] = [
  {
    id: "quest_caffe_sospeso",
    title: "Leave a Caffè Sospeso",
    xp: 120,
    description: "Pay for two espressos at a historic bar like Gambrinus or Mexico, drink one, and leave one suspended for a stranger.",
    spotId: "mexico",
  },
  {
    id: "quest_cornicello",
    title: "Swap lucky Cornicelli",
    xp: 120,
    description: "Gift each other a red cornicello on Via San Gregorio Armeno. Superstition says it only works as a gift, never bought for yourself!",
    spotId: "diaz",
  },
  {
    id: "quest_board_game",
    title: "Game night, Napoli style",
    xp: 150,
    description: "Play a cosy round together at Volver Café or InKomics Café.",
    spotId: "volver_cafe",
  },
  {
    id: "quest_cioccolata_calda",
    title: "Winter Warm-Up",
    xp: 100,
    description: "Order thick cioccolata calda or caffè alla nocciola when it's chilly outside.",
    spotId: "gran_caffe_gambrinus",
  },
  {
    id: "quest_scarpetta",
    title: "La Scarpetta",
    xp: 120,
    description: "Mop up every drop of slow-cooked Neapolitan ragù with crusty bread.",
    spotId: "tandem",
  },
  {
    id: "quest_banksy_hunt",
    title: "Spot Italy's Only Banksy",
    xp: 120,
    description: "Find Banksy's Madonna with a Pistol behind its perspex in Piazza dei Gerolomini without asking for directions.",
    spotId: "banksy_madonna_pistol",
  },
  {
    id: "quest_build_mini_napoli",
    title: "Build a Mini Napoli",
    xp: 150,
    description: "Pick up a small LEGO kit at LEGO Store Vomero or a miniature piece on San Gregorio Armeno, then build it together over hot chocolate or wine.",
    spotId: "lego",
  },
  {
    id: "quest_protein_day",
    title: "140g Protein Day in Napoli",
    xp: 150,
    description: "Hit 140g of protein in one day in the pizza capital: bufala, grilled octopus, ricotta, or a seaside workout plus a protein refuel.",
    spotId: "pescheria_azzurra",
  },
];
