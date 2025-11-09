export type QrPayload = {
  type: 'pc' | 'component' | null;
  id: string | null;
  meta?: Record<string, any>;
};

export function parseQrPayload(text: string | null | undefined): QrPayload {
  if (!text) return { type: null, id: null, meta: { src: 'empty' } };
  const raw = String(text).trim();

  // A) scheme://pc/ID  (e.g. LFI://pc/ID) -- Acceptar cualquier esquema
  const schemeMatch = raw.match(/^([a-z][a-z0-9+\-.]*):\/\/(.+)$/i);
  if (schemeMatch) {
    try {
      const scheme = schemeMatch[1];
      const rest = schemeMatch[2];
      const parts = rest.split('/').filter(Boolean);
      const t = parts[0]?.toLowerCase();
      const id = parts[1];
      if ((t === 'pc' || t === 'component') && id) {
        return { type: t as 'pc' | 'component', id: id.trim(), meta: { src: 'scheme', scheme } };
      }
    } catch (_) {}
  }

  // B) URL
  if (/^https?:\/\//i.test(raw)) {
    try {
      const u = new URL(raw);
      const parts = u.pathname.split('/').filter(Boolean);
      const i = parts.findIndex(p => p === 'pc' || p === 'component');
      if (i >= 0 && parts[i + 1]) {
        return { type: parts[i] as 'pc' | 'component', id: parts[i + 1].trim(), meta: { src: 'url' } };
      }
      const pcId = u.searchParams.get('pcId');
      if (pcId) return { type: 'pc', id: pcId.trim(), meta: { src: 'url' } };
    } catch (_) {}
  }

  // 2) URN v1: inv:v1:pc:PC001
  if (/^inv:v1:(pc|component):/i.test(raw)) {
    const [, , type, id] = raw.split(':');
    return { type: (type || '').toLowerCase() as 'pc' | 'component', id: String(id || '').trim(), meta: { src: 'urn' } };
  }

  // 3) JSON
  if (raw.startsWith('{') && raw.endsWith('}')) {
    try {
      const obj = JSON.parse(raw);
      if (obj && (obj.type === 'pc' || obj.type === 'component') && obj.id) {
        return { type: obj.type, id: String(obj.id).trim(), meta: { src: 'json', v: obj.v } };
      }
    } catch (_) {}
  }

  // 4) ID directo
  return { type: 'pc', id: raw, meta: { src: 'id' } };
}

export function generateQrPayload(kind: 'pc' | 'component', id: string) {
  // Payload LFI scheme for compatibility with the mobile app
  return `LFI://${kind}/${id}`;
}
