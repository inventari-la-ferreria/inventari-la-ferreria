# Sistema de Dispositivos (Assets) - Documentación para Android

## 📋 Índice
1. [Visión General](#visión-general)
2. [Estructura de Datos](#estructura-de-datos)
3. [Tipos de Dispositivos](#tipos-de-dispositivos)
4. [Sistema de Incidencias](#sistema-de-incidencias)
5. [Sistema de Logs](#sistema-de-logs)
6. [Reglas de Seguridad (Firestore)](#reglas-de-seguridad)
7. [Servicios y Funciones](#servicios-y-funciones)
8. [Validación del Sistema](#validación-del-sistema)
9. [Estadísticas](#estadísticas)
10. [Permisos por Rol](#permisos-por-rol)

---

## 🎯 Visión General

El **Sistema de Dispositivos (Assets)** es un módulo completo para gestionar todo tipo de equipamiento del instituto, más allá de los PCs. Incluye:

- **9 tipos de dispositivos**: PC, Monitor, Router, Switch, Impressora, Projector, Punt d'Accés (AP), NAS, Altres
- **Sistema de incidencias** específico con estados, prioridades y comentarios
- **Registro de acciones** (auditoria) para trazabilidad completa
- **Estadísticas** por tipo de dispositivo, estado y ubicación
- **Validación de sistema** para verificar integridad de datos

---

## 📦 Estructura de Datos

### 1. Asset (Activo/Dispositivo)

**Colección Firestore:** `assets`

```typescript
interface Asset {
  // Identificación
  id: string;                    // ID del documento
  saceId: string;                // Identificador SACE único (ej: "212334231")
  deviceType: DeviceType;        // Tipo de dispositivo
  
  // Información básica
  brand?: string;                // Marca (ej: "HP", "Dell", "Cisco")
  model?: string;                // Modelo específico
  serialNumber?: string;         // Número de serie del fabricante
  
  // Ubicación
  room?: string;                 // Aula/Sala (ej: "aula", "A14", "Laboratori")
  building?: string;             // Edificio (opcional)
  owner?: string;                // UID del responsable/propietario
  
  // Estado y metadatos
  status: AssetStatus;           // "OK" | "ISSUE" | "MAINTENANCE" | "RETIRED"
  tags?: string[];               // Etiquetas libres (ej: ["pissarra", "laboratori"])
  notes?: string;                // Notas adicionales
  
  // Especificaciones (según deviceType)
  specs?: AssetSpecs;            // Ver sección "Especificaciones por Tipo"
  
  // Configuración de red (opcional)
  network?: NetworkConfig;       // IP, MAC, hostname, VLAN, etc.
  
  // Contadores
  openIncidentsCount: number;    // Número de incidencias abiertas
  
  // QR (opcional)
  qrPath?: string;               // Ruta en Firebase Storage
  
  // Timestamps y trazabilidad
  createdAt: Date;               // Fecha de creación
  updatedAt: Date;               // Última actualización
  createdBy: string;             // UID del creador
  updatedBy: string;             // UID del último editor
}
```

### 2. Tipos de Enumeración

#### DeviceType
```typescript
type DeviceType = 
  | 'PC'           // Ordenador
  | 'MONITOR'      // Monitor/Pantalla
  | 'ROUTER'       // Router de red
  | 'SWITCH'       // Switch/Conmutador
  | 'PRINTER'      // Impresora
  | 'PROJECTOR'    // Proyector
  | 'AP'           // Punto de Acceso WiFi
  | 'NAS'          // Almacenamiento en red
  | 'OTHER';       // Otros dispositivos
```

#### AssetStatus
```typescript
type AssetStatus = 
  | 'OK'           // Correcto - funcionando
  | 'ISSUE'        // Con problema - requiere atención
  | 'MAINTENANCE'  // En mantenimiento
  | 'RETIRED';     // Retirado - fuera de servicio
```

### 3. NetworkConfig (Configuración de Red)

```typescript
interface NetworkConfig {
  ip?: string;          // Dirección IP (ej: "192.168.1.100")
  mac?: string;         // Dirección MAC
  hostname?: string;    // Nombre del host
  vlan?: string;        // VLAN asignada
  subnet?: string;      // Subred
  gateway?: string;     // Puerta de enlace
  dns?: string[];       // Servidores DNS
}
```

---

## 🖥️ Tipos de Dispositivos

### Especificaciones según Tipo

Cada tipo de dispositivo tiene especificaciones particulares en el campo `specs`:

#### 1. PC (PcSpecsForAsset)
```typescript
interface PcSpecs {
  cpu: string;          // Procesador (ej: "Intel i5-10400")
  ram: string;          // RAM (ej: "16GB DDR4")
  storage: string;      // Almacenamiento (ej: "512GB SSD")
  gpu?: string;         // Tarjeta gráfica
  os: string;           // Sistema operativo (ej: "Windows 11")
  model: string;        // Modelo del PC
}
```

#### 2. MONITOR
```typescript
interface MonitorSpecs {
  sizeInches: number;      // Tamaño en pulgadas (19, 24, 27...)
  resolution: string;      // Resolución (ej: "1920x1080", "2560x1440")
  inputs: string[];        // Entradas (ej: ["HDMI", "DisplayPort", "VGA"])
  refreshRate?: number;    // Tasa de refresco (60, 144...)
  panelType?: string;      // Tipo de panel (IPS, TN, VA...)
  linkedPcId?: string;     // ID del PC vinculado (opcional)
}
```

#### 3. ROUTER
```typescript
interface RouterSpecs {
  ports: number;           // Número de puertos
  vlan: boolean;           // Soporta VLAN
  managed: boolean;        // Es gestionable
  firmware?: string;       // Versión del firmware
  maxSpeed?: string;       // Velocidad máxima (ej: "1Gbps", "10Gbps")
}
```

#### 4. SWITCH
```typescript
interface SwitchSpecs {
  ports: number;           // Número de puertos
  vlan: boolean;           // Soporta VLAN
  managed: boolean;        // Es gestionable
  poe?: boolean;           // Soporta Power over Ethernet
  firmware?: string;       // Versión del firmware
  maxSpeed?: string;       // Velocidad máxima
}
```

#### 5. PRINTER (Impresora)
```typescript
interface PrinterSpecs {
  technology: string;      // Tecnología (láser, inyección de tinta...)
  color: boolean;          // Soporta color
  counter?: number;        // Contador de páginas
  toner?: string;          // Modelo de tóner
  scanner?: boolean;       // Tiene escáner integrado
}
```

#### 6. PROJECTOR (Proyector)
```typescript
interface ProjectorSpecs {
  brightness: number;      // Brillo en lúmenes
  resolution: string;      // Resolución nativa
  lampHours?: number;      // Horas de lámpara utilizadas
  lampMaxHours?: number;   // Horas máximas de lámpara
  inputs: string[];        // Entradas disponibles (HDMI, VGA...)
}
```

#### 7. AP (Punto de Acceso)
```typescript
interface ApSpecs {
  standard: string;        // Estándar WiFi (802.11ac, ax...)
  bands: string[];         // Bandas (["2.4GHz", "5GHz", "6GHz"])
  maxDevices?: number;     // Dispositivos máximos
  poe: boolean;            // Requiere PoE
  firmware?: string;       // Versión del firmware
}
```

#### 8. NAS (Almacenamiento en Red)
```typescript
interface NasSpecs {
  capacityTotalGB: number;   // Capacidad total en GB
  capacityUsedGB?: number;   // Capacidad utilizada en GB
  raid?: string;             // Configuración RAID (RAID1, RAID5...)
  disks?: number;            // Número de discos
  firmware?: string;         // Versión del firmware
}
```

#### 9. OTHER (Otros)
```typescript
interface OtherSpecs {
  description: string;     // Descripción del dispositivo
  [key: string]: any;      // Campos personalizados
}
```

---

## 🔧 Sistema de Incidencias

### AssetIncident (Incidencia de Activo)

**Colección Firestore:** `asset_incidents` (colección top-level)

```typescript
interface AssetIncident {
  // Identificación
  id: string;
  assetId: string;              // Referencia a assets/{assetId}
  
  // Datos de la incidencia
  title: string;                // Título breve
  description: string;          // Descripción detallada
  state: AssetIncidentState;    // Estado actual
  priority: AssetIncidentPriority; // Prioridad
  
  // Responsables y seguimiento
  reportedBy: string;           // UID del reporter
  assignedTo?: string;          // UID del técnico asignado
  
  // Resolución
  resolution?: string;          // Descripción de la solución
  resolvedAt?: Date;            // Fecha de resolución
  resolvedBy?: string;          // UID de quien resolvió
  
  // Adjuntos y comentarios
  attachments?: IncidentAttachment[];  // Fotos/documentos
  commentsCount?: number;       // Contador de comentarios
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}
```

### Estados de Incidencia

```typescript
type AssetIncidentState = 
  | 'OPEN'         // Abierta - pendiente
  | 'IN_PROGRESS'  // En progreso - asignada a técnico
  | 'RESOLVED'     // Resuelta - solución aplicada
  | 'CLOSED';      // Cerrada - finalizada
```

### Prioridades

```typescript
type AssetIncidentPriority = 
  | 'LOW'          // Baja - no urgente
  | 'MEDIUM'       // Media - atención normal
  | 'HIGH'         // Alta - requiere atención pronto
  | 'URGENT';      // Urgente - atención inmediata
```

### AssetIncidentComment (Comentarios)

**Subcolección:** `asset_incidents/{incidentId}/comments`

```typescript
interface AssetIncidentComment {
  id: string;
  incidentId: string;
  text: string;               // Contenido del comentario
  createdBy: string;          // UID del autor
  createdAt: Date;
  updatedAt?: Date;
}
```

### IncidentAttachment (Adjuntos)

```typescript
interface IncidentAttachment {
  id: string;
  incidentId: string;
  fileId: string;             // ID en Google Drive
  fileUrl: string;            // URL directa de imagen (thumbnail)
  webViewLink?: string;       // URL para abrir en Google Drive
  fileName: string;
  fileType: string;
  uploadedBy: string;
  uploadedAt: Date;
}
```

---

## 📝 Sistema de Logs (Auditoria)

### AssetActionLog

**Colección Firestore:** `actions_log_assets`

```typescript
interface AssetActionLog {
  id: string;
  actorUid: string;           // UID de quien ejecuta la acción
  action: AssetActionType;    // Tipo de acción
  targetType: AssetTargetType; // Tipo de objetivo
  targetId: string;           // ID del objetivo (assetId, incidentId...)
  
  // Datos contextuales
  payload?: Record<string, any>;  // Datos adicionales (antes/después, etc.)
  message?: string;           // Mensaje legible para humanos
  
  // Metadatos
  timestamp: Date;
  ip?: string;                // IP del usuario
  userAgent?: string;         // Navegador/dispositivo
}
```

### Tipos de Acción

```typescript
type AssetActionType = 
  | 'ASSET_CREATE'              // Crear activo
  | 'ASSET_UPDATE'              // Actualizar activo
  | 'ASSET_DELETE'              // Eliminar activo
  | 'ASSET_STATUS_CHANGE'       // Cambio de estado
  | 'ASSET_INCIDENT_CREATED'    // Crear incidencia
  | 'ASSET_INCIDENT_RESOLVED'   // Resolver incidencia
  | 'ASSET_COMMENT_ADDED'       // Añadir comentario
  | 'ASSET_QR_GENERATED'        // Generar código QR
  | 'ASSET_EXPORT'              // Exportar datos
  | 'ASSET_IMPORT';             // Importar datos
```

### Tipos de Objetivo

```typescript
type AssetTargetType = 
  | 'ASSET'           // Activo
  | 'ASSET_INCIDENT'  // Incidencia de activo
  | 'USER'            // Usuario
  | 'SYSTEM';         // Sistema
```

---

## 🔒 Reglas de Seguridad (Firestore)

### Funciones Helper

```javascript
function isSignedIn() { 
  return request.auth != null; 
}

function isAdmin() { 
  return userRole() == 'admin'; 
}

function isTeacher() { 
  return userRole() == 'teacher'; 
}

function isIntern() { 
  return userRole() == 'intern'; 
}

function isTechnician() {
  return isAdmin() || isTeacher();
}

function canEditInventory() { 
  return isAdmin() || isTeacher() || isIntern(); 
}
```

### Reglas para Assets

```javascript
match /assets/{assetId} {
  // Lectura: cualquier usuario autenticado
  allow read: if isSignedIn();
  
  // Creación: solo admin, teacher e intern
  allow create: if canEditInventory() && 
    request.resource.data.keys().hasAll(['saceId', 'deviceType', 'status', 'openIncidentsCount', 'createdAt', 'updatedAt', 'createdBy', 'updatedBy']) &&
    isValidDeviceType(request.resource.data.deviceType) &&
    isValidAssetStatus(request.resource.data.status) &&
    request.resource.data.createdBy == request.auth.uid &&
    request.resource.data.updatedBy == request.auth.uid &&
    request.resource.data.openIncidentsCount == 0;
  
  // Actualización: solo admin, teacher e intern
  allow update: if canEditInventory() && 
    isValidAssetStatus(request.resource.data.status) &&
    request.resource.data.deviceType == resource.data.deviceType && // deviceType no se puede cambiar
    request.resource.data.updatedBy == request.auth.uid;
  
  // Eliminación: solo admin
  allow delete: if isAdmin();
}
```

### Reglas para Asset Incidents

```javascript
match /asset_incidents/{incidentId} {
  // Lectura: cualquier usuario autenticado
  allow read: if isSignedIn();
  
  // Creación: cualquier usuario autenticado
  allow create: if isSignedIn() && 
    request.resource.data.keys().hasAll(['assetId', 'title', 'description', 'state', 'priority', 'reportedBy', 'createdAt', 'updatedAt']) &&
    request.resource.data.reportedBy == request.auth.uid &&
    request.resource.data.state == 'OPEN';
  
  // Actualización: reporter, técnicos asignados o admin/teacher
  allow update: if isSignedIn() && (
    resource.data.reportedBy == request.auth.uid ||  // El reporter puede actualizar
    resource.data.assignedTo == request.auth.uid ||  // El técnico asignado puede actualizar
    isTechnician()                                   // Admin/teacher pueden actualizar
  );
  
  // Eliminación: solo admin
  allow delete: if isAdmin();
  
  // Comentarios
  match /comments/{commentId} {
    allow read: if isSignedIn();
    allow create: if isSignedIn() && 
      request.resource.data.createdBy == request.auth.uid;
    allow update, delete: if false;  // Los comentarios no se pueden editar/eliminar
  }
}
```

### Reglas para Actions Log Assets

```javascript
match /actions_log_assets/{logId} {
  // Lectura: solo admin y teacher
  allow read: if isTechnician();
  
  // Creación: cualquier usuario autenticado (automático)
  allow create: if isSignedIn();
  
  // No se permite actualización ni eliminación
  allow update, delete: if false;
}
```

---

## 🛠️ Servicios y Funciones

### 1. Servicio de Assets (`assets.ts`)

#### Funciones CRUD

```typescript
// Obtener un activo por ID
async function getAsset(assetId: string): Promise<Asset | null>

// Crear un nuevo activo
async function createAsset(
  asset: Omit<Asset, 'id' | 'createdAt' | 'updatedAt' | 'openIncidentsCount'>,
  currentUserId: string
): Promise<string>  // Retorna el ID del nuevo activo

// Actualizar un activo existente
async function updateAsset(
  assetId: string,
  updates: Partial<Omit<Asset, 'id' | 'createdAt' | 'createdBy' | 'deviceType'>>,
  currentUserId: string
): Promise<void>

// Eliminar un activo
async function deleteAsset(
  assetId: string,
  currentUserId: string
): Promise<void>
```

#### Funciones de Búsqueda y Filtrado

```typescript
// Listar activos con filtros y paginación
interface AssetFilters {
  deviceType?: DeviceType | DeviceType[];
  status?: AssetStatus | AssetStatus[];
  room?: string;
  building?: string;
  owner?: string;
  tags?: string[];
  searchTerm?: string; // Busca por saceId, brand, model, serialNumber
}

interface AssetListOptions {
  filters?: AssetFilters;
  orderByField?: keyof Asset;
  orderDirection?: 'asc' | 'desc';
  limitCount?: number;
  lastDoc?: DocumentSnapshot;
}

async function listAssets(options: AssetListOptions = {}): Promise<{
  assets: Asset[];
  lastDoc: DocumentSnapshot | null;
  hasMore: boolean;
}>

// Buscar activo por SACE ID (exacto)
async function getAssetBySaceId(saceId: string): Promise<Asset | null>

// Obtener estadísticas de activos
async function getAssetsStats(): Promise<{
  total: number;
  byDeviceType: Record<DeviceType, number>;
  byStatus: Record<AssetStatus, number>;
  byRoom: Record<string, number>;
}>
```

#### Funciones de Contadores

```typescript
// Incrementar contador de incidencias abiertas
async function incrementOpenIncidents(assetId: string): Promise<void>

// Decrementar contador de incidencias abiertas
async function decrementOpenIncidents(assetId: string): Promise<void>
```

### 2. Servicio de Incidencias (`assetIncidents.ts`)

#### Funciones CRUD

```typescript
// Obtener una incidencia por ID
async function getAssetIncident(incidentId: string): Promise<AssetIncident | null>

// Crear una nueva incidencia
async function createAssetIncident(
  incident: Omit<AssetIncident, 'id' | 'createdAt' | 'updatedAt' | 'commentsCount'>,
  currentUserId: string
): Promise<string>

// Actualizar una incidencia
async function updateAssetIncident(
  incidentId: string,
  updates: Partial<Omit<AssetIncident, 'id' | 'createdAt' | 'reportedBy' | 'assetId'>>,
  currentUserId: string
): Promise<void>

// Eliminar una incidencia (solo admin)
async function deleteAssetIncident(
  incidentId: string,
  currentUserId: string
): Promise<void>
```

#### Funciones de Búsqueda

```typescript
// Listar incidencias con filtros
interface AssetIncidentFilters {
  assetId?: string;
  state?: AssetIncidentState | AssetIncidentState[];
  priority?: AssetIncidentPriority | AssetIncidentPriority[];
  reportedBy?: string;
  assignedTo?: string;
}

async function listAssetIncidents(
  options: AssetIncidentListOptions = {}
): Promise<AssetIncident[]>

// Obtener incidencias de un activo
async function getIncidentsByAsset(
  assetId: string,
  includeResolved: boolean = false
): Promise<AssetIncident[]>

// Obtener incidencias asignadas a un técnico
async function getIncidentsByTechnician(
  technicianUid: string
): Promise<AssetIncident[]>

// Obtener estadísticas de incidencias
async function getIncidentsStats(): Promise<{
  total: number;
  byState: Record<AssetIncidentState, number>;
  byPriority: Record<AssetIncidentPriority, number>;
  openCount: number;
  resolvedCount: number;
}>
```

#### Funciones de Gestión

```typescript
// Asignar incidencia a técnico
async function assignIncident(
  incidentId: string,
  technicianUid: string,
  currentUserId: string
): Promise<void>

// Resolver incidencia
async function resolveIncident(
  incidentId: string,
  resolution: string,
  currentUserId: string
): Promise<void>

// Cerrar incidencia
async function closeIncident(
  incidentId: string,
  currentUserId: string
): Promise<void>

// Reabrir incidencia cerrada
async function reopenIncident(
  incidentId: string,
  currentUserId: string
): Promise<void>
```

#### Funciones de Comentarios

```typescript
// Añadir comentario a incidencia
async function addIncidentComment(
  incidentId: string,
  text: string,
  currentUserId: string
): Promise<string>

// Obtener comentarios de incidencia
async function getIncidentComments(
  incidentId: string
): Promise<AssetIncidentComment[]>
```

### 3. Servicio de Logs (`assetActionsLog.ts`)

```typescript
// Registrar una acción
interface LogAssetActionParams {
  actorUid: string;
  action: AssetActionType;
  targetType: AssetTargetType;
  targetId: string;
  message?: string;
  payload?: Record<string, any>;
  ip?: string;
  userAgent?: string;
}

async function logAssetAction(
  params: LogAssetActionParams
): Promise<string>

// Obtener logs de un activo
async function getAssetActionLogs(
  targetId: string,
  targetType: AssetTargetType = 'ASSET',
  limitCount: number = 50
): Promise<AssetActionLog[]>

// Obtener logs de un usuario
async function getUserActionLogs(
  actorUid: string,
  limitCount: number = 100
): Promise<AssetActionLog[]>

// Obtener acciones recientes
async function getRecentAssetActions(
  limitCount: number = 100
): Promise<AssetActionLog[]>
```

---

## ✅ Validación del Sistema

### Esquemas de Validación (Zod)

**Archivo:** `schemas/assetSchemas.ts`

```typescript
import { z } from 'zod';

// Schema base para Asset
export const AssetSchema = z.object({
  saceId: z.string().min(1, 'SACE ID requerido'),
  deviceType: z.enum(['PC', 'MONITOR', 'ROUTER', 'SWITCH', 'PRINTER', 'PROJECTOR', 'AP', 'NAS', 'OTHER']),
  status: z.enum(['OK', 'ISSUE', 'MAINTENANCE', 'RETIRED']),
  brand: z.string().optional(),
  model: z.string().optional(),
  serialNumber: z.string().optional(),
  room: z.string().optional(),
  building: z.string().optional(),
  owner: z.string().optional(),
  tags: z.array(z.string()).optional(),
  notes: z.string().optional(),
  specs: z.any().optional(),  // Validado por validateAssetSpecs
  network: z.object({
    ip: z.string().optional(),
    mac: z.string().optional(),
    hostname: z.string().optional(),
    vlan: z.string().optional(),
    subnet: z.string().optional(),
    gateway: z.string().optional(),
    dns: z.array(z.string()).optional(),
  }).optional(),
  openIncidentsCount: z.number().min(0),
  qrPath: z.string().optional(),
  createdBy: z.string(),
  updatedBy: z.string(),
});

// Schema para crear incidencia
export const CreateAssetIncidentSchema = z.object({
  assetId: z.string().min(1),
  title: z.string().min(3, 'Título mínimo 3 caracteres'),
  description: z.string().min(10, 'Descripción mínima 10 caracteres'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
  reportedBy: z.string(),
});

// Schema para comentarios
export const AssetIncidentCommentSchema = z.object({
  incidentId: z.string(),
  text: z.string().min(1),
  createdBy: z.string(),
});
```

### Validación de Especificaciones por Tipo

```typescript
function validateAssetSpecs(
  deviceType: DeviceType, 
  specs: any
): { success: boolean; error?: any }
```

---

## 📊 Estadísticas

### Estadísticas de Assets

```typescript
interface AssetsStats {
  total: number;                             // Total de activos
  byDeviceType: Record<DeviceType, number>;  // Por tipo de dispositivo
  byStatus: Record<AssetStatus, number>;     // Por estado
  byRoom: Record<string, number>;            // Por aula
}

// Ejemplo de respuesta:
{
  total: 150,
  byDeviceType: {
    PC: 50,
    MONITOR: 45,
    ROUTER: 10,
    SWITCH: 15,
    PRINTER: 12,
    PROJECTOR: 8,
    AP: 5,
    NAS: 3,
    OTHER: 2
  },
  byStatus: {
    OK: 120,
    ISSUE: 15,
    MAINTENANCE: 10,
    RETIRED: 5
  },
  byRoom: {
    "aula": 30,
    "A14": 25,
    "Laboratori": 20,
    // ...
  }
}
```

### Estadísticas de Incidencias

```typescript
interface IncidentsStats {
  total: number;                                    // Total de incidencias
  byState: Record<AssetIncidentState, number>;      // Por estado
  byPriority: Record<AssetIncidentPriority, number>; // Por prioridad
  openCount: number;                                // Incidencias abiertas
  resolvedCount: number;                            // Incidencias resueltas
}

// Ejemplo de respuesta:
{
  total: 75,
  byState: {
    OPEN: 25,
    IN_PROGRESS: 15,
    RESOLVED: 30,
    CLOSED: 5
  },
  byPriority: {
    LOW: 20,
    MEDIUM: 30,
    HIGH: 20,
    URGENT: 5
  },
  openCount: 40,
  resolvedCount: 30
}
```

---

## 👥 Permisos por Rol

| Funcionalidad | Student | Intern | Teacher | Admin |
|---------------|---------|--------|---------|-------|
| **Ver dispositivos** | ✅ | ✅ | ✅ | ✅ |
| **Crear dispositivo** | ❌ | ✅ | ✅ | ✅ |
| **Editar dispositivo** | ❌ | ✅ | ✅ | ✅ |
| **Eliminar dispositivo** | ❌ | ❌ | ❌ | ✅ |
| **Ver incidencias** | ✅ | ✅ | ✅ | ✅ |
| **Crear incidencia** | ✅ | ✅ | ✅ | ✅ |
| **Editar incidencia propia** | ✅ | ✅ | ✅ | ✅ |
| **Editar incidencia de otros** | ❌ | ❌ | ✅ | ✅ |
| **Asignar técnico** | ❌ | ❌ | ✅ | ✅ |
| **Resolver incidencia** | ❌ | ❌ | ✅ | ✅ |
| **Eliminar incidencia** | ❌ | ❌ | ❌ | ✅ |
| **Ver logs** | ❌ | ❌ | ✅ | ✅ |
| **Ver estadísticas** | ❌ | ❌ | ✅ | ✅ |

---

## 🔄 Flujos de Trabajo

### 1. Flujo de Creación de Dispositivo

```
1. Usuario con rol intern/teacher/admin abre formulario
2. Selecciona tipo de dispositivo (deviceType)
3. Completa campos obligatorios:
   - saceId (único)
   - status (OK por defecto)
4. Completa especificaciones según tipo
5. Opcionalmente añade configuración de red
6. Sistema valida datos con Zod
7. Sistema crea documento en Firestore
8. Sistema registra acción en logs
9. Sistema muestra confirmación
```

### 2. Flujo de Creación de Incidencia

```
1. Cualquier usuario autenticado puede crear
2. Selecciona dispositivo (assetId)
3. Completa:
   - Título
   - Descripción
   - Prioridad
4. Sistema crea incidencia con estado OPEN
5. Sistema incrementa openIncidentsCount del asset
6. Sistema registra acción en logs
7. Sistema notifica (opcional)
```

### 3. Flujo de Resolución de Incidencia

```
1. Técnico (teacher/admin) abre incidencia
2. Opcionalmente se asigna a sí mismo
3. Estado cambia a IN_PROGRESS
4. Añade comentarios durante el proceso
5. Al resolver:
   - Escribe solución en campo resolution
   - Cambia estado a RESOLVED
   - Sistema registra resolvedAt y resolvedBy
   - Sistema decrementa openIncidentsCount
6. Opcionalmente cierra (CLOSED)
```

### 4. Flujo de Actualización de Estado

```
1. Usuario con permisos edita dispositivo
2. Cambia campo status
3. Sistema registra:
   - Acción ASSET_STATUS_CHANGE
   - Payload con before/after
4. Sistema actualiza updatedAt y updatedBy
```

---

## 🏗️ Implementación en Android

### 1. Modelos de Datos (Kotlin)

```kotlin
// DeviceType enum
enum class DeviceType {
    PC, MONITOR, ROUTER, SWITCH, PRINTER, PROJECTOR, AP, NAS, OTHER
}

// AssetStatus enum
enum class AssetStatus {
    OK, ISSUE, MAINTENANCE, RETIRED
}

// Asset data class
data class Asset(
    val id: String = "",
    val saceId: String = "",
    val deviceType: DeviceType = DeviceType.OTHER,
    val brand: String? = null,
    val model: String? = null,
    val serialNumber: String? = null,
    val room: String? = null,
    val building: String? = null,
    val owner: String? = null,
    val status: AssetStatus = AssetStatus.OK,
    val tags: List<String>? = null,
    val notes: String? = null,
    val specs: Map<String, Any>? = null,
    val network: NetworkConfig? = null,
    val openIncidentsCount: Int = 0,
    val qrPath: String? = null,
    val createdAt: Timestamp? = null,
    val updatedAt: Timestamp? = null,
    val createdBy: String = "",
    val updatedBy: String = ""
)

// NetworkConfig data class
data class NetworkConfig(
    val ip: String? = null,
    val mac: String? = null,
    val hostname: String? = null,
    val vlan: String? = null,
    val subnet: String? = null,
    val gateway: String? = null,
    val dns: List<String>? = null
)

// AssetIncident data class
data class AssetIncident(
    val id: String = "",
    val assetId: String = "",
    val title: String = "",
    val description: String = "",
    val state: AssetIncidentState = AssetIncidentState.OPEN,
    val priority: AssetIncidentPriority = AssetIncidentPriority.MEDIUM,
    val reportedBy: String = "",
    val assignedTo: String? = null,
    val resolution: String? = null,
    val resolvedAt: Timestamp? = null,
    val resolvedBy: String? = null,
    val commentsCount: Int = 0,
    val createdAt: Timestamp? = null,
    val updatedAt: Timestamp? = null
)

// Estados y prioridades
enum class AssetIncidentState {
    OPEN, IN_PROGRESS, RESOLVED, CLOSED
}

enum class AssetIncidentPriority {
    LOW, MEDIUM, HIGH, URGENT
}
```

### 2. Repositorio Firestore (Kotlin)

```kotlin
class AssetsRepository {
    private val db = FirebaseFirestore.getInstance()
    private val assetsCollection = db.collection("assets")
    private val incidentsCollection = db.collection("asset_incidents")
    
    // Listar activos
    fun listAssets(
        deviceTypes: List<DeviceType>? = null,
        status: AssetStatus? = null,
        room: String? = null,
        callback: (List<Asset>) -> Unit
    ) {
        var query: Query = assetsCollection.orderBy("updatedAt", Query.Direction.DESCENDING)
        
        // Filtros
        deviceTypes?.let {
            if (it.size == 1) {
                query = query.whereEqualTo("deviceType", it[0].name)
            } else if (it.isNotEmpty()) {
                query = query.whereIn("deviceType", it.map { dt -> dt.name })
            }
        }
        
        status?.let {
            query = query.whereEqualTo("status", it.name)
        }
        
        room?.let {
            query = query.whereEqualTo("room", it)
        }
        
        query.get()
            .addOnSuccessListener { documents ->
                val assets = documents.mapNotNull { doc ->
                    doc.toObject(Asset::class.java).copy(id = doc.id)
                }
                callback(assets)
            }
            .addOnFailureListener { e ->
                Log.e("AssetsRepo", "Error listing assets", e)
                callback(emptyList())
            }
    }
    
    // Obtener un activo
    fun getAsset(assetId: String, callback: (Asset?) -> Unit) {
        assetsCollection.document(assetId).get()
            .addOnSuccessListener { document ->
                val asset = document.toObject(Asset::class.java)?.copy(id = document.id)
                callback(asset)
            }
            .addOnFailureListener { e ->
                Log.e("AssetsRepo", "Error getting asset", e)
                callback(null)
            }
    }
    
    // Crear activo
    fun createAsset(asset: Asset, currentUserId: String, callback: (Boolean, String?) -> Unit) {
        val now = FieldValue.serverTimestamp()
        val assetData = asset.copy(
            createdAt = now as Timestamp,
            updatedAt = now,
            createdBy = currentUserId,
            updatedBy = currentUserId,
            openIncidentsCount = 0
        )
        
        assetsCollection.add(assetData)
            .addOnSuccessListener { docRef ->
                callback(true, docRef.id)
            }
            .addOnFailureListener { e ->
                Log.e("AssetsRepo", "Error creating asset", e)
                callback(false, null)
            }
    }
    
    // Actualizar activo
    fun updateAsset(assetId: String, updates: Map<String, Any>, currentUserId: String, callback: (Boolean) -> Unit) {
        val updateData = updates.toMutableMap()
        updateData["updatedAt"] = FieldValue.serverTimestamp()
        updateData["updatedBy"] = currentUserId
        
        assetsCollection.document(assetId).update(updateData)
            .addOnSuccessListener {
                callback(true)
            }
            .addOnFailureListener { e ->
                Log.e("AssetsRepo", "Error updating asset", e)
                callback(false)
            }
    }
    
    // Crear incidencia
    fun createIncident(incident: AssetIncident, currentUserId: String, callback: (Boolean, String?) -> Unit) {
        val now = FieldValue.serverTimestamp()
        val incidentData = incident.copy(
            reportedBy = currentUserId,
            state = AssetIncidentState.OPEN,
            commentsCount = 0,
            createdAt = now as Timestamp,
            updatedAt = now
        )
        
        incidentsCollection.add(incidentData)
            .addOnSuccessListener { docRef ->
                // Incrementar contador
                assetsCollection.document(incident.assetId)
                    .update("openIncidentsCount", FieldValue.increment(1))
                callback(true, docRef.id)
            }
            .addOnFailureListener { e ->
                Log.e("AssetsRepo", "Error creating incident", e)
                callback(false, null)
            }
    }
    
    // Listar incidencias de un activo
    fun getIncidentsByAsset(assetId: String, includeResolved: Boolean = false, callback: (List<AssetIncident>) -> Unit) {
        var query: Query = incidentsCollection
            .whereEqualTo("assetId", assetId)
            .orderBy("priority", Query.Direction.DESCENDING)
        
        if (!includeResolved) {
            query = query.whereIn("state", listOf("OPEN", "IN_PROGRESS"))
        }
        
        query.get()
            .addOnSuccessListener { documents ->
                val incidents = documents.mapNotNull { doc ->
                    doc.toObject(AssetIncident::class.java).copy(id = doc.id)
                }
                callback(incidents)
            }
            .addOnFailureListener { e ->
                Log.e("AssetsRepo", "Error listing incidents", e)
                callback(emptyList())
            }
    }
}
```

### 3. UI Considerations

#### Lista de Dispositivos
- RecyclerView con cards
- Filtros por tipo de dispositivo (chips)
- Búsqueda por SACE ID, marca, modelo
- Indicador de incidencias abiertas (badge)
- Estados con colores distintivos

#### Detalle de Dispositivo
- Tabs: Información, Especificaciones, Red, Incidencias, Historial
- Botón "Editar" visible solo para intern/teacher/admin
- Botón "Crear Incidencia" para todos
- Lista de incidencias con filtros

#### Formulario de Dispositivo
- Selector de tipo de dispositivo
- Campos dinámicos según tipo (specs)
- Validación en tiempo real
- Autocompletado para aulas

#### Gestión de Incidencias
- Crear incidencia: título, descripción, prioridad
- Ver detalles con comentarios
- Asignar a técnico (solo teacher/admin)
- Resolver con texto de resolución
- Añadir comentarios

---

## 📱 Ejemplo de Pantallas Android

### 1. Lista de Dispositivos

```
┌─────────────────────────────────┐
│ 🔍 Buscar por SACE, marca...    │
├─────────────────────────────────┤
│ [Monitor] [Router] [Switch] ... │
├─────────────────────────────────┤
│ ┌─────────────────────────────┐ │
│ │ 🖥️ Monitor HP 24"           │ │
│ │ SACE: 212334231              │ │
│ │ Aula: A14                    │ │
│ │ Estado: ✅ OK    ⚠️ 2 inc.  │ │
│ └─────────────────────────────┘ │
│ ┌─────────────────────────────┐ │
│ │ 🌐 Router Cisco             │ │
│ │ SACE: 212334232              │ │
│ │ Aula: aula                   │ │
│ │ Estado: 🔧 MAINTENANCE       │ │
│ └─────────────────────────────┘ │
└─────────────────────────────────┘
```

### 2. Detalle de Dispositivo

```
┌─────────────────────────────────┐
│ ← Monitor HP 24"          [✏️]  │
├─────────────────────────────────┤
│ [Info] [Specs] [Red] [Inc] [Log]│
├─────────────────────────────────┤
│ SACE ID: 212334231              │
│ Marca: HP                        │
│ Modelo: EliteDisplay E243        │
│ Ubicación: Aula A14              │
│ Estado: ✅ OK                    │
│                                  │
│ Especificaciones:                │
│ • Tamaño: 24 pulgadas            │
│ • Resolución: 1920x1080          │
│ • Entradas: HDMI, DisplayPort    │
│ • Tasa refresco: 60Hz            │
│                                  │
│ ┌─────────────────────────────┐ │
│ │ 📋 Crear Incidencia         │ │
│ └─────────────────────────────┘ │
└─────────────────────────────────┘
```

### 3. Formulario de Incidencia

```
┌─────────────────────────────────┐
│ ← Nueva Incidencia              │
├─────────────────────────────────┤
│ Dispositivo:                     │
│ Monitor HP 24" (212334231)       │
│                                  │
│ Título: *                        │
│ ┌─────────────────────────────┐ │
│ │ Pantalla parpadeando        │ │
│ └─────────────────────────────┘ │
│                                  │
│ Descripción: *                   │
│ ┌─────────────────────────────┐ │
│ │ La pantalla parpadea        │ │
│ │ constantemente cuando...    │ │
│ │                             │ │
│ └─────────────────────────────┘ │
│                                  │
│ Prioridad:                       │
│ ○ BAJA  ● MEDIA  ○ ALTA  ○ URG. │
│                                  │
│ ┌─────────────────────────────┐ │
│ │ 📸 Añadir Foto              │ │
│ └─────────────────────────────┘ │
│                                  │
│ [Cancelar]           [Crear]     │
└─────────────────────────────────┘
```

---

## 🎯 Checklist de Implementación

### Fase 1: Modelos y Estructura
- [ ] Crear enums (DeviceType, AssetStatus, etc.)
- [ ] Crear data classes (Asset, AssetIncident, etc.)
- [ ] Configurar Firestore collections

### Fase 2: Repositorio
- [ ] Implementar AssetsRepository
- [ ] Funciones CRUD para assets
- [ ] Funciones CRUD para incidents
- [ ] Manejo de errores

### Fase 3: UI - Lista
- [ ] RecyclerView de dispositivos
- [ ] ViewHolder con estados
- [ ] Filtros por tipo
- [ ] Búsqueda
- [ ] Pull to refresh

### Fase 4: UI - Detalle
- [ ] Activity/Fragment de detalle
- [ ] Tabs para secciones
- [ ] Vista de especificaciones
- [ ] Lista de incidencias
- [ ] Historial de acciones

### Fase 5: UI - Formularios
- [ ] Formulario crear/editar dispositivo
- [ ] Campos dinámicos según tipo
- [ ] Validación
- [ ] Formulario de incidencias

### Fase 6: Incidencias
- [ ] Lista de incidencias
- [ ] Detalle de incidencia
- [ ] Comentarios
- [ ] Asignación de técnicos
- [ ] Resolución

### Fase 7: Permisos
- [ ] Validar roles (student/intern/teacher/admin)
- [ ] Mostrar/ocultar botones según rol
- [ ] Validar permisos antes de acciones

### Fase 8: Testing
- [ ] Pruebas de lectura
- [ ] Pruebas de creación
- [ ] Pruebas de actualización
- [ ] Pruebas de incidencias
- [ ] Pruebas de permisos

---

## 📚 Recursos Adicionales

### Archivos de Referencia Web

- `src/shared/types.ts` - Definiciones de tipos completas
- `src/services/assets.ts` - Servicio principal de assets
- `src/services/assetIncidents.ts` - Servicio de incidencias
- `src/services/assetActionsLog.ts` - Servicio de logs
- `src/schemas/assetSchemas.ts` - Esquemas de validación Zod
- `src/modules/assets/pages/AssetsListPage.tsx` - UI lista
- `src/modules/assets/pages/AssetDetailPage.tsx` - UI detalle
- `src/modules/assets/components/AssetFormDialog.tsx` - Formulario
- `firestore.rules` (líneas 216-309) - Reglas de seguridad

### Notas Importantes

1. **SACE ID debe ser único**: Validar antes de crear
2. **deviceType no se puede cambiar**: Solo en creación
3. **openIncidentsCount es automático**: No modificar manualmente
4. **Logs son automáticos**: Registrados en operaciones
5. **Estado RESOLVED decrementa contador**: Automático
6. **Comentarios son inmutables**: No se pueden editar/eliminar
7. **Admin tiene control total**: Única eliminación

---

## ✨ Resumen Final

El sistema de Assets proporciona:

✅ **Gestión completa de 9 tipos de dispositivos**
✅ **Sistema robusto de incidencias con estados y prioridades**
✅ **Trazabilidad completa con logs de auditoria**
✅ **Validación de datos con Zod**
✅ **Estadísticas detalladas**
✅ **Permisos granulares por rol**
✅ **Reglas de seguridad Firestore estrictas**
✅ **Comentarios en incidencias**
✅ **Asignación de técnicos**
✅ **Configuración de red opcional**
✅ **Tags personalizables**
✅ **Búsqueda y filtrado avanzado**

---

**Fecha de creación:** 9 de noviembre de 2025  
**Versión:** 1.0  
**Autor:** Sistema de Inventari INS La Ferreria
