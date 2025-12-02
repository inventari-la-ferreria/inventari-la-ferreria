import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit,
  Timestamp,
  type QueryConstraint
} from 'firebase/firestore';
import { db } from '../app/firebase';
import type { 
  AssetIncident, 
  AssetIncidentState, 
  AssetIncidentPriority,
  AssetIncidentComment 
} from '../shared/types';
import { 
  CreateAssetIncidentSchema,
  AssetIncidentCommentSchema 
} from '../schemas/assetSchemas';
import { logAssetAction } from './assetActionsLog';
import { incrementOpenIncidents, decrementOpenIncidents } from './assets';

const INCIDENTS_COLLECTION = 'asset_incidents';
const COMMENTS_SUBCOLLECTION = 'comments';

// ============================================================================
// HELPERS DE CONVERSIÓ
// ============================================================================

/**
 * Converteix un document de Firestore a AssetIncident
 */
function docToIncident(docSnap: any): AssetIncident | null {
  if (!docSnap.exists()) return null;
  
  const data = docSnap.data();
  return {
    id: docSnap.id,
    ...data,
    createdAt: data.createdAt?.toDate() || new Date(),
    updatedAt: data.updatedAt?.toDate() || new Date(),
    resolvedAt: data.resolvedAt?.toDate() || null,
  } as AssetIncident;
}

/**
 * Converteix AssetIncident a dades de Firestore
 */
function incidentToFirestore(incident: Partial<AssetIncident>) {
  const { id, createdAt, updatedAt, resolvedAt, ...rest } = incident;
  return {
    ...rest,
    ...(createdAt && { createdAt: Timestamp.fromDate(createdAt) }),
    ...(updatedAt && { updatedAt: Timestamp.fromDate(updatedAt) }),
    ...(resolvedAt && { resolvedAt: Timestamp.fromDate(resolvedAt) }),
  };
}

// ============================================================================
// FUNCIONS CRUD D'INCIDÈNCIES
// ============================================================================

/**
 * Obté una incidència per ID
 */
export async function getAssetIncident(incidentId: string): Promise<AssetIncident | null> {
  try {
    const docRef = doc(db, INCIDENTS_COLLECTION, incidentId);
    const docSnap = await getDoc(docRef);
    return docToIncident(docSnap);
  } catch (error) {
    console.error('Error obtenint incidència:', error);
    throw error;
  }
}

/**
 * Crea una nova incidència
 */
export async function createAssetIncident(
  incident: Omit<AssetIncident, 'id' | 'createdAt' | 'updatedAt' | 'commentsCount'>,
  currentUserId: string
): Promise<string> {
  try {
    // Validació amb Zod
    const validation = CreateAssetIncidentSchema.safeParse({
      ...incident,
      reportedBy: currentUserId,
    });
    
    if (!validation.success) {
      throw new Error(`Validació fallida: ${validation.error.message}`);
    }

    const now = new Date();
    const incidentData = {
      ...incident,
      reportedBy: currentUserId,
      state: 'OPEN' as AssetIncidentState,
      commentsCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    const docRef = await addDoc(
      collection(db, INCIDENTS_COLLECTION),
      incidentToFirestore(incidentData)
    );

    // Incrementar comptador d'incidències de l'actiu
    await incrementOpenIncidents(incident.assetId);

    // Registrar acció
    await logAssetAction({
      actorUid: currentUserId,
      action: 'ASSET_INCIDENT_CREATED',
      targetType: 'ASSET_INCIDENT',
      targetId: docRef.id,
      message: `Incidència creada: ${incident.title}`,
      payload: { assetId: incident.assetId, priority: incident.priority },
    });

    return docRef.id;
  } catch (error) {
    console.error('Error creant incidència:', error);
    throw error;
  }
}

/**
 * Actualitza una incidència existent
 */
export async function updateAssetIncident(
  incidentId: string,
  updates: Partial<Omit<AssetIncident, 'id' | 'createdAt' | 'reportedBy' | 'assetId'>>,
  currentUserId: string
): Promise<void> {
  try {
    const currentIncident = await getAssetIncident(incidentId);
    if (!currentIncident) {
      throw new Error('Incidència no trobada');
    }

    const updateData = {
      ...updates,
      updatedAt: new Date(),
    };

    const docRef = doc(db, INCIDENTS_COLLECTION, incidentId);
    await updateDoc(docRef, incidentToFirestore(updateData));

    // Si es resol la incidència, decrementar comptador
    if (updates.state === 'RESOLVED' && currentIncident.state !== 'RESOLVED') {
      await decrementOpenIncidents(currentIncident.assetId);
      
      await logAssetAction({
        actorUid: currentUserId,
        action: 'ASSET_INCIDENT_RESOLVED',
        targetType: 'ASSET_INCIDENT',
        targetId: incidentId,
        message: `Incidència resolta: ${currentIncident.title}`,
        payload: { 
          assetId: currentIncident.assetId,
          resolution: updates.resolution 
        },
      });
    } else {
      const changedFields = Object.keys(updates).join(', ');
      await logAssetAction({
        actorUid: currentUserId,
        action: 'ASSET_INCIDENT_CREATED', // Reutilitzem per updates
        targetType: 'ASSET_INCIDENT',
        targetId: incidentId,
        message: `Incidència actualitzada: ${currentIncident.title} - camps: ${changedFields}`,
        payload: { before: currentIncident, after: updates },
      });
    }
  } catch (error) {
    console.error('Error actualitzant incidència:', error);
    throw error;
  }
}

/**
 * Elimina una incidència (només admin)
 */
export async function deleteAssetIncident(
  incidentId: string,
  currentUserId: string
): Promise<void> {
  try {
    const incident = await getAssetIncident(incidentId);
    if (!incident) {
      throw new Error('Incidència no trobada');
    }

    // Si estava oberta, decrementar comptador
    if (incident.state !== 'RESOLVED' && incident.state !== 'CLOSED') {
      await decrementOpenIncidents(incident.assetId);
    }

    const docRef = doc(db, INCIDENTS_COLLECTION, incidentId);
    await deleteDoc(docRef);

    await logAssetAction({
      actorUid: currentUserId,
      action: 'ASSET_INCIDENT_CREATED', // No tenim DELETE specific
      targetType: 'ASSET_INCIDENT',
      targetId: incidentId,
      message: `Incidència eliminada: ${incident.title}`,
      payload: { deletedIncident: incident },
    });
  } catch (error) {
    console.error('Error eliminant incidència:', error);
    throw error;
  }
}

// ============================================================================
// FUNCIONS DE CERCA I FILTRAT
// ============================================================================

export interface AssetIncidentFilters {
  assetId?: string;
  state?: AssetIncidentState | AssetIncidentState[];
  priority?: AssetIncidentPriority | AssetIncidentPriority[];
  reportedBy?: string;
  assignedTo?: string;
}

export interface AssetIncidentListOptions {
  filters?: AssetIncidentFilters;
  orderByField?: keyof AssetIncident;
  orderDirection?: 'asc' | 'desc';
  limitCount?: number;
}

/**
 * Llista incidències amb filtres
 */
export async function listAssetIncidents(
  options: AssetIncidentListOptions = {}
): Promise<AssetIncident[]> {
  try {
    const {
      filters = {},
      orderByField = 'createdAt',
      orderDirection = 'desc',
      limitCount = 50,
    } = options;

    const constraints: QueryConstraint[] = [];

    // Filtres per assetId
    if (filters.assetId) {
      constraints.push(where('assetId', '==', filters.assetId));
    }

    // Filtres per state
    if (filters.state) {
      const states = Array.isArray(filters.state) ? filters.state : [filters.state];
      if (states.length === 1) {
        constraints.push(where('state', '==', states[0]));
      } else {
        constraints.push(where('state', 'in', states));
      }
    }

    // Filtres per priority
    if (filters.priority) {
      const priorities = Array.isArray(filters.priority) ? filters.priority : [filters.priority];
      if (priorities.length === 1) {
        constraints.push(where('priority', '==', priorities[0]));
      } else {
        constraints.push(where('priority', 'in', priorities));
      }
    }

    // Filtres per reportedBy
    if (filters.reportedBy) {
      constraints.push(where('reportedBy', '==', filters.reportedBy));
    }

    // Filtres per assignedTo
    if (filters.assignedTo) {
      constraints.push(where('assignedTo', '==', filters.assignedTo));
    }

    // Ordenació
    constraints.push(orderBy(orderByField, orderDirection));
    constraints.push(limit(limitCount));

    const q = query(collection(db, INCIDENTS_COLLECTION), ...constraints);
    const querySnapshot = await getDocs(q);

    const incidents: AssetIncident[] = [];
    querySnapshot.forEach((docSnap) => {
      const incident = docToIncident(docSnap);
      if (incident) {
        incidents.push(incident);
      }
    });

    return incidents;
  } catch (error) {
    console.error('Error llistant incidències:', error);
    throw error;
  }
}

/**
 * Obté totes les incidències d'un actiu
 */
export async function getIncidentsByAsset(
  assetId: string,
  includeResolved: boolean = false
): Promise<AssetIncident[]> {
  const filters: AssetIncidentFilters = { assetId };
  
  if (!includeResolved) {
    filters.state = ['OPEN', 'IN_PROGRESS'];
  }

  return listAssetIncidents({
    filters,
    orderByField: 'priority',
    orderDirection: 'desc',
  });
}

/**
 * Obté incidències assignades a un tècnic
 */
export async function getIncidentsByTechnician(technicianUid: string): Promise<AssetIncident[]> {
  return listAssetIncidents({
    filters: {
      assignedTo: technicianUid,
      state: ['OPEN', 'IN_PROGRESS'],
    },
    orderByField: 'priority',
    orderDirection: 'desc',
  });
}

/**
 * Obté estadístiques d'incidències
 */
export async function getIncidentsStats(): Promise<{
  total: number;
  byState: Record<AssetIncidentState, number>;
  byPriority: Record<AssetIncidentPriority, number>;
  openCount: number;
  resolvedCount: number;
}> {
  try {
    const querySnapshot = await getDocs(collection(db, INCIDENTS_COLLECTION));
    
    const stats = {
      total: querySnapshot.size,
      byState: {} as Record<AssetIncidentState, number>,
      byPriority: {} as Record<AssetIncidentPriority, number>,
      openCount: 0,
      resolvedCount: 0,
    };

    querySnapshot.forEach((docSnap) => {
      const incident = docToIncident(docSnap);
      if (!incident) return;

      // Per estat
      stats.byState[incident.state] = (stats.byState[incident.state] || 0) + 1;

      // Per prioritat
      stats.byPriority[incident.priority] = (stats.byPriority[incident.priority] || 0) + 1;

      // Comptadors
      if (incident.state === 'OPEN' || incident.state === 'IN_PROGRESS') {
        stats.openCount++;
      }
      if (incident.state === 'RESOLVED') {
        stats.resolvedCount++;
      }
    });

    return stats;
  } catch (error) {
    console.error('Error obtenint estadístiques d\'incidències:', error);
    throw error;
  }
}

// ============================================================================
// FUNCIONS DE COMENTARIS
// ============================================================================

/**
 * Afegeix un comentari a una incidència
 */
export async function addIncidentComment(
  incidentId: string,
  text: string,
  currentUserId: string
): Promise<string> {
  try {
    // Validació
    const validation = AssetIncidentCommentSchema.safeParse({
      incidentId,
      text,
      createdBy: currentUserId,
    });
    
    if (!validation.success) {
      throw new Error(`Validació fallida: ${validation.error.message}`);
    }

    const commentData: Omit<AssetIncidentComment, 'id'> = {
      incidentId,
      text,
      createdBy: currentUserId,
      createdAt: new Date(),
    };

    const commentsRef = collection(db, INCIDENTS_COLLECTION, incidentId, COMMENTS_SUBCOLLECTION);
    const docRef = await addDoc(commentsRef, {
      ...commentData,
      createdAt: Timestamp.fromDate(commentData.createdAt),
    });

    // Incrementar comptador de comentaris
    const incidentRef = doc(db, INCIDENTS_COLLECTION, incidentId);
    const incident = await getAssetIncident(incidentId);
    if (incident) {
      await updateDoc(incidentRef, {
        commentsCount: (incident.commentsCount || 0) + 1,
        updatedAt: Timestamp.now(),
      });
    }

    // Registrar acció
    await logAssetAction({
      actorUid: currentUserId,
      action: 'ASSET_COMMENT_ADDED',
      targetType: 'ASSET_INCIDENT',
      targetId: incidentId,
      message: `Comentari afegit a incidència`,
      payload: { text: text.substring(0, 100) },
    });

    return docRef.id;
  } catch (error) {
    console.error('Error afegint comentari:', error);
    throw error;
  }
}

/**
 * Obté els comentaris d'una incidència
 */
export async function getIncidentComments(incidentId: string): Promise<AssetIncidentComment[]> {
  try {
    const commentsRef = collection(db, INCIDENTS_COLLECTION, incidentId, COMMENTS_SUBCOLLECTION);
    const q = query(commentsRef, orderBy('createdAt', 'asc'));
    const querySnapshot = await getDocs(q);

    const comments: AssetIncidentComment[] = [];
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      comments.push({
        id: docSnap.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate(),
      } as AssetIncidentComment);
    });

    return comments;
  } catch (error) {
    console.error('Error obtenint comentaris:', error);
    throw error;
  }
}

/**
 * Assigna una incidència a un tècnic
 */
export async function assignIncident(
  incidentId: string,
  technicianUid: string,
  currentUserId: string
): Promise<void> {
  try {
    await updateAssetIncident(
      incidentId,
      { 
        assignedTo: technicianUid,
        state: 'IN_PROGRESS' as AssetIncidentState
      },
      currentUserId
    );
  } catch (error) {
    console.error('Error assignant incidència:', error);
    throw error;
  }
}

/**
 * Resol una incidència
 */
export async function resolveIncident(
  incidentId: string,
  resolution: string,
  currentUserId: string
): Promise<void> {
  try {
    await updateAssetIncident(
      incidentId,
      {
        state: 'RESOLVED' as AssetIncidentState,
        resolution,
        resolvedAt: new Date(),
        resolvedBy: currentUserId,
      },
      currentUserId
    );
  } catch (error) {
    console.error('Error resolent incidència:', error);
    throw error;
  }
}

/**
 * Tanca una incidència
 */
export async function closeIncident(
  incidentId: string,
  currentUserId: string
): Promise<void> {
  try {
    await updateAssetIncident(
      incidentId,
      { state: 'CLOSED' as AssetIncidentState },
      currentUserId
    );
  } catch (error) {
    console.error('Error tancant incidència:', error);
    throw error;
  }
}

/**
 * Reobre una incidència tancada
 */
export async function reopenIncident(
  incidentId: string,
  currentUserId: string
): Promise<void> {
  try {
    const incident = await getAssetIncident(incidentId);
    if (!incident) {
      throw new Error('Incidència no trobada');
    }

    // Si estava resolta/tancada, incrementar comptador
    if (incident.state === 'RESOLVED' || incident.state === 'CLOSED') {
      await incrementOpenIncidents(incident.assetId);
    }

    await updateAssetIncident(
      incidentId,
      {
        state: 'OPEN' as AssetIncidentState,
        resolvedAt: undefined,
        resolvedBy: undefined,
        resolution: undefined,
      },
      currentUserId
    );
  } catch (error) {
    console.error('Error reobrint incidència:', error);
    throw error;
  }
}

/**
 * Elimina totes les incidències (només per a desenvolupament)
 * PERILL: Aquesta funció elimina TOTES les incidències de la base de dades
 */
export async function deleteAllAssetIncidents(): Promise<number> {
  try {
    const querySnapshot = await getDocs(collection(db, INCIDENTS_COLLECTION));
    
    let deletedCount = 0;
    
    // Eliminar totes les incidències
    for (const docSnap of querySnapshot.docs) {
      await deleteDoc(doc(db, INCIDENTS_COLLECTION, docSnap.id));
      deletedCount++;
    }

    console.log(`🗑️ ${deletedCount} incidències eliminades`);
    return deletedCount;
  } catch (error) {
    console.error('Error eliminant totes les incidències:', error);
    throw error;
  }
}
