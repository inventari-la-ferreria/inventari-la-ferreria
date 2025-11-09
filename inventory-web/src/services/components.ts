import { collection, addDoc, doc, updateDoc, getDocs, query, where, Timestamp, getDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../app/firebase';
import type { Component } from '../shared/types';
import { logAction } from './logs';


export const getComponents = async () => {
  const snapshot = await getDocs(collection(db, 'components'));
  // Excluir componentes marcados como 'removed' para que desaparezcan del listado tras "eliminarlos"
  return snapshot.docs
    .map(doc => ({ id: doc.id, ...(doc.data() as any) }))
    .filter((d) => (d.status || 'active') !== 'removed')
    .map((d) => ({
      ...d,
      purchaseDate: d.purchaseDate ? (d.purchaseDate as Timestamp).toDate() : undefined,
      installDate: d.installDate ? (d.installDate as Timestamp).toDate() : undefined,
      removalDate: d.removalDate ? (d.removalDate as Timestamp).toDate() : undefined,
      warrantyUntil: d.warrantyUntil ? (d.warrantyUntil as Timestamp).toDate() : undefined,
    } as Component));
};

export const addComponent = async (
  data: Omit<Component, 'id'>,
  userId: string,
  userEmail: string
) => {
  const docRef = await addDoc(collection(db, 'components'), {
    ...data,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  await logAction(
    { uid: userId, email: userEmail, role: '', displayName: '' },
    'COMPONENT_ADD',
    `Añadió el componente ${data.name} (${data.type})`,
    data.pcId
  );

  return docRef.id;
};

export const updateComponent = async (
  id: string,
  data: Partial<Component>,
  userId: string,
  userEmail: string
) => {
  const docRef = doc(db, 'components', id);
  await updateDoc(docRef, {
    ...data,
    updatedAt: new Date(),
  });

  await logAction(
    { uid: userId, email: userEmail, role: '', displayName: '' },
    'COMPONENT_EDIT',
    `Actualizó el componente ${data.name || id}`,
    data.pcId
  );
};

export const removeComponent = async (
  id: string,
  componentName: string,
  userId: string,
  userEmail: string,
  pcId?: string
) => {
  const docRef = doc(db, 'components', id);
  const snapshot = await getDoc(docRef);
  if (!snapshot.exists()) {
    throw new Error('Componente no encontrado');
  }

  const data = snapshot.data() as any;

  // Copiar el documento a una colección de eliminados para auditoría
  await addDoc(collection(db, 'components_deleted'), {
    originalId: id,
    deletedAt: new Date(),
    deletedBy: { uid: userId, email: userEmail },
    ...data,
  });

  // Eliminar el documento original
  await deleteDoc(docRef);

  await logAction(
    { uid: userId, email: userEmail, role: '', displayName: '' },
    'COMPONENT_REMOVE',
    `Eliminó el accesorio ${componentName}`,
    pcId
  );
};

export const getComponentsByPc = async (pcId: string) => {
  const q = query(
    collection(db, 'components'),
    where('pcId', '==', pcId),
    where('status', '==', 'active')
  );
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as Component[];
};

export const getSpareComponents = async () => {
  const q = query(
    collection(db, 'components'),
    where('status', '==', 'spare')
  );
  
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as Component[];
};

// --- Deleted components (audit) ---
export const getDeletedComponents = async () => {
  const snapshot = await getDocs(collection(db, 'components_deleted'));
  return snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
};

export const restoreDeletedComponent = async (deletedId: string, userId: string, userEmail: string) => {
  const delRef = doc(db, 'components_deleted', deletedId);
  const snap = await getDoc(delRef);
  if (!snap.exists()) throw new Error('Registro eliminado no encontrado');
  const data = snap.data() as any;

  // Remove audit fields
  const { originalId, deletedAt, deletedBy, ...rest } = data;

  const newDocRef = await addDoc(collection(db, 'components'), {
    ...rest,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // Remove deleted record
  await deleteDoc(delRef);

  await logAction(
    { uid: userId, email: userEmail, role: '', displayName: '' },
    'COMPONENT_ADD',
    `Restauró el accesorio ${rest.name}`,
    rest.pcId
  );

  return newDocRef.id;
};

export const permanentlyDeleteDeletedComponent = async (deletedId: string, userId: string, userEmail: string) => {
  const delRef = doc(db, 'components_deleted', deletedId);
  const snap = await getDoc(delRef);
  if (!snap.exists()) throw new Error('Registro eliminado no encontrado');
  const data = snap.data() as any;

  await deleteDoc(delRef);

  await logAction(
    { uid: userId, email: userEmail, role: '', displayName: '' },
    'COMPONENT_REMOVE',
    `Eliminó permanentemente registro de accesorio ${data.name || deletedId}`,
    data.pcId
  );
};