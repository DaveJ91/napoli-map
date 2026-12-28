import {
  Camera,
  Coffee,
  IceCreamCone,
  Landmark,
  Pizza,
  Store,
  UtensilsCrossed,
  Waves,
  Wine,
} from "lucide-react";
import type { Cat } from "../spots";

export function CatIcon({ cat, size = 14 }: { cat: Cat; size?: number }) {
  switch (cat) {
    case "Pizza":
      return <Pizza size={size} strokeWidth={1.8} />;
    case "Coffee":
      return <Coffee size={size} strokeWidth={1.8} />;
    case "Gelato":
      return <IceCreamCone size={size} strokeWidth={1.8} />;
    case "Eats":
      return <UtensilsCrossed size={size} strokeWidth={1.8} />;
    case "Markets":
      return <Store size={size} strokeWidth={1.8} />;
    case "Wine":
      return <Wine size={size} strokeWidth={1.8} />;
    case "Spas":
      return <Waves size={size} strokeWidth={1.8} />;
    case "Viewpoints":
      return <Camera size={size} strokeWidth={1.8} />;
    case "Sights":
      return <Landmark size={size} strokeWidth={1.8} />;
  }
}

export function GuestAvatarIcon({ size, className }: { size: number; className: string }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 44 44" width={size} height={size} fill="none">
        <circle cx="22" cy="22" r="20.5" fill="#F4ECE0" stroke="#C76E3B" strokeWidth="1.8" />
        <path d="M9 30.5c3.2-1.8 6.4-1.8 9.6 0s6.4 1.8 9.6 0 4.6-1.4 6.8-.4" stroke="#2C6A70" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M11 26.5 19.6 15.2a1.8 1.8 0 0 1 2.8 0l2.1 2.7 2.2-1.6a1.5 1.5 0 0 1 2.1.3L33 26.5" stroke="#B46534" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="29.5" cy="12.8" r="2.6" fill="#D4963A" />
      </svg>
    </span>
  );
}
