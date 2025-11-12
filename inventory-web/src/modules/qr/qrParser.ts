import { type QrPayload } from '../../qr/parser';

function normalizeId(str: string): string {
  return String(str).trim();
}

export function parseQrPayload(text: string): QrPayload {
  const raw = text.trim();

  // 1) Legacy LFI scheme: LFI://pc/PC001 o LFI://asset/ABC123
  if (/^LFI:\/\//i.test(raw)) {
    try {
      const withoutScheme = raw.substring(6); // Quitar "LFI://"
      const parts = withoutScheme.split('/').filter(Boolean);
      if (parts.length >= 2) {
        const type = parts[0].toLowerCase();
        const id = parts.slice(1).join('/');
        
        if (type === 'pc' || type === 'component' || type === 'asset') {
          return {
            type: type as 'pc' | 'component',
            id: normalizeId(id),
            meta: { src: 'lfi-legacy' }
          };
        }
      }
    } catch (_) {}
  }

  // 2) URN v1: inv:v1:asset:ABC123 (nuevo formato para assets)
  if (/^inv:v1:(pc|component|asset):/i.test(raw)) {
    const [, , type, id] = raw.split(':');
    return { 
      type: type.toLowerCase() as 'pc' | 'component', 
      id: normalizeId(id), 
      meta: { src: 'urn' } 
    };
  }

  // 3) URL format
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

  // 4) JSON format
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

  // 5) Direct ID → assume PC
  return { type: 'pc', id: normalizeId(raw), meta: { src: 'id' } };
}

export function generateQrPayload(type: 'pc' | 'component' | 'asset', id: string): string {
  // PCs y components usan formato legacy LFI:// para compatibilidad con app Android
  // Assets usan URN moderno
  if (type === 'asset') {
    return `inv:v1:asset:${id}`;
  } else {
    return `LFI://${type}/${id}`;
  }
}

export default { parseQrPayload, generateQrPayload };