import { useCallback, useEffect, useRef, useState } from "react";
import { getNaplesSunsetLabel } from "../coupleFeatures";
import { fetchNaplesWeather, type NaplesWeather } from "../pass6";

export function useDeviceServices() {
  const [online, setOnline] = useState<boolean>(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  const [offlineReady, setOfflineReady] = useState(false);
  const [swReady, setSwReady] = useState(false);
  const [weather, setWeather] = useState<NaplesWeather | null>(null);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [sunsetInfo, setSunsetInfo] = useState(() => getNaplesSunsetLabel());
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToast((t) => (t === msg ? null : t));
    }, 4200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Online/offline listeners + Open-Meteo weather polling.
  useEffect(() => {
    let alive = true;
    const loadWeather = () => {
      if (!navigator.onLine) {
        setWeather(null);
        return;
      }
      fetchNaplesWeather().then((w) => {
        if (alive) setWeather(w);
      });
    };
    const onUp = () => {
      setOnline(true);
      loadWeather();
    };
    const onDown = () => {
      setOnline(false);
      setWeather(null);
    };
    loadWeather();
    const weatherInterval = window.setInterval(loadWeather, 15 * 60 * 1000);
    window.addEventListener("online", onUp);
    window.addEventListener("offline", onDown);
    return () => {
      alive = false;
      window.clearInterval(weatherInterval);
      window.removeEventListener("online", onUp);
      window.removeEventListener("offline", onDown);
    };
  }, []);

  // 30s sunset countdown + 60s Rome opening-hours clock + service worker photo-cache status.
  useEffect(() => {
    const sunsetId = window.setInterval(() => setSunsetInfo(getNaplesSunsetLabel()), 30_000);
    const tickId = window.setInterval(() => setNowTick(Date.now()), 60_000);
    if (!("serviceWorker" in navigator)) {
      return () => {
        window.clearInterval(sunsetId);
        window.clearInterval(tickId);
      };
    }
    const onMessage = (e: MessageEvent) => {
      const d = e.data as { type?: string; cached?: number; total?: number } | undefined;
      if (d && d.type === "PHOTOS_STATUS" && typeof d.cached === "number" && typeof d.total === "number") {
        setOfflineReady(d.total > 0 && d.cached >= d.total);
      }
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    navigator.serviceWorker.ready
      .then((reg) => {
        setSwReady(true);
        reg.active?.postMessage({ type: "PHOTOS_STATUS" });
      })
      .catch(() => undefined);
    return () => {
      window.clearInterval(sunsetId);
      window.clearInterval(tickId);
      navigator.serviceWorker.removeEventListener("message", onMessage);
    };
  }, []);

  const offlineLabel = !online ? "Offline mode, changes saved on this phone" : offlineReady ? "Offline ready" : null;

  return {
    online,
    offlineReady,
    swReady,
    offlineLabel,
    weather,
    nowTick,
    sunsetInfo,
    toast,
    showToast,
  };
}
