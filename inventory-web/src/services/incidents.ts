import { 
  collection, 
  query, 
  getDocs, 
  addDoc, 
  updateDoc, 
  doc, 
  orderBy, 
  getDoc,
  arrayUnion,
  arrayRemove
} from 'firebase/firestore';
import { db } from '../app/firebase';
import type { 
  Incident, 
  IncidentAttachment,
  IncidentComment,
  IncidentChange
} from '../shared/types';
import { uploadToDrive } from './driveService';

// Colección de incidencias en Firestore
// Nota: las incidencias se almacenan como subcolecciones en `pcs/{pcId}/incidents`

// Crear una Nova incidÃ¨ncia en la subcolección del PC
export const createIncident = async (incident: Omit<Incident, 'id' | 'createdAt' | 'updatedAt'>) => {
  try {
    if (!incident.pcId) throw new Error('pcId is required to create incident in PC subcollection');
    const incidentsRef = collection(db, `pcs/${incident.pcId}/incidents`);
    
    // Valores por defecto para nuevos campos
    const incidentWithDefaults = {
      ...incident,
      category: incident.category || 'other',
      type: incident.type || 'error',
      tags: incident.tags || [],
      meToo: incident.meToo || [],
      comments: [],
      changes: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    const docRef = await addDoc(incidentsRef, incidentWithDefaults);

    return {
      id: docRef.id,
      ...incident,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  } catch (error) {
    console.error('Error en crear la incidència:', error);
    throw new Error('Error en crear la incidència');
  }
};

// Obtenir incidències d'un PC específic
export const getIncidents = async (pcId: string): Promise<Incident[]> => {
  try {
    // Usar la subcolección de incidencias dentro del PC
    const incidentsRef = collection(db, `pcs/${pcId}/incidents`);
    const q = query(incidentsRef, orderBy('createdAt', 'desc'));

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      pcId // añadir el pcId ya que no está en el documento
    } as Incident));
  } catch (error) {
    console.error('Error en obtenir les incidències:', error);
    throw new Error('Error en obtenir les incidències');
  }
};

// Actualitzar una incidencia
export const updateIncident = async (
  pcId: string,
  incidentId: string,
  updates: Partial<Incident>
): Promise<void> => {
  try {
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    await updateDoc(incidentRef, {
      ...updates,
      updatedAt: new Date()
    });
  } catch (error) {
    console.error('Error en actualitzar la incidència:', error);
    throw new Error('Error en actualitzar la incidència');
  }
};

// Marcar una incidencia como resuelta
export const resolveIncident = async (
  pcId: string,
  incidentId: string,
  resolutionNotes: string,
  resolvedBy: string
): Promise<void> => {
  try {
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    await updateDoc(incidentRef, {
      status: 'resolved',
      resolutionNotes,
      resolvedBy,
      resolvedAt: new Date(),
      updatedAt: new Date()
    });
  } catch (error) {
    console.error('Error en resoldre la incidència:', error);
    throw new Error('Error en resoldre la incidència');
  }
};

// Añadir un adjunto a una incidencia
export const addIncidentAttachment = async (
  incidentId: string,
  file: File,
  pcId: string
): Promise<{ fileId: string; fileUrl: string }> => {
  try {
    console.log('📤 addIncidentAttachment - Iniciant pujada:', { incidentId, pcId, fileName: file.name });
    
    // 1. Pujar archivo a Google Drive usando como nombre el ID de la incidencia
    const { fileId, fileUrl, webViewLink } = await uploadToDrive(file, pcId, incidentId);
    console.log('✅ Fitxer pujat a Drive:', { fileId, fileUrl, webViewLink });

    // 2. Crear objeto de attachment
    const attachment: IncidentAttachment = {
      id: crypto.randomUUID(),
      incidentId,
      fileId,
      fileUrl, // URL directa de la imagen (thumbnail)
      webViewLink, // URL para abrir en Google Drive
      fileName: file.name,
      fileType: file.type,
      uploadedBy: 'current-user', // TODO: obtener del auth context
      uploadedAt: new Date()
    };

    // 3. Actualitzar el documento de la incidencia para añadir imageUrl, driveFileId y el attachment al array
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    await updateDoc(incidentRef, {
      imageUrl: fileUrl,
      driveFileId: fileId,
      attachments: arrayUnion(attachment),
      updatedAt: new Date()
    });
    console.log('✅ Incident actualitzat amb attachment');

    // 4. Devolver info básica
    return { fileId, fileUrl };
  } catch (error) {
    console.error('❌ Error en afegir l\'adjunt:', error);
    throw error;
  }
};

// Añadir un comentario a una incidencia
export const addIncidentComment = async (
  pcId: string,
  incidentId: string,
  content: string,
  user: { uid: string; displayName?: string }
): Promise<void> => {
  try {
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    const comment: IncidentComment = {
      id: crypto.randomUUID(),
      incidentId,
      content,
      createdBy: user.uid,
      createdByName: user.displayName,
      createdAt: new Date()
    };

    await updateDoc(incidentRef, {
      comments: arrayUnion(comment),
      updatedAt: new Date()
    });
  } catch (error) {
    console.error('Error en afegir comentari:', error);
    throw new Error('Error en afegir comentari');
  }
};

// Registrar un cambio en la incidencia
export const logIncidentChange = async (
  pcId: string,
  incidentId: string,
  field: IncidentChange['field'],
  oldValue: string,
  newValue: string,
  user: { uid: string; displayName?: string }
): Promise<void> => {
  try {
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    const change: IncidentChange = {
      id: crypto.randomUUID(),
      incidentId,
      field,
      oldValue,
      newValue,
      changedBy: user.uid,
      changedByName: user.displayName,
      changedAt: new Date()
    };

    await updateDoc(incidentRef, {
      changes: arrayUnion(change),
      updatedAt: new Date()
    });
  } catch (error) {
    console.error('Error en registrar canvi:', error);
    throw new Error('Error en registrar canvi');
  }
};

// Marcar "me too" en una incidencia
export const toggleMeToo = async (
  pcId: string,
  incidentId: string,
  userId: string
): Promise<void> => {
  try {
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    const incidentDoc = await getDoc(incidentRef);
    const incident = incidentDoc.data() as Incident;
    
    const meToo = incident.meToo || [];
    const hasMarked = meToo.includes(userId);
    
    await updateDoc(incidentRef, {
      meToo: hasMarked ? arrayRemove(userId) : arrayUnion(userId),
      updatedAt: new Date()
    });
  } catch (error) {
    console.error('Error en actualitzar me too:', error);
    throw new Error('Error en actualitzar me too');
  }
};

// Relacionar incidencias
export const linkIncidents = async (
  pcId: string,
  incidentId: string,
  relatedId: string
): Promise<void> => {
  try {
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    await updateDoc(incidentRef, {
      relatedIncidents: arrayUnion(relatedId),
      updatedAt: new Date()
    });
  } catch (error) {
    console.error('Error en relacionar incidències:', error);
    throw new Error('Error en relacionar incidències');
  }
};

// Obtener adjuntos de una incidencia (si existen en el propio documento)
export const getIncidentAttachments = async (pcId: string, incidentId: string): Promise<IncidentAttachment[]> => {
  try {
    const incidentRef = doc(db, `pcs/${pcId}/incidents`, incidentId);
    const snap = await getDoc(incidentRef);
    const data = snap.data();
    if (!data) return [];
    return (data.attachments || []) as IncidentAttachment[];
  } catch (error) {
    console.error('Error en obtenir els adjunts:', error);
    throw new Error('Error en obtenir els adjunts');
  }
};