import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, setPersistence, inMemoryPersistence } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const firebaseApp = initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const googleProvider = new GoogleAuthProvider();

// Keep the Firebase session in memory only: no ID or refresh token is written to
// localStorage/IndexedDB where script injection could read it. A page refresh is
// restored from the httpOnly session cookie (GET /api/auth/session) instead.
setPersistence(auth, inMemoryPersistence).catch(() => {
  /* persistence is best-effort; sign-in still works for the active tab */
});
