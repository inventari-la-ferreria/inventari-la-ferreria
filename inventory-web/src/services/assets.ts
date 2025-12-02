import {
  collection,
  doc,
  getDoc,
  getDocs,

  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  Timestamp,
  addDoc,
  type QueryConstraint,
  type DocumentSnapshot
} from 'firebase/firestore';
import { db } from '../app/firebase';
import type { Asset, AssetStatus, DeviceType } from '../shared/types';
import { AssetSchema, validateAssetSpecs } from '../schemas/assetSchemas';
import { logAssetAction } from './assetActionsLog';

const ASSETS_COLLECTION = 'assets';

// ============================================================================
// HELPERS DE CONVERSIÓN
// ============================================================================

/**
 * Converteix un document de Firestore a Asset
 */
export function docToAsset(docSnap: DocumentSnapshot): Asset | null {
  if (!docSnap.exists()) return null;

  const data = docSnap.data();
  return {
    id: docSnap.id,
    ...data,
    createdAt: data.createdAt?.toDate() || new Date(),
    updatedAt: data.updatedAt?.toDate() || new Date(),
  } as Asset;
}

/**
 * Converteix Asset a dades de Firestore (converteix Date a Timestamp)
 * i elimina camps undefined
 */
function assetToFirestore(asset: Partial<Asset>) {
  const { id, createdAt, updatedAt, ...rest } = asset;

  // Eliminar camps undefined recursivament
  const cleanObject = (obj: any): any => {
    if (obj === null || obj === undefined) return undefined;
    if (typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) return obj.map(cleanObject).filter(v => v !== undefined);

    return Object.entries(obj).reduce((acc, [key, value]) => {
      if (value === undefined) return acc;

      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        const cleaned = cleanObject(value);
        if (Object.keys(cleaned).length > 0) {
          acc[key] = cleaned;
        }
      } else if (value !== undefined) {
        acc[key] = value;
      }

      return acc;
    }, {} as any);
  };

  const cleaned = cleanObject(rest);

  return {
    ...cleaned,
    ...(createdAt && { createdAt: Timestamp.fromDate(createdAt) }),
    ...(updatedAt && { updatedAt: Timestamp.fromDate(updatedAt) }),
  };
}

// ============================================================================
// FUNCIONS CRUD
// ============================================================================

/**
 * Obté un actiu per ID
 */
export async function getAsset(assetId: string): Promise<Asset | null> {
  try {
    const docRef = doc(db, ASSETS_COLLECTION, assetId);
    const docSnap = await getDoc(docRef);
    return docToAsset(docSnap);
  } catch (error) {
    console.error('Error obtenint actiu:', error);
    throw error;
  }
}

/**
 * Crea un nou actiu
 */
export async function createAsset(
  asset: Omit<Asset, 'id' | 'createdAt' | 'updatedAt' | 'openIncidentsCount'>,
  currentUserId: string
): Promise<string> {
  try {
    // Validació amb Zod
    const validation = AssetSchema.safeParse({
      ...asset,
      openIncidentsCount: 0,
    });

    if (!validation.success) {
      throw new Error(`Validació fallida: ${validation.error.message}`);
    }

    // Verificar si ja existeix un actiu amb aquest ID SACE (si s'ha proporcionat)
    if (asset.saceId) {
      const q = query(collection(db, ASSETS_COLLECTION), where('saceId', '==', asset.saceId));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        throw new Error(`Ja existeix un actiu amb l'ID SACE ${asset.saceId}`);
      }
    }

    const now = new Date();
    const assetData = {
      ...asset,
      openIncidentsCount: 0,
      createdAt: now,
      updatedAt: now,
      createdBy: currentUserId,
      updatedBy: currentUserId,
    };

    // Usar addDoc para generar ID automático de Firestore
    const docRef = await addDoc(collection(db, ASSETS_COLLECTION), assetToFirestore(assetData));

    // Registrar acció
    await logAssetAction({
      actorUid: currentUserId,
      action: 'ASSET_CREATE',
      targetType: 'ASSET',
      targetId: docRef.id, // Usar el ID generado
      message: `Asset creat: ${asset.saceId || 'Sense SACE'} (${asset.deviceType})`,
      payload: { assetData: { ...assetData, id: docRef.id } },
    });

    return docRef.id;
  } catch (error) {
    console.error('Error creant actiu:', error);
    throw error;
  }
}

/**
 * Actualitza un actiu existent
 */
export async function updateAsset(
  assetId: string,
  updates: Partial<Omit<Asset, 'id' | 'createdAt' | 'createdBy' | 'deviceType'>>,
  currentUserId: string
): Promise<void> {
  try {
    // Obtenir actiu actual per validar deviceType
    const currentAsset = await getAsset(assetId);
    if (!currentAsset) {
      throw new Error('Actiu no trobat');
    }

    // Validar specs si es proporcionen
    if (updates.specs) {
      const specsValidation = validateAssetSpecs(currentAsset.deviceType, updates.specs);
      if (!specsValidation.success) {
        throw new Error(`Especificacions invàlides: ${specsValidation.error.message}`);
      }
    }

    const updateData = {
      ...updates,
      updatedAt: new Date(),
      updatedBy: currentUserId,
    };

    const docRef = doc(db, ASSETS_COLLECTION, assetId);
    await updateDoc(docRef, assetToFirestore(updateData));

    // Registrar acció
    const changedFields = Object.keys(updates).join(', ');
    await logAssetAction({
      actorUid: currentUserId,
      action: updates.status ? 'ASSET_STATUS_CHANGE' : 'ASSET_UPDATE',
      targetType: 'ASSET',
      targetId: assetId,
      message: `Asset actualitzat: ${currentAsset.saceId} - camps: ${changedFields}`,
      payload: {
        before: currentAsset,
        after: updates
      },
    });
  } catch (error) {
    console.error('Error actualitzant actiu:', error);
    throw error;
  }
}

/**
 * Elimina un actiu
 */
export async function deleteAsset(assetId: string, currentUserId: string): Promise<void> {
  try {
    const asset = await getAsset(assetId);
    if (!asset) {
      throw new Error('Actiu no trobat');
    }

    if (asset.openIncidentsCount > 0) {
      throw new Error('No es pot eliminar un actiu amb incidències obertes');
    }

    const docRef = doc(db, ASSETS_COLLECTION, assetId);
    await deleteDoc(docRef);

    // Registrar acció
    await logAssetAction({
      actorUid: currentUserId,
      action: 'ASSET_DELETE',
      targetType: 'ASSET',
      targetId: assetId,
      message: `Asset eliminat: ${asset.saceId} (${asset.deviceType})`,
      payload: { deletedAsset: asset },
    });
  } catch (error) {
    console.error('Error eliminant actiu:', error);
    throw error;
  }
}

// ============================================================================
// FUNCIONS DE CERCA I FILTRAT
// ============================================================================

/**
 * Genera el següent ID automàtic per a un tipus de dispositiu
 * Format: PREFIX-XXXXX (ex: MO-00001)
 */
export async function getNextAssetTag(deviceType: DeviceType): Promise<string> {
  try {
    // Definir prefixos per tipus
    const prefixes: Record<DeviceType, string> = {
      'MONITOR': 'MO',
      'ROUTER': 'RT',
      'SWITCH': 'SW',
      'PRINTER': 'PR',
      'PROJECTOR': 'PJ',
      'AP': 'AP',
      'NAS': 'NA',
      'PC': 'PC', // Encara que els PCs tenen el seu propi sistema, ho incloem per consistència
      'OTHER': 'OT'
    };

    const prefix = prefixes[deviceType] || 'OT';

    // Obtenir tots els actius d'aquest tipus per trobar el màxim
    // Logic: Query `assets` collection for `inventoryId` starting with prefix, find max number, increment.
    const q = query(
      collection(db, ASSETS_COLLECTION),
      where('deviceType', '==', deviceType)
    );

    const snapshot = await getDocs(q);
    let maxNumber = 0;

    snapshot.docs.forEach(doc => {
      const data = doc.data();
      const inventoryId = data.inventoryId || '';

      // Verificar si segueix el format PREFIX-XXXXX
      if (inventoryId.startsWith(`${prefix}-`)) {
        const numberPart = inventoryId.split('-')[1];
        const number = parseInt(numberPart, 10);
        if (!isNaN(number) && number > maxNumber) {
          maxNumber = number;
        }
      }
    });

    const nextNumber = maxNumber + 1;
    return `${prefix}-${String(nextNumber).padStart(5, '0')}`;
  } catch (error) {
    console.error('Error generant següent ID:', error);
    // Fallback amb timestamp si falla
    return `${deviceType.substring(0, 2)}-${Date.now().toString().slice(-5)}`;
  }
}

export interface AssetFilters {
  deviceType?: DeviceType | DeviceType[];
  status?: AssetStatus | AssetStatus[];
  room?: string;
  building?: string;
  owner?: string;
  tags?: string[];
  searchTerm?: string;
}

export interface AssetListOptions {
  filters?: AssetFilters;
  orderByField?: keyof Asset;
  orderDirection?: 'asc' | 'desc';
  limitCount?: number;
  lastDoc?: DocumentSnapshot;
}

/**
 * Llista actius amb filtres i paginació
 */
export async function listAssets(options: AssetListOptions = {}): Promise<{
  assets: Asset[];
  lastDoc: DocumentSnapshot | null;
  hasMore: boolean;
}> {
  try {
    const {
      filters = {},
      orderByField = 'updatedAt',
      orderDirection = 'desc',
      limitCount = 50,
      lastDoc = null,
    } = options;

    const constraints: QueryConstraint[] = [];

    // Filtres per deviceType
    if (filters.deviceType) {
      const types = Array.isArray(filters.deviceType) ? filters.deviceType : [filters.deviceType];
      if (types.length === 1) {
        constraints.push(where('deviceType', '==', types[0]));
      } else {
        constraints.push(where('deviceType', 'in', types));
      }
    }

    // Filtres per status
    if (filters.status) {
      const statuses = Array.isArray(filters.status) ? filters.status : [filters.status];
      if (statuses.length === 1) {
        constraints.push(where('status', '==', statuses[0]));
      } else {
        constraints.push(where('status', 'in', statuses));
      }
    }

    // Filtres per ubicació
    if (filters.room) {
      constraints.push(where('room', '==', filters.room));
    }
    if (filters.building) {
      constraints.push(where('building', '==', filters.building));
    }
    if (filters.owner) {
      constraints.push(where('owner', '==', filters.owner));
    }

    // Filtres per tags (Firestore array-contains solo soporta 1 valor)
    if (filters.tags && filters.tags.length > 0) {
      constraints.push(where('tags', 'array-contains', filters.tags[0]));
    }

    // Ordenació
    constraints.push(orderBy(orderByField, orderDirection));

    // Paginació
    if (lastDoc) {
      constraints.push(startAfter(lastDoc));
    }
    constraints.push(limit(limitCount + 1)); // +1 per saber si hi ha més

    const q = query(collection(db, ASSETS_COLLECTION), ...constraints);
    const querySnapshot = await getDocs(q);

    const assets: Asset[] = [];
    let newLastDoc: DocumentSnapshot | null = null;
    let hasMore = false;

    const docs = querySnapshot.docs;
    docs.forEach((docSnap, index) => {
      if (index < limitCount) {
        const asset = docToAsset(docSnap);
        if (asset) {
          assets.push(asset);
        }
        newLastDoc = docSnap;
      } else {
        hasMore = true;
      }
    });

    // Filtre local per searchTerm (Firestore no suporta LIKE)
    let filteredAssets = assets;
    if (filters.searchTerm) {
      const term = filters.searchTerm.toLowerCase();
      filteredAssets = assets.filter(asset =>
        asset.saceId.toLowerCase().includes(term) ||
        asset.inventoryId?.toLowerCase().includes(term) ||
        asset.brand?.toLowerCase().includes(term) ||
        asset.model?.toLowerCase().includes(term) ||
        asset.serialNumber?.toLowerCase().includes(term) ||
        asset.room?.toLowerCase().includes(term)
      );
    }

    return {
      assets: filteredAssets,
      lastDoc: newLastDoc,
      hasMore,
    };
  } catch (error) {
    console.error('Error llistant actius:', error);
    throw error;
  }
}

/**
 * Cerca actius per SACE ID (exacte)
 */
export async function getAssetBySaceId(saceId: string): Promise<Asset | null> {
  try {
    const q = query(
      collection(db, ASSETS_COLLECTION),
      where('saceId', '==', saceId),
      limit(1)
    );
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return null;
    }

    return docToAsset(querySnapshot.docs[0]);
  } catch (error) {
    console.error('Error buscant actiu per SACE ID:', error);
    throw error;
  }
}

/**
 * Obté estadístiques dels actius
 */
export async function getAssetsStats(): Promise<{
  total: number;
  byDeviceType: Record<DeviceType, number>;
  byStatus: Record<AssetStatus, number>;
  byRoom: Record<string, number>;
}> {
  try {
    const querySnapshot = await getDocs(collection(db, ASSETS_COLLECTION));

    const stats = {
      total: querySnapshot.size,
      byDeviceType: {} as Record<DeviceType, number>,
      byStatus: {} as Record<AssetStatus, number>,
      byRoom: {} as Record<string, number>,
    };

    querySnapshot.forEach((docSnap) => {
      const asset = docToAsset(docSnap);
      if (!asset) return;

      // Per tipus de dispositiu
      stats.byDeviceType[asset.deviceType] = (stats.byDeviceType[asset.deviceType] || 0) + 1;

      // Per estat
      stats.byStatus[asset.status] = (stats.byStatus[asset.status] || 0) + 1;

      // Per aula
      if (asset.room) {
        stats.byRoom[asset.room] = (stats.byRoom[asset.room] || 0) + 1;
      }
    });

    return stats;
  } catch (error) {
    console.error('Error obtenint estadístiques:', error);
    throw error;
  }
}

/**
 * Incrementa el comptador d'incidències obertes d'un actiu
 */
export async function incrementOpenIncidents(assetId: string): Promise<void> {
  try {
    const asset = await getAsset(assetId);
    if (!asset) {
      throw new Error('Actiu no trobat');
    }

    const docRef = doc(db, ASSETS_COLLECTION, assetId);
    await updateDoc(docRef, {
      openIncidentsCount: (asset.openIncidentsCount || 0) + 1,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error('Error incrementant incidències obertes:', error);
    throw error;
  }
}

/**
 * Decrementa el comptador d'incidències obertes d'un actiu
 */
export async function decrementOpenIncidents(assetId: string): Promise<void> {
  try {
    const asset = await getAsset(assetId);
    if (!asset) {
      throw new Error('Actiu no trobat');
    }

    const newCount = Math.max(0, (asset.openIncidentsCount || 0) - 1);
    const docRef = doc(db, ASSETS_COLLECTION, assetId);
    await updateDoc(docRef, {
      openIncidentsCount: newCount,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error('Error decrementant incidències obertes:', error);
    throw error;
  }
}
