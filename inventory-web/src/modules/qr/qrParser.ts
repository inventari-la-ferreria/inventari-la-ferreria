import { type QrPayload } from '../../qr/parser';

function normalizeId(str: string): string {
  return String(str).trim();
}

export function parseQrPayload(text: string): QrPayload {
  const raw = text.trim();

  // 1) URL format (recommended)
  // https://laferreria-inventory.web.app/pc/PC001?src=qr&v=1
  // https://laferreria-inventory.web.app/assets/ASSET_ID?src=qr&v=1
  if (/^https?:\/\//i.test(raw)) {
    try {
      const u = new URL(raw);
      // /pc/PC001 or /inventory/pc/PC001 or /assets/ASSET_ID
      const parts = u.pathname.split('/').filter(Boolean);
      const i = parts.findIndex(p => p === 'pc' || p === 'component' || p === 'assets');
      if (i >= 0 && parts[i + 1]) {
        const segment = parts[i];
        const type = segment === 'assets' ? 'asset' : segment;
        return {
          type: type as 'pc' | 'component',
          id: normalizeId(parts[i + 1]),
          meta: { src: 'url', v: u.searchParams.get('v') }
        };
      }
      // fallback: ?pcId=...
      const pcId = u.searchParams.get('pcId');
      if (pcId) {
        return { type: 'pc', id: normalizeId(pcId), meta: { src: 'url' } };
      }
    } catch (_) {}
  }

  // 2) URN v1: inv:v1:pc:PC001 o inv:v1:asset:ASSET_ID
  if (/^inv:v1:(pc|component|asset):/i.test(raw)) {
    const [, , type, id] = raw.split(':');
    return { 
      type: type.toLowerCase() as 'pc' | 'component', 
      id: normalizeId(id), 
      meta: { src: 'urn' } 
    };
  }

  // 3) JSON format
  if (raw.startsWith('{') && raw.endsWith('}')) {
    try {
      const obj = JSON.parse(raw);
      if (obj && (obj.type === 'pc' || obj.type === 'component' || obj.type === 'asset') && obj.id) {
        return { 
          type: obj.type, 
          id: normalizeId(obj.id), 
          meta: { src: 'json', v: obj.v } 
        };
      }
    } catch (_) {}
  }

  // 4) Direct ID → assume PC
  return { type: 'pc', id: normalizeId(raw), meta: { src: 'id' } };
}

export function generateQrPayload(type: 'pc' | 'component' | 'asset', id: string): string {
  // Use recommended URN format (simple text-based scheme)
  return `inv:v1:${type}:${id}`;
}

export default { parseQrPayload, generateQrPayload };