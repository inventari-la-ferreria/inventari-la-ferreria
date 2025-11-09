import { collection, addDoc, doc, updateDoc, getDocs, query, where, Timestamp, getDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../app/firebase';
import type { Accessory } from '../shared/types';
import { logAction } from './logs';

export const getAccessories = async () => {
  const snapshot = await getDocs(collection(db, 'accessories'));
  // Excloure els accessoris marcats com a 'lost' perquè desapareguin del llistat
  return snapshot.docs
    .map(doc => ({ id: doc.id, ...(doc.data() as any) }))
    .filter((d) => (d.status || 'active') !== 'lost')
    .map((d) => ({
      ...d,
      purchaseDate: d.purchaseDate ? (d.purchaseDate as Timestamp).toDate() : undefined,
      installDate: d.installDate ? (d.installDate as Timestamp).toDate() : undefined,
      removalDate: d.removalDate ? (d.removalDate as Timestamp).toDate() : undefined,
      warrantyUntil: d.warrantyUntil ? (d.warrantyUntil as Timestamp).toDate() : undefined,
    } as Accessory));
};

export const addAccessory = async (
  data: Omit<Accessory, 'id'>,
  userId: string,
  userEmail: string
) => {
  const quantity = data.quantity || 1;
  const createdIds: string[] = [];

  // Si quantity > 1, creem múltiples documents individuals
  for (let i = 0; i < quantity; i++) {
    const docRef = await addDoc(collection(db, 'accessories'), {
      ...data,
      quantity: 1, // Cada document representa 1 unitat física
      // Només el primer pot tenir pcId assignat, la resta van com a 'spare'
      pcId: i === 0 && data.pcId ? data.pcId : null,
      status: i === 0 && data.pcId ? data.status : 'spare',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    createdIds.push(docRef.id);
  }

  await logAction(
    { uid: userId, email: userEmail, role: '', displayName: '' },
    'ACCESSORY_ADD',
    `Va afegir ${quantity} unitat(s) de ${data.name} (${data.type})`,
    data.pcId
  );

  return createdIds[0]; // Retornar el ID del primer documento creado
};

export const updateAccessory = async (
  id: string,
  data: Partial<Accessory>,
  userId: string,
  userEmail: string
) => {
  const docRef = doc(db, 'accessories', id);
  await updateDoc(docRef, {
    ...data,
    updatedAt: new Date(),
  });

  await logAction(
    { uid: userId, email: userEmail, role: '', displayName: '' },
    'ACCESSORY_EDIT',
    `Va actualitzar l\'accessori ${data.name || id}`,
    data.pcId
  );
};

export const unassignAccessory = async (
  id: string,
  accessoryName: string,
  userId: string,
  userEmail: string,
  pcId: string
) => {
  const docRef = doc(db, 'accessories', id);
  await updateDoc(docRef, {
    pcId: null,
    status: 'spare',
    removalDate: new Date(),
    updatedAt: new Date(),
  });

  await logAction(
    { uid: userId, email: userEmail, role: '', displayName: '' },
    'ACCESSORY_REMOVE',
    `Va desassignar l\'accessori ${accessoryName}`,
    pcId
  );
};

export const removeAccessory = async (
  id: string,
  accessoryName: string,
  userId: string,
  userEmail: string,
  pcId?: string
) => {
  const docRef = doc(db, 'accessories', id);
  const snapshot = await getDoc(docRef);
  if (!snapshot.exists()) {
    throw new Error('No s\'ha trobat l\'accessori');
  }

  const data = snapshot.data() as any;

  // Copiem el document a una col·lecció d'eliminats per auditoria
  await addDoc(collection(db, 'accessories_deleted'), {
    originalId: id,
    deletedAt: new Date(),
    deletedBy: { uid: userId, email: userEmail },
    ...data,
  });

  // Eliminem el document original
  await deleteDoc(docRef);

  await logAction(
    { uid: userId, email: userEmail, role: '', displayName: '' },
    'ACCESSORY_REMOVE',
    `Va eliminar l\'accessori ${accessoryName}`,
    pcId
  );
};

export const getAccessoriesByPc = async (pcId: string) => {
  const q = query(
    collection(db, 'accessories'),
    where('pcId', '==', pcId),
    where('status', '==', 'active')
  );
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as Accessory[];
};

export const getSpareAccessories = async () => {
  const q = query(
    collection(db, 'accessories'),
    where('status', '==', 'spare')
  );
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as Accessory[];
};

// --- Accessoris eliminats (auditoria) ---
export const getDeletedAccessories = async () => {
  const snapshot = await getDocs(collection(db, 'accessories_deleted'));
  return snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
};

export const restoreDeletedAccessory = async (deletedId: string, userId: string, userEmail: string) => {
  const delRef = doc(db, 'accessories_deleted', deletedId);
  const snap = await getDoc(delRef);
  if (!snap.exists()) throw new Error('No s\'ha trobat el registre eliminat');
  const data = snap.data() as any;

  // Eliminem els camps d'auditoria
  const { originalId, deletedAt, deletedBy, ...rest } = data;

  const newDocRef = await addDoc(collection(db, 'accessories'), {
    ...rest,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // Eliminem el registre d'eliminats
  await deleteDoc(delRef);

  await logAction(
    { uid: userId, email: userEmail, role: '', displayName: '' },
    'ACCESSORY_ADD',
    `Va restaurar l\'accessori ${rest.name}`,
    rest.pcId
  );

  return newDocRef.id;
};

export const permanentlyDeleteAccessory = async (deletedId: string, userId: string, userEmail: string) => {
  const delRef = doc(db, 'accessories_deleted', deletedId);
  const snap = await getDoc(delRef);
  if (!snap.exists()) throw new Error('No s\'ha trobat el registre eliminat');
  const data = snap.data() as any;

  await deleteDoc(delRef);

  await logAction(
    { uid: userId, email: userEmail, role: '', displayName: '' },
    'ACCESSORY_DELETE',
    `Va eliminar permanentment el registre de l\'accessori ${data.name || deletedId}`,
    data.pcId
  );
};
