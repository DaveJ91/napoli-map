import { useState } from "react";
import { Utensils } from "lucide-react";
import menusData from "./menus.json";

export type MenuItem = {
  name: string;
  price?: string | null;
  note?: string;
  tag?: string;
};

type SpotMenu = {
  spotId: string;
  name: string;
  category: string;
  items: MenuItem[];
};

const MENUS = menusData as unknown as Record<string, SpotMenu>;

export default function SignatureMenu({ spotId }: { spotId: string }) {
  const [expanded, setExpanded] = useState(false);
  const menu = MENUS[spotId];
  if (!menu || !Array.isArray(menu.items) || menu.items.length === 0) return null;

  const visible = expanded ? menu.items : menu.items.slice(0, 3);
  const hasMore = menu.items.length > 3;

  return (
    <section className="sig-menu" data-signature-menu aria-label="Signature menu">
      <div className="sig-menu-head">
        <h3><Utensils size={14} strokeWidth={2} /> What to order</h3>
        {hasMore && (
          <button type="button" className="sig-menu-toggle" onClick={() => setExpanded((v) => !v)}>
            {expanded ? "Show fewer" : `Show all (${menu.items.length})`}
          </button>
        )}
      </div>
      <ul className="sig-menu-list">
        {visible.map((item) => (
          <li key={item.name} className="sig-menu-item">
            <div className="sig-menu-row">
              <strong className="sig-menu-name">{item.name}</strong>
              {item.price && <span className="sig-menu-price">{item.price}</span>}
            </div>
            {item.note && <p className="sig-menu-note">{item.note}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
