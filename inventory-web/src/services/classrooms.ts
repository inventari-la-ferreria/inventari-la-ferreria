/**
 * Servicio para gestión de aulas
 */

import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebaseClient';
import type { Classroom, CreateClassroomData, UpdateClassroomData } from '../types/classroom';

const COLLECTION = 'classrooms';

/**
 * Convertir documento de Firestore a Classroom
 */
const docToClassroom = (doc: any): Classroom => {
  const data = doc.data();
  return {
    id: doc.id,
    name: data.name,
    building: data.building,
    floor: data.floor,
    capacity: data.capacity,
    type: data.type,
    hasProjector: data.hasProjector || false,
    hasSmartBoard: data.hasSmartBoard || false,
    description: data.description,
    assignedPCs: data.assignedPCs || [],
    assignedAssets: data.assignedAssets || [],
    createdAt: data.createdAt?.toDate() || new Date(),
    updatedAt: data.updatedAt?.toDate() || new Date(),
    createdBy: data.createdBy,
    updatedBy: data.updatedBy,
  };
};

/**
 * Listar todas las aulas
 */
export const listClassrooms = async (): Promise<Classroom[]> => {
  try {
    const q = query(collection(db, COLLECTION), orderBy('name'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(docToClassroom);
  } catch (error) {
    console.error('Error listing classrooms:', error);
    throw error;
  }
};

/**
 * Obtener aula por ID
 */
export const getClassroomById = async (id: string): Promise<Classroom | null> => {
  try {
    const docRef = doc(db, COLLECTION, id);
    const docSnap = await getDoc(docRef);
    
    if (!docSnap.exists()) {
      return null;
    }
    
    return docToClassroom(docSnap);
  } catch (error) {
    console.error('Error getting classroom:', error);
    throw error;
  }
};

/**
 * Buscar aulas por edificio
 */
export const getClassroomsByBuilding = async (building: string): Promise<Classroom[]> => {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('building', '==', building),
      orderBy('floor'),
      orderBy('name')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(docToClassroom);
  } catch (error) {
    console.error('Error getting classrooms by building:', error);
    throw error;
  }
};

/**
 * Crear nueva aula
 */
export const createClassroom = async (
  data: CreateClassroomData,
  userId: string
): Promise<string> => {
  try {
    const now = Timestamp.now();
    const docRef = await addDoc(collection(db, COLLECTION), {
      ...data,
      assignedPCs: [],
      assignedAssets: [],
      createdAt: now,
      updatedAt: now,
      createdBy: userId,
      updatedBy: userId,
    });
    
    return docRef.id;
  } catch (error) {
    console.error('Error creating classroom:', error);
    throw error;
  }
};

/**
 * Actualizar aula
 */
export const updateClassroom = async (
  id: string,
  data: UpdateClassroomData,
  userId: string
): Promise<void> => {
  try {
    const docRef = doc(db, COLLECTION, id);
    await updateDoc(docRef, {
      ...data,
      updatedAt: Timestamp.now(),
      updatedBy: userId,
    });
  } catch (error) {
    console.error('Error updating classroom:', error);
    throw error;
  }
};

/**
 * Eliminar aula
 */
export const deleteClassroom = async (id: string): Promise<void> => {
  try {
    const docRef = doc(db, COLLECTION, id);
    await deleteDoc(docRef);
  } catch (error) {
    console.error('Error deleting classroom:', error);
    throw error;
  }
};

/**
 * Asignar PC a un aula
 */
export const assignPCToClassroom = async (
  classroomId: string,
  pcId: string,
  userId: string
): Promise<void> => {
  try {
    const classroomRef = doc(db, COLLECTION, classroomId);
    const classroom = await getDoc(classroomRef);
    
    if (!classroom.exists()) {
      throw new Error('Aula no encontrada');
    }
    
    const currentPCs = classroom.data().assignedPCs || [];
    if (currentPCs.includes(pcId)) {
      return; // Ya está asignado
    }
    
    const batch = writeBatch(db);
    
    // Actualizar aula
    batch.update(classroomRef, {
      assignedPCs: [...currentPCs, pcId],
      updatedAt: Timestamp.now(),
      updatedBy: userId,
    });
    
    // Actualizar PC con la ubicación
    const pcRef = doc(db, 'pcs', pcId);
    batch.update(pcRef, {
      location: classroom.data().name,
      updatedAt: Timestamp.now(),
    });
    
    await batch.commit();
  } catch (error) {
    console.error('Error assigning PC to classroom:', error);
    throw error;
  }
};

/**
 * Asignar Asset a un aula
 */
export const assignAssetToClassroom = async (
  classroomId: string,
  assetId: string,
  userId: string
): Promise<void> => {
  try {
    const classroomRef = doc(db, COLLECTION, classroomId);
    const classroom = await getDoc(classroomRef);
    
    if (!classroom.exists()) {
      throw new Error('Aula no encontrada');
    }
    
    const currentAssets = classroom.data().assignedAssets || [];
    if (currentAssets.includes(assetId)) {
      return; // Ya está asignado
    }
    
    const batch = writeBatch(db);
    
    // Actualizar aula
    batch.update(classroomRef, {
      assignedAssets: [...currentAssets, assetId],
      updatedAt: Timestamp.now(),
      updatedBy: userId,
    });
    
    // Actualizar Asset con la ubicación
    const assetRef = doc(db, 'assets', assetId);
    batch.update(assetRef, {
      location: classroom.data().name,
      updatedAt: Timestamp.now(),
    });
    
    await batch.commit();
  } catch (error) {
    console.error('Error assigning asset to classroom:', error);
    throw error;
  }
};

/**
 * Remover PC de un aula
 */
export const removePCFromClassroom = async (
  classroomId: string,
  pcId: string,
  userId: string
): Promise<void> => {
  try {
    const classroomRef = doc(db, COLLECTION, classroomId);
    const classroom = await getDoc(classroomRef);
    
    if (!classroom.exists()) {
      throw new Error('Aula no encontrada');
    }
    
    const currentPCs = classroom.data().assignedPCs || [];
    
    await updateDoc(classroomRef, {
      assignedPCs: currentPCs.filter((id: string) => id !== pcId),
      updatedAt: Timestamp.now(),
      updatedBy: userId,
    });
  } catch (error) {
    console.error('Error removing PC from classroom:', error);
    throw error;
  }
};

/**
 * Remover Asset de un aula
 */
export const removeAssetFromClassroom = async (
  classroomId: string,
  assetId: string,
  userId: string
): Promise<void> => {
  try {
    const classroomRef = doc(db, COLLECTION, classroomId);
    const classroom = await getDoc(classroomRef);
    
    if (!classroom.exists()) {
      throw new Error('Aula no encontrada');
    }
    
    const currentAssets = classroom.data().assignedAssets || [];
    
    await updateDoc(classroomRef, {
      assignedAssets: currentAssets.filter((id: string) => id !== assetId),
      updatedAt: Timestamp.now(),
      updatedBy: userId,
    });
  } catch (error) {
    console.error('Error removing asset from classroom:', error);
    throw error;
  }
};

/**
 * Obtener estadísticas de aulas (verifica que los dispositivos existan)
 */
export const getClassroomStats = async () => {
  try {
    const classrooms = await listClassrooms();
    
    // Verificar que los PCs y Assets asignados realmente existan
    const pcsSnapshot = await getDocs(collection(db, 'pcs'));
    const assetsSnapshot = await getDocs(collection(db, 'assets'));
    
    const existingPCIds = new Set(pcsSnapshot.docs.map(doc => doc.id));
    const existingAssetIds = new Set(assetsSnapshot.docs.map(doc => doc.id));
    
    // Contar solo dispositivos que realmente existen
    const totalPCs = classrooms.reduce((sum, c) => {
      const validPCs = c.assignedPCs.filter(id => existingPCIds.has(id));
      return sum + validPCs.length;
    }, 0);
    
    const totalAssets = classrooms.reduce((sum, c) => {
      const validAssets = c.assignedAssets.filter(id => existingAssetIds.has(id));
      return sum + validAssets.length;
    }, 0);
    
    const totalCapacity = classrooms.reduce((sum, c) => sum + c.capacity, 0);
    const withProjector = classrooms.filter(c => c.hasProjector).length;
    const withSmartBoard = classrooms.filter(c => c.hasSmartBoard).length;
    
    return {
      total: classrooms.length,
      totalPCs,
      totalAssets,
      totalCapacity,
      averageCapacity: classrooms.length > 0 ? totalCapacity / classrooms.length : 0,
      withProjector,
      withSmartBoard,
      byType: classrooms.reduce((acc, c) => {
        acc[c.type] = (acc[c.type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      byBuilding: classrooms.reduce((acc, c) => {
        acc[c.building] = (acc[c.building] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
    };
  } catch (error) {
    console.error('Error getting classroom stats:', error);
    throw error;
  }
};
