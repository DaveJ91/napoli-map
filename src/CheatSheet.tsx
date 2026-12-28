import { memo, useEffect, useRef, useState } from "react";
import { ChevronDown, Volume2, X } from "lucide-react";

const MENU: { term: string; text: string }[] = [
  { term: "Genovese", text: "Slow-cooked onion sauce, usually with beef, served on pasta like ziti. Sweet, rich and deeply Neapolitan, with no pesto in sight." },
  { term: "Friarielli", text: "Neapolitan broccoli rabe, sautéed with garlic, chilli and oil. The classic partner for sausage, and a favourite pizza topping." },
  { term: "Cicoli", text: "Crisp pork crackling bits left from rendering lard. Often baked into bread or pizza dough, or served as a snack." },
  { term: "Scamorza", text: "A pear-shaped pulled-curd cheese, a cousin of mozzarella. Often smoked (affumicata) and melted on pizza or grilled." },
  { term: "Riccia vs frolla", text: "The two sfogliatelle: riccia is the crisp, layered shell shaped like a lobster tail; frolla is the smooth shortcrust dome. Both hold sweet ricotta semolina filling." },
  { term: "Fiocco di neve", text: "A soft brioche bun filled with light milk-and-ricotta cream and dusted with icing sugar. Poppella made it famous." },
  { term: "Taralli 'nzogna e pepe", text: "Crunchy ring-shaped biscuits made with lard (nzogna), black pepper and almonds. A classic Neapolitan snack with wine." },
  { term: "Frittatina", text: "A small fried pasta cake, usually bucatini bound with béchamel, peas and meat, crumbed and deep-fried. Naples street food at its best." },
];

type OrderingPhrase = {
  it: string;
  en: string;
  phonetic: string;
};

type OrderingSection = {
  id: string;
  title: string;
  tip?: string;
  phrases: OrderingPhrase[];
};

const ORDERING_SECTIONS: OrderingSection[] = [
  {
    id: "espresso",
    title: "1. Standing Espresso Bar",
    tip: "Pay at the cassa (till) first, take your scontrino (receipt), then hand it to the barista at the counter. Expect a glass of water first.",
    phrases: [
      { it: "Un caffè, per favore", en: "One espresso, please", phonetic: "oon kaf-FEH, pehr fah-VOH-reh" },
      { it: "Senza zucchero / amaro", en: "Without sugar / unsweetened", phonetic: "SEHN-tsah TSOOK-keh-roh / ah-MAH-roh" },
      { it: "Un caffè macchiato", en: "An espresso stained with milk", phonetic: "oon kaf-FEH mahk-KYAH-toh" },
      { it: "Lo scontrino, grazie", en: "The receipt, thank you", phonetic: "loh skohn-TREE-noh, GRAH-tsee-eh" },
    ],
  },
  {
    id: "pizzeria",
    title: "2. Pizzeria & Queue",
    phrases: [
      { it: "Siamo in due", en: "Table for two", phonetic: "SYAH-moh een DOO-eh" },
      { it: "Quanto tempo di attesa?", en: "How long is the wait?", phonetic: "KWAHN-toh TEHM-poh dee aht-TEH-zah?" },
      { it: "Una Margherita con bufala e una Marinara", en: "One Margherita with buffalo mozzarella and one Marinara", phonetic: "OO-nah mahr-geh-REE-tah kohn BOO-fah-lah eh OO-nah mah-ree-NAH-rah" },
      { it: "Da dividere", en: "To share", phonetic: "dah dee-VEE-deh-reh" },
      { it: "Senza olio piccante", en: "Without chilli oil", phonetic: "SEHN-tsah OH-lyoh peek-KAHN-teh" },
    ],
  },
  {
    id: "pastry",
    title: "3. Pastry Counter",
    phrases: [
      { it: "Una riccia e una frolla, calde se possibile", en: "One flaky and one shortcrust sfogliatella, warm if possible", phonetic: "OO-nah REET-chah eh OO-nah FROHL-lah, KAHL-deh seh pohs-SEE-bee-leh" },
      { it: "Due fiocchi di neve", en: "Two fiocchi di neve", phonetic: "DOO-eh FYOHK-kee dee NEH-veh" },
      { it: "Da portare via", en: "To take away", phonetic: "dah pohr-TAH-reh VEE-ah" },
    ],
  },
  {
    id: "trattoria",
    title: "4. Trattoria & Wine Bar",
    phrases: [
      { it: "Qual è il piatto del giorno?", en: "What is the dish of the day?", phonetic: "kwahl eh eel PYAHT-toh dehl JOHR-noh?" },
      { it: "Due calici di Falanghina / Aglianico", en: "Two glasses of Falanghina (white) / Aglianico (red)", phonetic: "DOO-eh KAH-lee-chee dee fah-lahn-GEE-nah / ah-LYAH-nee-koh" },
      { it: "Acqua naturale / frizzante", en: "Still / sparkling water", phonetic: "AHK-kwah nah-too-RAH-leh / free-TSAHN-teh" },
    ],
  },
  {
    id: "polite",
    title: "5. Polite Essentials & Paying",
    phrases: [
      { it: "Buongiorno / Buonasera", en: "Good morning / Good evening", phonetic: "bwohn-JOHR-noh / bwoh-nah-SEH-rah" },
      { it: "Mi scusi", en: "Excuse me", phonetic: "mee SKOO-zee" },
      { it: "Posso pagare con carta?", en: "Can I pay by card?", phonetic: "POHS-soh pah-GAH-reh kohn KAHR-tah?" },
      { it: "Il conto, per favore", en: "The bill, please", phonetic: "eel KOHN-toh, pehr fah-VOH-reh" },
      { it: "Era tutto buonissimo!", en: "Everything was delicious!", phonetic: "EH-rah TOOT-toh bwoh-NEES-see-moh!" },
    ],
  },
];


const PROTEIN_ITEMS: { item: string; protein: string; tip: string }[] = [
  {
    item: "Mozzarella di bufala",
    protein: "~16.7g / 100g (~42g per 250g ball)",
    tip: "Order it plain, as a starter, or with tomatoes.",
  },
  {
    item: "Polpo alla griglia / all'insalata",
    protein: "~30g / 100g (~36 to 45g per portion)",
    tip: "Ask for grilled octopus or octopus salad instead of fried.",
  },
  {
    item: "Bresaola e rucola",
    protein: "~33g / 100g (~26g per 80g portion)",
    tip: "Lean cured beef with rocket and parmesan shavings at any salumeria or trattoria.",
  },
  {
    item: "Ricotta di bufala",
    protein: "~10.5g / 100g (~16g per 150g)",
    tip: "Fresh buffalo ricotta, great at breakfast or as a snack with fruit.",
  },
  {
    item: "Fagioli e cozze",
    protein: "~23g / 100g mussels + ~7.5g / 100g beans",
    tip: "Classic Neapolitan pairing: very lean shellfish protein plus plant protein.",
  },
  {
    item: "Greek yogurt or Skyr",
    protein: "~9 to 11g / 100g (~14 to 16g per pot)",
    tip: "Grab pots at Carrefour Express or Conad for a quick breakfast or post-workout refuel.",
  },
];

function CheatSheet({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<"ordering" | "menu">("ordering");
  const [speaking, setSpeaking] = useState<string | null>(null);
  const [proteinOpen, setProteinOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

  useEffect(() => {
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    return () => {
      if (canSpeak) window.speechSynthesis.cancel();
      prev?.focus();
    };
  }, [canSpeak]);

  const speakItalian = (phrase: string) => {
    if (!canSpeak) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(phrase);
    u.lang = "it-IT";
    u.rate = 0.92;
    u.onstart = () => setSpeaking(phrase);
    u.onend = () => setSpeaking((cur) => (cur === phrase ? null : cur));
    u.onerror = () => setSpeaking((cur) => (cur === phrase ? null : cur));
    window.speechSynthesis.speak(u);
  };

  return (
    <div className="modal-scrim" onClick={onClose}>
      <section className="sheet-modal cheat-sheet" role="dialog" aria-modal="true" aria-label="Italian ordering guide and menu decoder" data-cheatsheet onClick={(e) => e.stopPropagation()}>
        <div className="sheet-modal-head">
          <div>
            <h2>Italian Ordering Guide</h2>
            <p>Situational phrases with offline audio plus Neapolitan menu decoder</p>
          </div>
          <button ref={closeRef} type="button" className="card-close in-flow" aria-label="Close cheat sheet" onClick={onClose}>
            <X size={17} strokeWidth={2} />
          </button>
        </div>
        <div className="tabs cheat-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "ordering"} className={"tab" + (tab === "ordering" ? " is-active" : "")} data-cheat-tab="ordering" onClick={() => setTab("ordering")}>
            Ordering Guide
          </button>
          <button type="button" role="tab" aria-selected={tab === "menu"} className={"tab" + (tab === "menu" ? " is-active" : "")} data-cheat-tab="menu" onClick={() => setTab("menu")}>
            Menu Decoder
          </button>
        </div>
        <div className="cheat-body">
          {tab === "ordering" ? (
            <div className="ordering-sections">
              {ORDERING_SECTIONS.map((sec) => (
                <section key={sec.id} className="counter-card">
                  <h3>{sec.title}</h3>
                  {sec.tip && <p className="ordering-tip">{sec.tip}</p>}
                  <ul className="phrase-list ordering-list">
                    {sec.phrases.map((p) => (
                      <li key={p.it} className="ordering-row">
                        <div className="ordering-copy">
                          <span className="phrase-it">{p.it}</span>
                          <span className="phrase-en">{p.en}</span>
                          <span className="phrase-phonetic">{p.phonetic}</span>
                        </div>
                        {canSpeak && (
                          <button
                            type="button"
                            className={"speak-btn" + (speaking === p.it ? " is-speaking" : "")}
                            aria-label={"Listen to " + p.it}
                            title="Play Italian pronunciation"
                            onClick={() => speakItalian(p.it)}
                          >
                            <Volume2 size={16} strokeWidth={2} />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
              <section className={"counter-card protein-accordion" + (proteinOpen ? " is-open" : "")} data-protein-cheatsheet>
                <button
                  type="button"
                  className="protein-toggle"
                  aria-expanded={proteinOpen}
                  data-protein-toggle
                  onClick={() => setProteinOpen((v) => !v)}
                >
                  <span>Protein in Naples (140g daily target · 6 picks)</span>
                  <ChevronDown size={16} strokeWidth={2} className="protein-chev" />
                </button>
                {proteinOpen && (
                  <>
                  <p className="protein-intro">Hitting a 140g daily protein target in Naples is easy with bufala, octopus, and lean salumeria picks:</p>
                  <ul className="protein-list">
                    {PROTEIN_ITEMS.map((p) => (
                      <li key={p.item} className="protein-row">
                        <div className="protein-head">
                          <strong>{p.item}</strong>
                          <span className="protein-grams">{p.protein}</span>
                        </div>
                        <p className="protein-tip">{p.tip}</p>
                      </li>
                    ))}
                  </ul>
                  </>
                )}
              </section>
            </div>
          ) : (
            <dl className="menu-list">
              {MENU.map((m) => (
                <div key={m.term} className="menu-item">
                  <dt>{m.term}</dt>
                  <dd>{m.text}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>
    </div>
  );
}

export default memo(CheatSheet);
