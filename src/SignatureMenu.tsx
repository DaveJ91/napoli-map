import { useState } from "react";
import { Check, Plus, Utensils } from "lucide-react";
import menusData from "./menus.json";

export type MenuItem = {
  name: string;
  price?: string | null;
  note?: string;
  tag?: string;
  proteinGrams?: number;
  protein?: string;
};

type SpotMenu = {
  spotId: string;
  name: string;
  category: string;
  items: MenuItem[];
};

const MENUS = menusData as unknown as Record<string, SpotMenu>;

export default function SignatureMenu({
  spotId,
  onLogProtein,
}: {
  spotId: string;
  onLogProtein?: (grams: number, dishName: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [loggedKey, setLoggedKey] = useState<string | null>(null);
  const menu = MENUS[spotId];
  if (!menu || !Array.isArray(menu.items) || menu.items.length === 0) return null;

  const visible = expanded ? menu.items : menu.items.slice(0, 3);
  const hasMore = menu.items.length > 3;

  const handleLog = (item: MenuItem) => {
    if (!onLogProtein || !item.proteinGrams || item.proteinGrams <= 0) return;
    onLogProtein(item.proteinGrams, item.name);
    setLoggedKey(item.name);
    window.setTimeout(() => setLoggedKey((cur) => (cur === item.name ? null : cur)), 1800);
  };

  return (
    <section className="sig-menu" data-signature-menu aria-label="Signature menu">
      <div className="sig-menu-head">
        <span className="sig-menu-title">
          <Utensils size={13} strokeWidth={2} />
          What to order
        </span>
        {hasMore && (
          <button
            type="button"
            className="sig-menu-toggle"
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? "Show less" : `Show all (${menu.items.length})`}
          </button>
        )}
      </div>
      <ul className="sig-menu-list">
        {visible.map((item) => {
          const isLogged = loggedKey === item.name;
          return (
            <li key={item.name} className="sig-menu-item">
              <div className="sig-menu-row">
                <span className="sig-menu-name">{item.name}</span>
                {item.price && <span className="sig-menu-price">{item.price}</span>}
              </div>
              {item.note && <p className="sig-menu-note">{item.note}</p>}
              {(item.protein || (onLogProtein && (item.proteinGrams ?? 0) > 0)) && (
                <div className="sig-menu-meta">
                  {item.protein && (
                    <span className="sig-menu-protein" data-protein-pill>
                      {item.protein}
                    </span>
                  )}
                  {onLogProtein && (item.proteinGrams ?? 0) > 0 && (
                    <button
                      type="button"
                      className={"sig-menu-log" + (isLogged ? " is-logged" : "")}
                      data-log-protein
                      onClick={() => handleLog(item)}
                    >
                      {isLogged ? <Check size={11} strokeWidth={2.4} /> : <Plus size={11} strokeWidth={2.4} />}
                      <span>{isLogged ? "Logged" : "Log"}</span>
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
