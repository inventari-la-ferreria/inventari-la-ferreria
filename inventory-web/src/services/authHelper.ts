import { auth, googleProvider } from '../lib/firebaseClient';
import { signInWithRedirect } from 'firebase/auth';

export async function ensureSignedIn() {
  if (auth.currentUser) return auth.currentUser;
  // Usar redirect en lugar de popup para evitar problemas de COOP
  await signInWithRedirect(auth, googleProvider);
  // Nota: después del redirect, la página se recargará automáticamente
  return auth.currentUser;
}

export default { ensureSignedIn };