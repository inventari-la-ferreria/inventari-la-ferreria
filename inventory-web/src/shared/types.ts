// Roles de usuario
export type UserRole = 'admin' | 'operator' | 'consultant';

// Usuario
export interface User {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  photoURL?: string;
  lastSeenWhatsNewVersion?: string;
}

// Estado de PC
export type PcStatus = 'ok' | 'maintenance' | 'down' | 'retired';

// PC
export interface Pc {
  id: string;
  tag: string;
  status: PcStatus;
  location: string;
  owner: string;
  cpu: string;
  gpu?: string;
  ram_gb: number;
  ram_type?: string; // DDR3, DDR4, DDR5
  storage_capacity_gb: number;
  storage_type: string; // HDD, SSD, NVMe
  brand_model: string;
  qrPath?: string;
  saceNumber?: string; // ✨ Número de serie SACE (Generalitat)
  createdAt?: Date | null;
  updatedAt?: Date | null;
  updateStatus?: {
    message: string;
    status: string;
    timestamp: any; // Timestamp or Date
    updatedAt: any; // Timestamp or Date
  };
  examMode?: boolean;
}

// Especificaciones de PC
export interface PcSpecs {
  cpu: string;
  ram: string;
  storage: string;
  gpu?: string;
  os: string;
  model: string;
}

// Tipos de componentes
export type ComponentType =
  | 'cpu'
  | 'gpu'
  | 'ram'
  | 'storage'
  | 'motherboard'
  | 'psu'
  | 'case'
  | 'cooling'
  | 'peripheral'
  | 'other';

// Componente (estructura mínima para compatibilidad)
export interface Component {
  id: string;
  type: ComponentType;
  name: string;
  serialNumber?: string | null;
  pcId?: string | undefined;
  specs?: Record<string, string>;
  price?: number | null;
  vendor?: string | null;
  // Estado y fechas opcionales
  status?: 'active' | 'replaced' | 'removed' | 'spare' | string;
  purchaseDate?: Date | null;
  installDate?: Date | null;
  warrantyUntil?: Date | null;
  notes?: string | null;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

// Nuevos tipos para accesorios (cables, adaptadores, conversores, cargadores...)
export type AccessoryType =
  | 'cable'
  | 'adapter'
  | 'converter'
  | 'charger'
  | 'accessory_generic';

// Unión completa incluyendo componentes y accesorios
export type ComponentOrAccessoryType = ComponentType | AccessoryType;

// Estado de accesorio
export type AccessoryStatus = 'active' | 'spare' | 'broken' | 'lost';

// Accesorio
export interface Accessory {
  id: string;
  type: AccessoryType;
  name: string;
  quantity: number;
  serialNumber?: string | null;
  purchaseDate?: Date | null;
  installDate?: Date | null;
  removalDate?: Date | null;
  status: AccessoryStatus;
  specs: Record<string, string>;
  pcId?: string;
  notes?: string;
  price?: number;
  vendor?: string;
  warrantyUntil?: Date | null;
}

// Actualizacion
export interface Upgrade {
  id: string;
  type: string;
  description: string;
  date?: Date | null;
  performedBy: string;
}

// Registro de acciones
// Registro de acciones
export type ActionType =
  | 'status_change'      // Cambio de estado de PC
  | 'component_add'      // Añadir componente (obsoleto)
  | 'component_remove'   // Quitar componente (obsoleto)
  | 'component_edit'     // Editar componente (obsoleto)
  | 'COMPONENT_ADD'      // Añadir componente (obsoleto)
  | 'COMPONENT_REMOVE'   // Quitar componente (obsoleto)
  | 'COMPONENT_EDIT'     // Editar componente (obsoleto)
  | 'ACCESSORY_ADD'      // Añadir accesorio
  | 'ACCESSORY_REMOVE'   // Quitar accesorio
  | 'ACCESSORY_EDIT'     // Editar accesorio
  | 'ACCESSORY_DELETE'   // Eliminar accesorio
  | 'upgrade'           // Actualización de PC
  | 'PC_CREATE'         // Crear nuevo PC
  | 'PC_EDIT'          // Editar PC existente
  | 'PC_DELETE'        // Eliminar PC
  | 'INCIDENT_CREATE'   // Crear incidencia
  | 'INCIDENT_UPDATE'   // Actualizar incidencia
  | 'INCIDENT_RESOLVE'  // Resolver incidencia
  | 'INCIDENT_DELETE'   // Eliminar incidencia
  | 'INCIDENT_ASSIGN'   // Asignar incidencia a técnico
  | 'INCIDENT_COMMENT'  // Agregar comentario a incidencia
  | 'INCIDENT_ATTACHMENT' // Agregar adjunto a incidencia
  | 'ASSIGNMENT'        // Asignación de PC
  | 'SCAN_VIEW'        // Ver PC por QR
  | 'SCAN_VIEW_IMAGE'  // Ver PC por imagen QR
  | 'QR_FALLBACK'      // Entrada manual de QR
  | 'CREATE_QR_FALLBACK' // Crear PC sin QR
  | 'QR_GENERATE'      // Generar nuevo QR
  | 'QR_SHARE'         // Compartir QR
  | 'EXPORT_QR_BULK'   // Exportar QRs en masa
  | 'USER_INVITE'      // Invitación de usuario
  | 'USER_INVITE_REMINDER' // Recordatorio de invitación
  | 'USER_REVOKE'      // Revocación de usuario
  | 'ROLE_CHANGE'      // Cambio de rol de usuario
  | 'QR_SCAN'          // Escaneo de QR (acción de escáner)
  | 'DB_CLEAR'         // Vaciado de base de datos

export interface Action {
  id: string;
  type: ActionType;
  description: string;
  pcTag: string;
  performedBy: string;
  date: Date;
  newStatus?: PcStatus;
  previousStatus?: PcStatus;
}

// Estado de una incidencia
export type IncidentStatus = 'pending' | 'in_progress' | 'blocked' | 'resolved';

// Prioridad de una incidencia
export type IncidentPriority = 'low' | 'medium' | 'high';

// Categoría de incidencia
export type IncidentCategory = 'hardware' | 'software' | 'network' | 'peripherals' | 'other';

// Tipo de incidencia
export type IncidentType = 'error' | 'improvement' | 'request' | 'maintenance';

// Etiquetas predefinidas
export type IncidentTag = 'urgent' | 'needs-review' | 'waiting' | 'duplicate';

// Comentario en una incidencia
export interface IncidentComment {
  id: string;
  incidentId: string;
  content: string;
  createdBy: string;
  createdByName?: string;
  createdAt: Date;
}

// Cambio en el historial
export interface IncidentChange {
  id: string;
  incidentId: string;
  field: 'status' | 'priority' | 'category' | 'type' | 'tags';
  oldValue: string;
  newValue: string;
  changedBy: string;
  changedByName?: string;
  changedAt: Date;
}

// Incidencia
export interface Incident {
  id: string;
  pcId?: string;
  classroomId?: string;
  title: string;
  description: string;
  status: IncidentStatus;
  priority: IncidentPriority;
  category: IncidentCategory;
  type: IncidentType;
  tags: IncidentTag[];
  estimatedTime?: number; // en minutos
  createdBy: string;
  reportedByName?: string;
  reportedByEmail?: string;
  /** Tècnic assignat a la incidència (nou camp per unificar amb AssetIncidents) */
  assignedTo?: string;
  createdAt: Date;
  updatedAt: Date;
  resolvedAt?: Date;
  resolvedBy?: string;
  resolutionNotes?: string;
  imageUrl?: string;
  driveFileId?: string;
  attachments?: IncidentAttachment[];
  comments?: IncidentComment[];
  changes?: IncidentChange[];
  relatedIncidents?: string[]; // IDs de incidencias relacionadas
  meToo: string[]; // UIDs de usuarios que tienen el mismo problema
};

// Adjuntos de la incidencia (fotos, documentos, etc.)
export interface IncidentAttachment {
  id: string;
  incidentId: string;
  fileId: string;  // ID en Google Drive
  fileUrl: string; // URL directa de imagen (thumbnail)
  webViewLink?: string; // URL para abrir en Google Drive
  fileName: string;
  fileType: string;
  uploadedBy: string;
  uploadedAt: Date;
}

// ============================================================================
// MULTI-DEVICE INVENTORY SYSTEM - NEW TYPES
// ============================================================================

/**
 * Tipus de dispositiu suportat
 */
export type DeviceType =
  | 'PC'
  | 'MONITOR'
  | 'ROUTER'
  | 'SWITCH'
  | 'PRINTER'
  | 'PROJECTOR'
  | 'AP'
  | 'NAS'
  | 'OTHER';

/**
 * Estat d'un actiu
 */
export type AssetStatus = 'OK' | 'ISSUE' | 'MAINTENANCE' | 'RETIRED';

/**
 * Especificacions per a PC (reutilitza PcSpecs existent)
 */
export type PcSpecsForAsset = PcSpecs;

/**
 * Especificacions per a Monitor
 */
export interface MonitorSpecs {
  sizeInches: number;        // Mida en polzades (19, 24, 27...)
  resolution: string;        // Resolució (1920x1080, 2560x1440...)
  inputs: string[];          // Entrades (HDMI, DisplayPort, VGA...)
  refreshRate?: number;      // Taxa de refresc (60, 144...)
  panelType?: string;        // Tipus de panell (IPS, TN, VA...)
  linkedPcId?: string;       // ID del PC vinculat (opcional)
}

/**
 * Especificacions per a Router
 */
export interface RouterSpecs {
  ports: number;             // Nombre de ports
  vlan: boolean;             // Suporta VLAN
  managed: boolean;          // És gestionable
  firmware?: string;         // Versió del firmware
  maxSpeed?: string;         // Velocitat màxima (1Gbps, 10Gbps...)
}

/**
 * Especificacions per a Switch
 */
export interface SwitchSpecs {
  ports: number;             // Nombre de ports
  vlan: boolean;             // Suporta VLAN
  managed: boolean;          // És gestionable
  poe?: boolean;             // Suporta Power over Ethernet
  firmware?: string;         // Versió del firmware
  maxSpeed?: string;         // Velocitat màxima
}

/**
 * Especificacions per a Impressora
 */
export interface PrinterSpecs {
  technology: string;        // Tecnologia (làser, injecció de tinta...)
  color: boolean;            // Suporta color
  counter?: number;          // Comptador de pàgines
  toner?: string;            // Model de tòner
  scanner?: boolean;         // Té escàner integrat
}

/**
 * Especificacions per a Projector
 */
export interface ProjectorSpecs {
  brightness: number;        // Lluentor en lúmens
  resolution: string;        // Resolució nativa
  lampHours?: number;        // Hores de làmpada utilitzades
  lampMaxHours?: number;     // Hores màximes de làmpada
  inputs: string[];          // Entrades disponibles
}

/**
 * Especificacions per a Punt d'Accés (AP)
 */
export interface ApSpecs {
  standard: string;          // Estàndard WiFi (802.11ac, ax...)
  bands: string[];           // Bandes (2.4GHz, 5GHz, 6GHz)
  maxDevices?: number;       // Dispositius màxims
  poe: boolean;              // Requereix PoE
  firmware?: string;         // Versió del firmware
}

/**
 * Especificacions per a NAS
 */
export interface NasSpecs {
  capacityTotalGB: number;   // Capacitat total en GB
  capacityUsedGB?: number;   // Capacitat utilitzada en GB
  raid?: string;             // Configuració RAID (RAID1, RAID5...)
  disks?: number;            // Nombre de discos
  firmware?: string;         // Versió del firmware
}

/**
 * Especificacions per a altres dispositius
 */
export interface OtherSpecs {
  description: string;       // Descripció del dispositiu
  [key: string]: any;        // Camps personalitzats
}

/**
 * Unió de tots els tipus d'especificacions
 */
export type AssetSpecs =
  | PcSpecsForAsset
  | MonitorSpecs
  | RouterSpecs
  | SwitchSpecs
  | PrinterSpecs
  | ProjectorSpecs
  | ApSpecs
  | NasSpecs
  | OtherSpecs;

/**
 * Configuració de xarxa per a un actiu
 */
export interface NetworkConfig {
  ip?: string;               // Adreça IP
  mac?: string;              // Adreça MAC
  hostname?: string;         // Nom de host
  vlan?: string;             // VLAN assignada
  subnet?: string;           // Subxarxa
  gateway?: string;          // Porta d'enllaç
  dns?: string[];            // Servidors DNS
}

/**
 * Actiu principal del sistema d'inventari
 */
export interface Asset {
  id: string;
  saceId: string;            // Identificador SACE únic (manual)
  inventoryId?: string;      // Identificador intern automàtic (etiqueta)
  deviceType: DeviceType;

  // Dades bàsiques
  brand?: string;
  model?: string;
  serialNumber?: string;

  // Ubicació
  room?: string;
  building?: string;
  owner?: string;            // UID del propietari/responsable

  // Estat i metadades
  status: AssetStatus;
  tags?: string[];           // Etiquetes lliures (pissarra, laboratori...)
  notes?: string;

  // Especificacions condicionals segons deviceType
  specs?: AssetSpecs;

  // Configuració de xarxa (opcional)
  network?: NetworkConfig;

  // Comptadors i referències
  openIncidentsCount: number;

  // QR opcional (igual que en PCs: ruta en Firebase Storage)
  qrPath?: string;

  // Timestamps
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;         // UID del creador
  updatedBy: string;         // UID de l'últim editor
}

/**
 * Filtres per a la cerca d'actius
 */
export interface AssetFilters {
  search?: string;
  deviceType?: DeviceType;
  status?: AssetStatus;
  room?: string;
  building?: string;
  brand?: string;
  hasOpenIncidents?: boolean;
}

/**
 * Estat d'una incidència d'actiu (top-level, no subcol·lecció)
 */
export type AssetIncidentState = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

/**
 * Prioritat d'una incidència d'actiu
 */
export type AssetIncidentPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

/**
 * Incidència d'actiu (col·lecció top-level vinculada a Asset)
 */
export interface AssetIncident {
  id: string;
  assetId: string;           // Referència a assets/{assetId}

  // Dades de la incidència
  title: string;
  description: string;
  state: AssetIncidentState;
  priority: AssetIncidentPriority;

  // Responsable i seguiment
  reportedBy: string;        // UID del reporter
  assignedTo?: string;       // UID del tècnic assignat

  // Resolució
  resolution?: string;       // Descripció de la solució
  resolvedAt?: Date;
  resolvedBy?: string;       // UID de qui va resoldre

  // Adjunts i comentaris
  attachments?: IncidentAttachment[];
  commentsCount?: number;

  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Comentari d'una incidència d'actiu
 */
export interface AssetIncidentComment {
  id: string;
  incidentId: string;
  text: string;
  createdBy: string;         // UID del autor
  createdAt: Date;
  updatedAt?: Date;
}

/**
 * Tipus d'acció per al registre d'auditoria d'actius
 */
export type AssetActionType =
  | 'ASSET_CREATE'
  | 'ASSET_UPDATE'
  | 'ASSET_DELETE'
  | 'ASSET_STATUS_CHANGE'
  | 'ASSET_INCIDENT_CREATED'
  | 'ASSET_INCIDENT_RESOLVED'
  | 'ASSET_COMMENT_ADDED'
  | 'ASSET_QR_GENERATED'
  | 'ASSET_EXPORT'
  | 'ASSET_IMPORT';

/**
 * Tipus d'objectiu per al registre d'actius
 */
export type AssetTargetType = 'ASSET' | 'ASSET_INCIDENT' | 'USER' | 'SYSTEM';

/**
 * Registre d'acció d'actiu (actions_log_assets col·lecció)
 */
export interface AssetActionLog {
  id: string;
  actorUid: string;          // UID de qui executa l'acció
  action: AssetActionType;
  targetType: AssetTargetType;
  targetId: string;          // ID de l'objectiu (assetId, incidentId...)

  // Dades contextuals
  payload?: Record<string, any>;  // Dades addicionals (abans/després, etc.)
  message?: string;          // Missatge llegible per humans

  // Metadades
  timestamp: Date;
  ip?: string;               // IP de l'usuari
  userAgent?: string;        // Navegador/dispositiu
}
