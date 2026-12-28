import { initializeApp } from "firebase/app";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from "firebase/firestore";

// Firebase web config is public by design; access is controlled by firestore.rules.
const firebaseConfig = {
  apiKey: "AIzaSyCqyeTkKCnH1o4nxWEW1PmD8d2CMOASU5I",
  authDomain: "napoli-map-davej91.firebaseapp.com",
  projectId: "napoli-map-davej91",
  storageBucket: "napoli-map-davej91.firebasestorage.app",
  messagingSenderId: "1026927478270",
  appId: "1:1026927478270:web:c25cab93a2a6a7f20fecaf",
};

export const TRIP_SPOTS_PATH = ["trips", "napoli-2027", "spots"] as const;
export const TRIP_QUESTS_PATH = ["trips", "napoli-2027", "meta", "quests"] as const;
export const TRIP_ROUTES_PATH = ["trips", "napoli-2027", "routes"] as const;
export const TRIP_BOOKINGS_PATH = ["trips", "napoli-2027", "bookings"] as const;
export const TRIP_CUSTOM_PINS_PATH = ["trips", "napoli-2027", "customPins"] as const;
export const TRIP_LOGGED_PLACES_PATH = ["trips", "napoli-2027", "loggedPlaces"] as const;

const app = initializeApp(firebaseConfig);

function createDb(): Firestore {
  try {
    if (typeof indexedDB === "undefined") return getFirestore(app);
    return initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch {
    return getFirestore(app);
  }
}

export const db = createDb();
