import { useState } from "react";
import { X } from "lucide-react";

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

const PHRASES: { it: string; en: string }[] = [
  { it: "Un caffè, grazie", en: "An espresso, please" },
  { it: "Zuccherato / amaro", en: "Sweetened / without sugar" },
  { it: "Una margherita con bufala", en: "A Margherita with buffalo mozzarella" },
  { it: "Il conto, per favore", en: "The bill, please" },
  { it: "Con mollica o senza?", en: "With the soft inside of the bread, or without?" },
];

export default function CheatSheet({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<"menu" | "counter">("menu");
  return (
    <div className="modal-scrim" onClick={onClose}>
      <section className="sheet-modal cheat-sheet" role="dialog" aria-modal="true" aria-label="Pocket Neapolitan cheat sheet" data-cheatsheet onClick={(e) => e.stopPropagation()}>
        <div className="sheet-modal-head">
          <div>
            <h2>Pocket Neapolitan Cheat Sheet</h2>
            <p>Menu words and counter etiquette for David &amp; Ale</p>
          </div>
          <button type="button" className="card-close in-flow" aria-label="Close cheat sheet" onClick={onClose}>
            <X size={17} strokeWidth={2} />
          </button>
        </div>
        <div className="tabs cheat-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "menu"} className={"tab" + (tab === "menu" ? " is-active" : "")} data-cheat-tab="menu" onClick={() => setTab("menu")}>
            Menu Decoder
          </button>
          <button type="button" role="tab" aria-selected={tab === "counter"} className={"tab" + (tab === "counter" ? " is-active" : "")} data-cheat-tab="counter" onClick={() => setTab("counter")}>
            Counter &amp; Phrases
          </button>
        </div>
        <div className="cheat-body">
          {tab === "menu" ? (
            <dl className="menu-list">
              {MENU.map((m) => (
                <div key={m.term} className="menu-item">
                  <dt>{m.term}</dt>
                  <dd>{m.text}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <>
              <section className="counter-card">
                <h3>At the espresso bar</h3>
                <ol className="counter-steps">
                  <li>Pay at the <em>cassa</em> (till) first and take the receipt (scontrino).</li>
                  <li>Hand the receipt to the barista at the <em>bancone</em> (counter) and order.</li>
                  <li>Drink standing at the counter: an espresso is usually €1 to €1.20.</li>
                  <li>Expect a hot cup and a small glass of water first, to cleanse the palate.</li>
                </ol>
              </section>
              <section className="counter-card">
                <h3>Quick phrases</h3>
                <ul className="phrase-list">
                  {PHRASES.map((p) => (
                    <li key={p.it}>
                      <span className="phrase-it">{p.it}</span>
                      <span className="phrase-en">{p.en}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
