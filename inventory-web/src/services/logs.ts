import { addDoc, collection } from 'firebase/firestore';
import { db } from '../app/firebase';
import type { ActionType } from '../shared/types';

interface LogUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  role?: string;
}

export const logAction = async (
  user: LogUser,
  action: ActionType,
  details: string,
  pcId?: string,
  pcTag?: string
) => {
  try {
    const actionData: Record<string, any> = {
      userId: user.uid,
      userEmail: user.email,
      userName: user.displayName || user.email || 'Usuario desconocido',
      action,
      details,
      timestamp: new Date(),
    };

    // Solo añadir pcId y pcTag si tienen valor
    if (pcId) actionData.pcId = pcId;
    if (pcTag) actionData.pcTag = pcTag;

    await addDoc(collection(db, 'actions_log'), actionData);
  } catch (error) {
    console.error('Error en registrar acción:', error);
  }
};