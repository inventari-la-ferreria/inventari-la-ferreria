import { db } from '../lib/firebaseClient';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export async function logAudit(entry: { action: string; target: { type: string; id: string }; meta?: Record<string, any> }) {
  try {
    await addDoc(collection(db, 'audits'), {
      ...entry,
      at: serverTimestamp(),
      meta: { ...(entry.meta || {}), userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'node' }
    });
  } catch (e) {
    console.warn('audit log failed', e);
  }
}
