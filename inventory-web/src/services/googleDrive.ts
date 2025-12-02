import { collection, addDoc, query, where, getDocs } from 'firebase/firestore';
import { db } from '../app/firebase';
import { API_URL } from '../config/api';

// Interfaz para el tipo de incidencia
export interface Incident {
  pcId: string;
  description: string;
  date: Date;
  reportedBy: string;
  images?: string[];
  driveFolder?: string;
  status: 'pending' | 'in-progress' | 'resolved';
}

// Función para crear una Nova incidÃ¨ncia
export const createIncident = async (incident: Omit<Incident, 'date'>) => {
  try {
    const incidentData = {
      ...incident,
      date: new Date(),
      status: 'pending',
    };

    const docRef = await addDoc(collection(db, 'incidents'), incidentData);
    return { id: docRef.id, ...incidentData };
  } catch (error) {
    console.error('Error creating incident:', error);
    throw error;
  }
};

// Función para obtener todas las incidencias de un PC
export const getPcIncidents = async (pcId: string) => {
  try {
    const q = query(collection(db, 'incidents'), where('pcId', '==', pcId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as (Incident & { id: string })[];
  } catch (error) {
    console.error('Error getting PC incidents:', error);
    throw error;
  }
};

// Función para Pujar imágenes a Google Drive
export const uploadToDrive = async (file: File, folderId: string) => {
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folderId', folderId);

    // Esta URL deberá ser reemplazada por tu endpoint real
    const response = await fetch(`${API_URL}/upload-to-drive`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error('Error uploading file to Drive');
    }

    const data = await response.json();
    return data.fileUrl;
  } catch (error) {
    console.error('Error uploading to Drive:', error);
    throw error;
  }
};

// Función para crear una carpeta en Google Drive
export const createDriveFolder = async (pcId: string) => {
  try {
    // Esta URL deberá ser reemplazada por tu endpoint real
    const response = await fetch(`${API_URL}/create-drive-folder`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ pcId }),
    });

    if (!response.ok) {
      throw new Error('Error creating Drive folder');
    }

    const data = await response.json();
    return data.folderId;
  } catch (error) {
    console.error('Error creating Drive folder:', error);
    throw error;
  }
};