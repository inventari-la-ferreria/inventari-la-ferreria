import { doc, setDoc, Timestamp } from 'firebase/firestore';
import { db } from '../app/firebase';

type RawData = Record<string, any>;

function parseDateToTimestamp(value: any) {
  if (!value) return value;
  // already a Timestamp-like object?
  if (value && typeof value === 'object' && value._seconds) return value;
  // ISO string
  if (typeof value === 'string' && !Number.isNaN(Date.parse(value))) {
    return Timestamp.fromDate(new Date(value));
  }
  return value;
}

export async function importDatabaseFromObject(data: RawData, onProgress?: (msg: string) => void) {
  // Expect data.pcs, data.components, data.accessories, data.actions_log (all objects keyed by id)
  try {
    const pcs = data.pcs || {};
    const components = data.components || {};
    const accessories = data.accessories || {};
    const actions_log = data.actions_log || {};

    // Import PCs and their incidents
    const pcIds = Object.keys(pcs);
    for (const id of pcIds) {
      const pc = { ...pcs[id] };
      // convert known date fields
      if (pc.createdAt) pc.createdAt = parseDateToTimestamp(pc.createdAt);
      if (pc.updatedAt) pc.updatedAt = parseDateToTimestamp(pc.updatedAt);

      // remove incidents property from root pc before writing
      const incidents = Array.isArray(pc.incidents) ? pc.incidents : (pc.incidents || []);
      delete pc.incidents;

      await setDoc(doc(db, 'pcs', id), pc);
      if (onProgress) onProgress(`PC ${id} importada`);

      // import incidents for this pc
      for (const inc of incidents) {
        const incId = inc.id || inc._id || (Math.random() + '').slice(2);
        const incCopy = { ...inc };
        if (incCopy.createdAt) incCopy.createdAt = parseDateToTimestamp(incCopy.createdAt);
        if (incCopy.resolvedAt) incCopy.resolvedAt = parseDateToTimestamp(incCopy.resolvedAt);
        await setDoc(doc(db, `pcs/${id}/incidents`, incId), incCopy);
        if (onProgress) onProgress(`Incidencia ${incId} (PC ${id}) importada`);
      }
    }

    // Components
    const compIds = Object.keys(components);
    for (const id of compIds) {
      const c = { ...components[id] };
      if (c.installDate) c.installDate = parseDateToTimestamp(c.installDate);
      await setDoc(doc(db, 'components', id), c);
      if (onProgress) onProgress(`Componente ${id} importado`);
    }

    // Accessories
    const accIds = Object.keys(accessories);
    for (const id of accIds) {
      const a = { ...accessories[id] };
      if (a.purchaseDate) a.purchaseDate = parseDateToTimestamp(a.purchaseDate);
      if (a.installDate) a.installDate = parseDateToTimestamp(a.installDate);
      if (a.removalDate) a.removalDate = parseDateToTimestamp(a.removalDate);
      await setDoc(doc(db, 'accessories', id), a);
      if (onProgress) onProgress(`Accesorio ${id} importado`);
    }

    // Actions log
    const logIds = Object.keys(actions_log);
    for (const id of logIds) {
      const l = { ...actions_log[id] };
      if (l.date) l.date = parseDateToTimestamp(l.date);
      if (l.timestamp) l.timestamp = parseDateToTimestamp(l.timestamp);
      await setDoc(doc(db, 'actions_log', id), l);
      if (onProgress) onProgress(`Log ${id} importado`);
    }

    return { pcs: pcIds.length, components: compIds.length, accessories: accIds.length, actions: logIds.length };
  } catch (err) {
    console.error('Error importing DB:', err);
    throw err;
  }
}
