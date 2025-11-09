import { 
  collection, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  limit,
  getDocs,
  Timestamp
} from 'firebase/firestore';
import { db } from '../app/firebase';
import type { AssetActionLog, AssetActionType, AssetTargetType } from '../shared/types';

const ACTIONS_LOG_ASSETS_COLLECTION = 'actions_log_assets';

// ============================================================================
// REGISTRE D'ACCIONS
// ============================================================================

export interface LogAssetActionParams {
  actorUid: string;
  action: AssetActionType;
  targetType: AssetTargetType;
  targetId: string;
  message?: string;
  payload?: Record<string, any>;
  ip?: string;
  userAgent?: string;
}

/**
 * Registra una acció d'actiu al log d'auditoria
 */
export async function logAssetAction(params: LogAssetActionParams): Promise<string> {
  try {
    const {
      actorUid,
      action,
      targetType,
      targetId,
      message,
      payload,
      ip,
      userAgent,
    } = params;

    const logEntry: Omit<AssetActionLog, 'id'> = {
      actorUid,
      action,
      targetType,
      targetId,
      timestamp: new Date(),
      ...(message && { message }),
      ...(payload && { payload }),
      ...(ip && { ip }),
      ...(userAgent && { userAgent }),
    };

    const docRef = await addDoc(
      collection(db, ACTIONS_LOG_ASSETS_COLLECTION),
      {
        ...logEntry,
        timestamp: Timestamp.fromDate(logEntry.timestamp),
      }
    );

    return docRef.id;
  } catch (error) {
    console.error('Error registrant acció d\'actiu:', error);
    // No llençar error per evitar bloquejar operacions principals
    return '';
  }
}

/**
 * Obté el log d'accions per a un actiu específic
 */
export async function getAssetActionLogs(
  targetId: string,
  targetType: AssetTargetType = 'ASSET',
  limitCount: number = 50
): Promise<AssetActionLog[]> {
  try {
    const q = query(
      collection(db, ACTIONS_LOG_ASSETS_COLLECTION),
      where('targetType', '==', targetType),
      where('targetId', '==', targetId),
      orderBy('timestamp', 'desc'),
      limit(limitCount)
    );

    const querySnapshot = await getDocs(q);
    const logs: AssetActionLog[] = [];

    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      logs.push({
        id: docSnap.id,
        ...data,
        timestamp: data.timestamp?.toDate() || new Date(),
      } as AssetActionLog);
    });

    return logs;
  } catch (error) {
    console.error('Error obtenint logs d\'accions:', error);
    throw error;
  }
}

/**
 * Obté el log d'accions per a un usuari específic
 */
export async function getUserActionLogs(
  actorUid: string,
  limitCount: number = 100
): Promise<AssetActionLog[]> {
  try {
    const q = query(
      collection(db, ACTIONS_LOG_ASSETS_COLLECTION),
      where('actorUid', '==', actorUid),
      orderBy('timestamp', 'desc'),
      limit(limitCount)
    );

    const querySnapshot = await getDocs(q);
    const logs: AssetActionLog[] = [];

    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      logs.push({
        id: docSnap.id,
        ...data,
        timestamp: data.timestamp?.toDate() || new Date(),
      } as AssetActionLog);
    });

    return logs;
  } catch (error) {
    console.error('Error obtenint logs d\'usuari:', error);
    throw error;
  }
}

/**
 * Obté totes les accions recents (últimes N)
 */
export async function getRecentAssetActions(limitCount: number = 100): Promise<AssetActionLog[]> {
  try {
    const q = query(
      collection(db, ACTIONS_LOG_ASSETS_COLLECTION),
      orderBy('timestamp', 'desc'),
      limit(limitCount)
    );

    const querySnapshot = await getDocs(q);
    const logs: AssetActionLog[] = [];

    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      logs.push({
        id: docSnap.id,
        ...data,
        timestamp: data.timestamp?.toDate() || new Date(),
      } as AssetActionLog);
    });

    return logs;
  } catch (error) {
    console.error('Error obtenint accions recents:', error);
    throw error;
  }
}
