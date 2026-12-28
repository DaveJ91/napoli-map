export type CipherKey = "c1" | "c2" | "c3" | "c4" | "c5" | "c6";

export type CipherState = {
  c1?: boolean;
  c2?: boolean;
  c3?: boolean;
  c4?: boolean;
  c5?: boolean;
  c6?: boolean;
  secretNote?: string;
};

export const DEFAULT_SECRET_NOTE =
  "You cracked Naples! Here's to Vesuvi-us. Next round of espresso and sfogliatella is on me, forever.";

export type CipherClue = {
  key: CipherKey;
  shard: string;
  spotId?: string;
  answerLabel: string;
  riddle: string;
  hint: string;
  accept: string[];
};

export const CIPHER_CLUES: CipherClue[] = [
  {
    key: "c1",
    shard: "VE",
    spotId: "ovo",
    answerLabel: "Castel dell'Ovo",
    riddle: "A Roman poet hid a fragile oval in an iron cage beneath this fortress; if it shatters, the city falls. Where are you standing?",
    hint: "Castel dell'...",
    accept: ["ovo", "castel dell'ovo", "castel dell ovo", "egg castle"],
  },
  {
    key: "c2",
    shard: "SU",
    spotId: "plebiscito",
    answerLabel: "Piazza del Plebiscito",
    riddle: "Two kings on bronze horses dare you to walk straight between them with your eyes shut, yet the sloping stone almost always wins.",
    hint: "Naples' grandest curved piazza",
    accept: ["plebiscito", "piazza del plebiscito"],
  },
  {
    key: "c3",
    shard: "VI",
    spotId: "sansevero",
    answerLabel: "Cappella Sansevero",
    riddle: "An 18th-century prince whispered to be an alchemist commissioned marble that looks like wet silk over a sleeping face.",
    hint: "Home of the Veiled Christ",
    accept: ["sansevero", "san severo", "cappella sansevero", "veiled christ"],
  },
  {
    key: "c4",
    shard: "-",
    spotId: "sanita",
    answerLabel: "Rione Sanità / Palazzo dello Spagnolo",
    riddle: "Look up at the hawk's wings in stone: twin staircases fanning across a Baroque courtyard just steps from a snow-filled pastry.",
    hint: "Fiocco di neve neighbourhood",
    accept: ["sanita", "sanità", "spagnolo", "palazzo dello spagnolo", "rione sanita", "rione sanità"],
  },
  {
    key: "c5",
    shard: "U",
    spotId: "elmo",
    answerLabel: "Castel Sant'Elmo",
    riddle: "414 stone steps spiral down from a six-pointed star fortress, trading the funicular for a leg-burning view of Vesuvius.",
    hint: "Vomero hilltop fortress",
    accept: ["elmo", "sant'elmo", "sant elmo", "castel sant'elmo", "pedamentina"],
  },
  {
    key: "c6",
    shard: "S",
    spotId: "diaz",
    answerLabel: "Via San Gregorio Armeno",
    riddle: "Where terracotta shepherds share a street with football gods, and the luckiest red horn only works if someone else hands it to you.",
    hint: "Nativity Alley",
    accept: ["gregorio", "armeno", "san gregorio", "nativity", "via san gregorio armeno"],
  },
];

export function isClueSolved(clue: CipherClue, cipher: CipherState, visited: Record<string, boolean>): boolean {
  return !!cipher[clue.key] || (!!clue.spotId && !!visited[clue.spotId]);
}

export function isCipherComplete(cipher: CipherState, visited: Record<string, boolean>): boolean {
  return CIPHER_CLUES.every((c) => isClueSolved(c, cipher, visited));
}

export function normalizeCipherInput(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
