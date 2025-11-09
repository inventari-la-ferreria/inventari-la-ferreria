import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAx-dI37EWQTgeK0c_0elNPQfznrVE3v0s',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'laferreria-inventari.web.app',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'laferreria-inventari',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'laferreria-inventari.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '824830572641',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:824830572641:web:64fb2cdb4b77cc20131220',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-DG8KGTZ56F',
};

// Initialize app (idempotent)
export const app = getApps().length > 0 ? getApps()[0]! : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Exponer auth globalmente para que driveService pueda acceder al usuario actual
if (typeof window !== 'undefined') {
  (window as any).__firebaseAuth = auth;
}

// Initialize Firestore with modern cache settings (replaces deprecated enableIndexedDbPersistence)
export const db = getApps().length > 0 
  ? getFirestore(app)
  : initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager()
      })
    });

export const storage = getStorage(app);

export default { app, auth, db, storage, googleProvider };
