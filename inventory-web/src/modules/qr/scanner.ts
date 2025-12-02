import { auth, db } from '../../app/firebase';
import { doc, getDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { signInWithRedirect, GoogleAuthProvider } from 'firebase/auth';
import type { UserRole as Role } from '../../shared/types';
import type { QrPayload } from '../../qr/parser';

function normalizeId(str: string): string {
  return String(str).trim();
}

// Acepta URL, URN inv:v1:..., JSON o ID directo
export function parseQrPayload(text: string): QrPayload {
  const raw = text.trim();

  // 1) URL
  if (/^https?:\/\//i.test(raw)) {
    try {
      const u = new URL(raw);
      // /inventario/pc/PC001  o /pc/PC001
      const parts = u.pathname.split('/').filter(Boolean);
      // intenta detectar "pc" o "component"
      const i = parts.findIndex(p => p === 'pc' || p === 'component');
      if (i >= 0 && parts[i + 1]) {
        return { type: parts[i] as 'pc' | 'component', id: normalizeId(parts[i + 1]), meta: { src: 'url' } };
      }
      // fallback: ?pcId=...
      const pcId = u.searchParams.get('pcId');
      if (pcId) return { type: 'pc', id: normalizeId(pcId), meta: { src: 'url' } };
    } catch (_) {}
  }

  // 2) URN v1: inv:v1:pc:PC001
  if (/^inv:v1:(pc|component):/i.test(raw)) {
    const [, , type, id] = raw.split(':'); // ['inv','v1','pc','PC001']
    return { type: type.toLowerCase() as 'pc' | 'component', id: normalizeId(id), meta: { src: 'urn' } };
  }

  // 3) JSON
  if (raw.startsWith('{') && raw.endsWith('}')) {
    try {
      const obj = JSON.parse(raw);
      if (obj && (obj.type === 'pc' || obj.type === 'component') && obj.id) {
        return { type: obj.type, id: normalizeId(obj.id), meta: { src: 'json', v: obj.v } };
      }
    } catch (_) {}
  }

  // 4) ID directo → asumimos PC
  return { type: 'pc', id: normalizeId(raw), meta: { src: 'id' } };
}

export async function ensureSignedIn() {
  if (auth.currentUser) return auth.currentUser;
  const provider = new GoogleAuthProvider();
  // Usar redirect en lugar de popup para evitar problemas de COOP
  await signInWithRedirect(auth, provider);
  // Nota: después del redirect, la página se recargará automáticamente
  return auth.currentUser;
}

export async function getRole(uid: string): Promise<Role> {
  const snap = await getDoc(doc(db, 'users', uid));
  const role = snap.exists() ? (snap.data().role as Role || 'consultant') : 'consultant';
  return role;
}

export async function logAudit(entry: {
  action: string;
  target: { type: string; id: string };
  meta?: Record<string, any>;
}) {
  try {
    await addDoc(collection(db, 'audits'), {
      ...entry,
      at: serverTimestamp(),
      by: auth.currentUser?.uid || null,
    });
  } catch (e) {
    // opcional: silencia pero muestra en consola para debug
    console.warn('audit log failed', e);
  }
}

export async function resolveAndNavigate(payload: QrPayload, navigate: (path: string) => void) {
  const { type, id } = payload;
  if (!id) throw new Error('QR sin ID');

  const ref = doc(db, type === 'component' ? 'components' : 'pcs', id);
  const snap = await getDoc(ref);

  if (!snap.exists()) {
    await logAudit({ action: 'qr_open_not_found', target: { type: String(type), id: String(id) } });
    throw new Error(`No existe ${type} con ID ${id}`);
  }

  await logAudit({ action: 'qr_open', target: { type: String(type), id: String(id) }, meta: { src: payload.meta?.src } });

  // Navega a la ficha
  navigate(type === 'component' ? `/component/${id}` : `/pc/${id}`);
}