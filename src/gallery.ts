import data from "./gallery.json";

export type GalleryPhoto = {
  src: string;
  tag: string;
  caption: string;
};

const GALLERY = data as Record<string, GalleryPhoto[]>;

/** Resolve a gallery src ("photos/<spotId>/1.jpg") against the deployed base path. */
export function photoUrl(src: string): string {
  if (/^(https?:)?\/\//.test(src)) return src;
  const base = import.meta.env.BASE_URL.endsWith("/") ? import.meta.env.BASE_URL : import.meta.env.BASE_URL + "/";
  return base + src.replace(/^\/+/, "").replace(/^napoli-map\//, "");
}

/** Photos for a spot, or an empty list when a spot has none yet. */
export function photosFor(spotId: string): GalleryPhoto[] {
  const list = GALLERY[spotId];
  return Array.isArray(list) ? list.filter((p) => p && typeof p.src === "string") : [];
}
