import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  connectFirestoreEmulator,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { getStorage, connectStorageEmulator } from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Validate required config in development
if (import.meta.env.DEV) {
  const requiredKeys = ['apiKey', 'authDomain', 'projectId'] as const;
  const missingKeys = requiredKeys.filter(key => !firebaseConfig[key]);
  if (missingKeys.length > 0) {
    console.warn(
      `Firebase config missing required keys: ${missingKeys.join(', ')}. ` +
      'Check your .env.local file has VITE_FIREBASE_* variables set.'
    );
  }
}

// Initialize Firebase (handle HMR gracefully)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize services
export const auth = getAuth(app);

// T071: Enable offline persistence with multi-tab support
// FR-011: Firestore MUST cache data locally for offline read capability
// Using new recommended API instead of deprecated enableMultiTabIndexedDbPersistence
// Note: initializeFirestore can only be called once, so we check if Firestore exists first
let db: ReturnType<typeof getFirestore>;
try {
  // Try to initialize with persistence settings
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  });
} catch (error) {
  // If Firestore was already initialized (e.g., during HMR), just get the existing instance
  db = getFirestore(app);
}
export { db };

// Initialize Firebase Storage
export const storage = getStorage(app);

// Connect to emulators in development
if (import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS === 'true') {
  try {
    connectAuthEmulator(auth, 'http://localhost:9099');
    connectFirestoreEmulator(db, 'localhost', 8080);
    connectStorageEmulator(storage, 'localhost', 9199);
  } catch {
    // Emulator already connected (during HMR)
  }
}

export default app;
