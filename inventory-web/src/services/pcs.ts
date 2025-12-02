import { collection, doc, getDoc, getDocs, query, where, orderBy, limit, startAfter, setDoc, updateDoc, deleteDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db } from '../lib/firebaseClient';
import type { Pc } from '../shared/types';

type ListOptions = {
  status?: string;
  location?: string;
  search?: string;
  pageSize?: number;
  cursor?: any;
};

export const listPCs = async (opts: ListOptions = {}) => {
  const pageSize = opts.pageSize ?? 25;
  let q: any = query(collection(db, 'pcs'));

  if (opts.status) q = query(q, where('status', '==', opts.status));
  if (opts.location) q = query(q, where('location', '==', opts.location));
  if (!opts.search) q = query(q, orderBy('createdAt', 'desc'), limit(pageSize));
  else q = query(q, orderBy('code'), limit(pageSize));

  if (opts.cursor) q = query(q, startAfter(opts.cursor));

  const snap = await getDocs(q);
  const pcs = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as Pc[];
  const nextCursor = snap.docs.at(-1) ?? null;
  return { pcs, nextCursor };
};

export const getPC = async (pcId: string) => {
  const snap = await getDoc(doc(db, 'pcs', pcId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as any) } as Pc;
};

export const createPC = async (pcId: string, data: Partial<Pc>, createdBy: string) => {
  const payload = {
    ...data,
    createdBy,
    updatedBy: createdBy,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  } as any;
  await setDoc(doc(db, 'pcs', pcId), payload);
};

export const updatePC = async (pcId: string, partial: Partial<Pc>, updatedBy: string) => {
  await updateDoc(doc(db, 'pcs', pcId), {
    ...partial,
    updatedAt: serverTimestamp(),
    updatedBy,
  } as any);
};

export const deletePC = async (pcId: string) => {
  await deleteDoc(doc(db, 'pcs', pcId));
};

export const checkDuplicatePC = async (identifier: string, saceNumber: string | null | undefined, excludeId?: string): Promise<{ isDuplicate: boolean; duplicateField: 'identifier' | 'saceNumber' | null; existingPc?: any }> => {
  const pcsRef = collection(db, 'pcs');

  // Verificar si existe un PC con el mismo identificador (tag)
  const identifierQuery = query(pcsRef, where('tag', '==', identifier));
  const identifierSnap = await getDocs(identifierQuery);

  for (const doc of identifierSnap.docs) {
    if (doc.id !== excludeId) {
      return {
        isDuplicate: true,
        duplicateField: 'identifier',
        existingPc: { id: doc.id, ...doc.data() }
      };
    }
  }

  // Verificar si existe un PC con el mismo SACE number (solo si se proporciona)
  if (saceNumber && saceNumber.trim() !== '') {
    const saceQuery = query(pcsRef, where('saceNumber', '==', saceNumber));
    const saceSnap = await getDocs(saceQuery);

    for (const doc of saceSnap.docs) {
      if (doc.id !== excludeId) {
        return {
          isDuplicate: true,
          duplicateField: 'saceNumber',
          existingPc: { id: doc.id, ...doc.data() }
        };
      }
    }
  }

  return { isDuplicate: false, duplicateField: null };
};

export const subscribePC = () => {
  const unsub = () => { };
  // to implement: onSnapshot(doc(db, 'pcs', pcId), (snap)=> cb(...))
  return unsub;
};

// CSV import/export placeholders
export const importPCsFromCsv = async () => {
  // implement batching and upsert logic
  const batch = writeBatch(db);
  // ...
  await batch.commit();
};

export const exportPCsToCsv = async () => {
  const snap = await getDocs(collection(db, 'pcs'));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
};

/**
 * Genera el siguiente TAG automático en formato PC-XXXXX
 * Busca el último TAG numérico más alto y retorna el siguiente
 */
export const getNextPcTag = async (): Promise<string> => {
  try {
    const pcsRef = collection(db, 'pcs');
    const snapshot = await getDocs(pcsRef);

    let maxNumber = 0;

    // Buscar el número más alto en los TAGs existentes
    snapshot.docs.forEach((doc) => {
      const data = doc.data();
      const tag = data.tag || '';

      // Verificar si el TAG sigue el formato PC-XXXXX
      const match = tag.match(/^PC-(\d+)$/i);
      if (match) {
        const number = parseInt(match[1], 10);
        if (number > maxNumber) {
          maxNumber = number;
        }
      }
    });

    // Generar el siguiente número con padding de 5 dígitos
    const nextNumber = maxNumber + 1;
    return `PC-${String(nextNumber).padStart(5, '0')}`;
  } catch (error) {
    console.error('Error generant el següent TAG:', error);
    // En caso de error, retornar PC-00001 como fallback
    return 'PC-00001';
  }
};

export const updatePcExamMode = async (pcId: string, enabled: boolean, updatedBy: string) => {
  await updateDoc(doc(db, 'pcs', pcId), {
    examMode: enabled,
    updatedAt: serverTimestamp(),
    updatedBy,
  } as any);
};

export const setExamModeForClassroom = async (classroomName: string, enabled: boolean, updatedBy: string) => {
  const q = query(collection(db, 'pcs'), where('location', '==', classroomName));
  const snapshot = await getDocs(q);

  const batch = writeBatch(db);

  snapshot.docs.forEach((doc) => {
    batch.update(doc.ref, {
      examMode: enabled,
      updatedAt: serverTimestamp(),
      updatedBy,
    });
  });

  await batch.commit();
};

export default { listPCs, getPC, createPC, updatePC, deletePC, subscribePC, importPCsFromCsv, exportPCsToCsv, getNextPcTag, updatePcExamMode, setExamModeForClassroom };
