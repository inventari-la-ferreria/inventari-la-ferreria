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

export const subscribePC = () => {
  const unsub = () => {};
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

export default { listPCs, getPC, createPC, updatePC, deletePC, subscribePC, importPCsFromCsv, exportPCsToCsv };
