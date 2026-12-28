import { createClient } from "@supabase/supabase-js";

export const TRIP_ID = "napoli-2027";
export const TRIP_PHOTOS_BUCKET = "trip-photos";

// Publishable key is designed for browser clients; access is enforced by Postgres RLS policies.
const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || "https://ephfoetfkcyjgpgrezaf.supabase.co";
const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_ASjfUP47Xwao-DHbOvhB4A_5UNl0VUE";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, b64] = dataUrl.split(",", 2);
  const mimeMatch = header?.match(/^data:([^;]+);base64$/i);
  const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
  const bin = atob(b64 ?? "");
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

/**
 * Upload a compressed JPEG data URL to Supabase Storage (free 1 GB bucket)
 * and return its public CDN URL. Falls back to the data URL if offline.
 */
export async function uploadTripPhoto(
  folder: "polaroids" | "custom-pins",
  id: string,
  dataUrl: string,
): Promise<string> {
  if (!dataUrl.startsWith("data:")) return dataUrl;
  try {
    const objectPath = `${TRIP_ID}/${folder}/${id}.jpg`;
    const blob = dataUrlToBlob(dataUrl);
    const { error } = await supabase.storage
      .from(TRIP_PHOTOS_BUCKET)
      .upload(objectPath, blob, { upsert: true, contentType: blob.type || "image/jpeg" });
    if (error) return dataUrl;
    const { data } = supabase.storage.from(TRIP_PHOTOS_BUCKET).getPublicUrl(objectPath);
    // Append a cache-buster timestamp so replacing a Polaroid shows immediately.
    return data?.publicUrl ? `${data.publicUrl}?t=${Date.now()}` : dataUrl;
  } catch {
    return dataUrl;
  }
}

export async function removeTripPhoto(
  folder: "polaroids" | "custom-pins",
  id: string,
): Promise<void> {
  try {
    await supabase.storage
      .from(TRIP_PHOTOS_BUCKET)
      .remove([`${TRIP_ID}/${folder}/${id}.jpg`]);
  } catch {
    /* ignore storage cleanup failure when offline */
  }
}
