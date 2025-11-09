import { getAnalytics } from 'firebase/analytics';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import firebaseClient, { auth as clientAuth, db as clientDb, storage as clientStorage } from '../lib/firebaseClient';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

// eslint-disable-next-line no-console
console.debug('Firebase config projectId=', import.meta.env.VITE_FIREBASE_PROJECT_ID);

export const app = firebaseClient.app;
export const auth = clientAuth;
export const db = clientDb;
export const storage = clientStorage;

export const analytics =
  typeof window !== 'undefined' && firebaseConfig.measurementId
    ? (() => {
        try {
          return getAnalytics(app);
        } catch (error) {
          // eslint-disable-next-line no-console
          console.warn('Firebase Analytics could not be initialised', error);
          return undefined;
        }
      })()
    : undefined;

const recaptchaKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

if (typeof window !== 'undefined' && recaptchaKey) {
  try {
    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(recaptchaKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.warn('Firebase App Check could not be initialised', error);
  }
}
