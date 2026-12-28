import { useCallback, useEffect, useState, type RefObject } from "react";
import { LngLatBounds, type Map as MLMap, type PaddingOptions } from "maplibre-gl";
import type { HeroStorefrontsController } from "../heroStorefronts";
import {
  PROCIDA_IDS,
  TILT_3D,
  fitAllSpots,
  isMobile,
  zoomForSpan,
} from "../map/routeOverlay";
import { PRESETS, SPOT_BY_ID, type Preset, type Spot, type TripDay } from "../spots";

const ORBIT_DEG_PER_SEC = 6;
const CLOSEUP_ZOOM = 17.35;
const CLOSEUP_PITCH = 62;

/** Lightly prefetch z=14 tiles for Centro Storico, Vomero, and Lungomare once the map is idle. */
export function warmKeyPresetTiles(map: MLMap): void {
  try {
    const src = map.getSource("openmaptiles") as unknown as { tiles?: string[] } | undefined;
    const tpl = src?.tiles?.[0];
    if (!tpl || !tpl.includes("{z}")) return;
    const z = 14;
    const n = 1 << z;
    const tileCoords = new Set<string>();
    const anchors: [number, number][] = [
      [14.254, 40.85], // Centro Storico
      [14.232, 40.845], // Vomero
      [14.242, 40.831], // Lungomare
    ];
    for (const [lng, lat] of anchors) {
      const cx = Math.floor(((lng + 180) / 360) * n);
      const latRad = (lat * Math.PI) / 180;
      const cy = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n);
      tileCoords.add(`${cx},${cy}`);
      tileCoords.add(`${cx + 1},${cy}`);
      tileCoords.add(`${cx},${cy + 1}`);
    }
    for (const key of tileCoords) {
      const [x, y] = key.split(",");
      const url = tpl.replace("{z}", String(z)).replace("{x}", x).replace("{y}", y);
      fetch(url, { mode: "cors", credentials: "omit" }).catch(() => undefined);
    }
  } catch {
    // ignore silent warm-up failure
  }
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function spotCardPadding(): PaddingOptions {
  return isMobile()
    ? { top: 120, bottom: 330, left: 0, right: 0 }
    : { top: 110, bottom: 0, left: 0, right: 440 };
}

function closeUpPadding(): PaddingOptions {
  return isMobile()
    ? { top: 96, bottom: 200, left: 0, right: 0 }
    : { top: 110, bottom: 0, left: 0, right: 440 };
}

export type FitCoordsBoundsOptions = {
  mobilePadding: PaddingOptions;
  desktopPadding: PaddingOptions;
  pitch?: number;
  maxZoom: number;
  duration?: number;
};

export type UseMapCameraParams = {
  mapRef: RefObject<MLMap | null>;
  heroLayerRef: RefObject<HeroStorefrontsController | null>;
  selectedId: string | null;
  stopsForDay: (day: TripDay) => Spot[];
  onPresetChange: (presetId: string) => void;
  onClearSelection: () => void;
};

export function useMapCamera({
  mapRef,
  heroLayerRef,
  selectedId,
  stopsForDay,
  onPresetChange,
  onClearSelection,
}: UseMapCameraParams) {
  const [is3D, setIs3D] = useState(true);
  const [orbitingSpotId, setOrbitingSpotId] = useState<string | null>(null);
  const isOrbiting3D = orbitingSpotId !== null && orbitingSpotId === selectedId;

  const stopOrbit3D = useCallback(() => {
    setOrbitingSpotId(null);
  }, []);

  const ensure3DEnabled = useCallback(
    (map: MLMap) => {
      if (is3D) return;
      setIs3D(true);
      try {
        map.setTerrain({ source: "naples-dem", exaggeration: 1.35 });
      } catch {
        /* ignore */
      }
    },
    [is3D],
  );

  // Silky-smooth gentle camera bearing rotation while orbiting; zero work when stopped.
  useEffect(() => {
    if (!isOrbiting3D || !orbitingSpotId) return;
    const map = mapRef.current;
    const spot = SPOT_BY_ID.get(orbitingSpotId);
    if (!map || !spot) return;

    let cancelled = false;
    let rafId = 0;
    let lastTs = 0;

    const cancelOrbit = () => {
      if (cancelled) return;
      cancelled = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      setOrbitingSpotId(null);
    };

    const onUserRotateOrPitch = (e: { originalEvent?: Event }) => {
      if (e.originalEvent) cancelOrbit();
    };

    const canvas = map.getCanvas();
    map.on("dragstart", cancelOrbit);
    map.on("wheel", cancelOrbit);
    map.on("touchstart", cancelOrbit);
    map.on("rotatestart", onUserRotateOrPitch);
    map.on("pitchstart", onUserRotateOrPitch);
    canvas.addEventListener("pointerdown", cancelOrbit, { passive: true });

    const tick = (now: number) => {
      if (cancelled) return;
      if (lastTs > 0) {
        const dtSec = Math.min(0.1, (now - lastTs) / 1000);
        const raw = map.getBearing() + ORBIT_DEG_PER_SEC * dtSec;
        const nextBearing = (((raw + 180) % 360) + 360) % 360 - 180;
        map.jumpTo({ bearing: nextBearing });
      }
      lastTs = now;
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (cancelled) return;
      lastTs = 0;
      rafId = window.requestAnimationFrame(tick);
    };

    const center = map.getCenter();
    const distKm = Math.hypot((spot.lat - center.lat) * 111, (spot.lng - center.lng) * 84);
    const alreadyFramed = distKm < 0.08 && map.getZoom() >= 16.5 && map.getPitch() >= 52;

    if (alreadyFramed) {
      startLoop();
    } else {
      map.once("moveend", startLoop);
      map.easeTo({
        center: [spot.lng, spot.lat],
        zoom: Math.max(map.getZoom(), CLOSEUP_ZOOM),
        pitch: Math.max(map.getPitch(), CLOSEUP_PITCH),
        duration: 650,
        easing: easeOutCubic,
        padding: closeUpPadding(),
        essential: true,
      });
    }

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      map.off("moveend", startLoop);
      map.off("dragstart", cancelOrbit);
      map.off("wheel", cancelOrbit);
      map.off("touchstart", cancelOrbit);
      map.off("rotatestart", onUserRotateOrPitch);
      map.off("pitchstart", onUserRotateOrPitch);
      canvas.removeEventListener("pointerdown", cancelOrbit);
    };
  }, [isOrbiting3D, orbitingSpotId, mapRef]);

  const flyToSpot = useCallback(
    (s: Spot) => {
      const map = mapRef.current;
      if (!map) return;
      setOrbitingSpotId(null);
      if (s.id !== "vesuvius" && s.id !== "pompeii") {
        heroLayerRef.current?.warmUp?.();
      }
      const padding = spotCardPadding();
      const targetZoom = s.id === "vesuvius" || s.id === "pompeii" ? 13.5 : 16.8;
      const c = map.getCenter();
      const distKm = Math.hypot((s.lat - c.lat) * 111, (s.lng - c.lng) * 84);
      if (distKm < 3.8 && s.id !== "vesuvius" && s.id !== "pompeii") {
        map.easeTo({
          center: [s.lng, s.lat],
          zoom: Math.max(map.getZoom(), 15.6),
          pitch: map.getPitch() > 5 ? Math.max(map.getPitch(), 56) : 58,
          duration: 700,
          easing: easeOutCubic,
          padding,
          essential: true,
        });
      } else {
        map.flyTo({
          center: [s.lng, s.lat],
          zoom: targetZoom,
          pitch: 60,
          bearing: -12,
          duration: 850,
          curve: 1.15,
          easing: easeOutCubic,
          padding,
          essential: true,
        });
      }
    },
    [mapRef, heroLayerRef],
  );

  const closeUpSpot3D = useCallback(
    (spot: Spot) => {
      const map = mapRef.current;
      if (!map) return;
      setOrbitingSpotId(null);
      heroLayerRef.current?.warmUp?.();
      ensure3DEnabled(map);
      map.flyTo({
        center: [spot.lng, spot.lat],
        zoom: CLOSEUP_ZOOM,
        pitch: CLOSEUP_PITCH,
        bearing: 0,
        duration: 950,
        curve: 1.15,
        easing: easeOutCubic,
        padding: closeUpPadding(),
        essential: true,
      });
    },
    [mapRef, heroLayerRef, ensure3DEnabled],
  );

  const toggleOrbit3D = useCallback(
    (spot: Spot) => {
      const map = mapRef.current;
      if (!map) return;
      if (orbitingSpotId === spot.id && selectedId === spot.id) {
        setOrbitingSpotId(null);
        return;
      }
      heroLayerRef.current?.warmUp?.();
      ensure3DEnabled(map);
      setOrbitingSpotId(spot.id);
    },
    [mapRef, heroLayerRef, ensure3DEnabled, orbitingSpotId, selectedId],
  );

  const frameDay = useCallback(
    (day: TripDay) => {
      const map = mapRef.current;
      if (!map) return;
      setOrbitingSpotId(null);
      const stops = stopsForDay(day);
      if (!stops.length) return;
      const b = new LngLatBounds();
      for (const s of stops) b.extend([s.lng, s.lat]);
      const mobile = isMobile();
      const wide = stops.some((s) => s.dayTrip);
      map.fitBounds(b, {
        padding: mobile
          ? { top: wide ? 250 : 230, bottom: wide ? 90 : 70, left: wide ? 48 : 40, right: wide ? 60 : 56 }
          : { top: wide ? 230 : 210, bottom: wide ? 100 : 70, left: wide ? 110 : 80, right: wide ? 120 : 90 },
        pitch: is3D ? (wide ? 40 : 48) : 0,
        maxZoom: wide ? 15 : 16.2,
        duration: 1600,
        essential: true,
      });
    },
    [mapRef, stopsForDay, is3D],
  );

  const frameProcida = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    setOrbitingSpotId(null);
    const b = new LngLatBounds();
    for (const id of PROCIDA_IDS) {
      const sp = SPOT_BY_ID.get(id);
      if (sp) b.extend([sp.lng, sp.lat]);
    }
    const mobile = isMobile();
    map.fitBounds(b, {
      padding: mobile
        ? { top: 300, bottom: 120, left: 46, right: 96 }
        : { top: 250, bottom: 170, left: 120, right: 130 },
      pitch: is3D ? 28 : 0,
      bearing: 0,
      maxZoom: 13,
      duration: 1800,
      essential: true,
    });
  }, [mapRef, is3D]);

  const frameAll = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    setOrbitingSpotId(null);
    fitAllSpots(map, true, is3D ? PRESETS[0].pitch : 0, PRESETS[0].bearing);
  }, [mapRef, is3D]);

  const goPreset = useCallback(
    (p: Preset) => {
      const map = mapRef.current;
      if (!map) return;
      setOrbitingSpotId(null);
      onPresetChange(p.id);
      onClearSelection();
      const pitch = is3D ? p.pitch : 0;
      if (p.id === "all") {
        fitAllSpots(map, true, pitch, p.bearing);
        return;
      }
      heroLayerRef.current?.warmUp?.();
      map.flyTo({
        center: [p.lng, p.lat],
        zoom: zoomForSpan(map, p.span, p.lat),
        pitch,
        bearing: p.bearing,
        duration: 1100,
        curve: 1.15,
        easing: easeOutCubic,
        padding: { top: 0, bottom: 0, left: 0, right: 0 },
        essential: true,
      });
    },
    [mapRef, heroLayerRef, is3D, onPresetChange, onClearSelection],
  );

  const flyToProcidaSpot = useCallback(
    (spot: Spot) => {
      const map = mapRef.current;
      if (!map) return;
      setOrbitingSpotId(null);
      heroLayerRef.current?.warmUp?.();
      map.flyTo({
        center: [spot.lng, spot.lat],
        zoom: 16.4,
        pitch: 58,
        bearing: -12,
        duration: 1200,
        curve: 1.15,
        easing: easeOutCubic,
        padding: spotCardPadding(),
        essential: true,
      });
    },
    [mapRef, heroLayerRef],
  );

  const flyToCoords = useCallback(
    (lng: number, lat: number, zoom = 16.2, opts?: { minZoom?: boolean; duration?: number; curve?: number; pitch?: number }) => {
      const map = mapRef.current;
      if (!map) return;
      setOrbitingSpotId(null);
      const targetZoom = opts?.minZoom ? Math.max(map.getZoom(), zoom) : zoom;
      if (targetZoom >= 13.5) heroLayerRef.current?.warmUp?.();
      map.flyTo({
        center: [lng, lat],
        zoom: targetZoom,
        ...(opts?.pitch !== undefined ? { pitch: opts.pitch } : { pitch: is3D ? 48 : 0 }),
        duration: opts?.duration ?? 820,
        curve: opts?.curve ?? 1.15,
        easing: easeOutCubic,
        essential: true,
      });
    },
    [mapRef, heroLayerRef, is3D],
  );

  const fitCoordsBounds = useCallback(
    (coords: readonly [number, number][], opts: FitCoordsBoundsOptions) => {
      const map = mapRef.current;
      if (!map || coords.length < 2) return;
      setOrbitingSpotId(null);
      const b = new LngLatBounds();
      for (const pt of coords) b.extend(pt);
      map.fitBounds(b, {
        padding: isMobile() ? opts.mobilePadding : opts.desktopPadding,
        ...(opts.pitch !== undefined ? { pitch: is3D ? opts.pitch : 0 } : {}),
        maxZoom: opts.maxZoom,
        duration: opts.duration ?? 1200,
        essential: true,
      });
    },
    [mapRef, is3D],
  );

  const toggle3D = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    setOrbitingSpotId(null);
    const next = !is3D;
    setIs3D(next);
    try {
      map.setTerrain(next ? { source: "naples-dem", exaggeration: 1.35 } : null);
    } catch {
      /* ignore */
    }
    map.easeTo({ pitch: next ? TILT_3D : 0, duration: 680, easing: easeOutCubic, essential: true });
  }, [mapRef, is3D]);

  const resetNorth = useCallback(() => {
    setOrbitingSpotId(null);
    mapRef.current?.easeTo({ bearing: 0, duration: 520, easing: easeOutCubic, essential: true });
  }, [mapRef]);

  const zoomIn = useCallback(() => {
    mapRef.current?.zoomIn({ duration: 300 });
  }, [mapRef]);

  const zoomOut = useCallback(() => {
    mapRef.current?.zoomOut({ duration: 300 });
  }, [mapRef]);

  return {
    is3D,
    setIs3D,
    isOrbiting3D,
    stopOrbit3D,
    flyToSpot,
    closeUpSpot3D,
    toggleOrbit3D,
    frameDay,
    frameProcida,
    frameAll,
    goPreset,
    flyToProcidaSpot,
    flyToCoords,
    fitCoordsBounds,
    toggle3D,
    resetNorth,
    zoomIn,
    zoomOut,
  };
}
