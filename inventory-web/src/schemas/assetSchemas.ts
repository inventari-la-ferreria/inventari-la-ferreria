import { z } from 'zod';
import type { DeviceType } from '../shared/types';

// ============================================================================
// ENUMS Y SCHEMAS BASE
// ============================================================================

export const DeviceTypeSchema = z.enum([
  'PC',
  'MONITOR',
  'ROUTER',
  'SWITCH',
  'PRINTER',
  'PROJECTOR',
  'AP',
  'NAS',
  'OTHER',
]);

export const AssetStatusSchema = z.enum(['OK', 'ISSUE', 'MAINTENANCE', 'RETIRED']);

export const AssetIncidentStateSchema = z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']);

export const AssetIncidentPrioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);

// ============================================================================
// SCHEMAS DE ESPECIFICACIONES POR TIPO DE DISPOSITIVO
// ============================================================================

/**
 * Schema per a especificacions de PC
 */
export const PcSpecsSchema = z.object({
  cpu: z.string().min(1, 'CPU és obligatori'),
  ramGB: z.number().positive('RAM ha de ser positiva'),
  storage: z.array(z.string()).min(1, 'Almenys un dispositiu d\'emmagatzematge'),
  gpu: z.string().optional().nullable(),
  osVersion: z.string().optional().nullable(),
});

/**
 * Schema per a especificacions de Monitor
 */
export const MonitorSpecsSchema = z.object({
  sizeInches: z.number().positive('Mida ha de ser positiva'),
  resolution: z.string().min(1, 'Resolució és obligatòria'),
  inputs: z.array(z.string()).min(1, 'Almenys una entrada és obligatòria'),
  refreshRate: z.number().positive().optional(),
  panelType: z.string().optional().nullable(),
  linkedPcId: z.string().optional().nullable(), // ID del PC vinculat
});

/**
 * Schema per a especificacions de Router
 */
export const RouterSpecsSchema = z.object({
  ports: z.number().int().positive('Nombre de ports ha de ser positiu'),
  vlan: z.boolean(),
  managed: z.boolean(),
  firmware: z.string().optional().nullable(),
  maxSpeed: z.string().optional().nullable(),
});

/**
 * Schema per a especificacions de Switch
 */
export const SwitchSpecsSchema = z.object({
  ports: z.number().int().positive('Nombre de ports ha de ser positiu'),
  vlan: z.boolean(),
  managed: z.boolean(),
  poe: z.boolean().optional(),
  firmware: z.string().optional().nullable(),
  maxSpeed: z.string().optional().nullable(),
});

/**
 * Schema per a especificacions d'Impressora
 */
export const PrinterSpecsSchema = z.object({
  technology: z.string().min(1, 'Tecnologia és obligatòria'),
  color: z.boolean(),
  counter: z.number().int().nonnegative().optional(),
  toner: z.string().optional().nullable(),
  scanner: z.boolean().optional(),
});

/**
 * Schema per a especificacions de Projector
 */
export const ProjectorSpecsSchema = z.object({
  brightness: z.number().positive('Lluentor ha de ser positiva'),
  resolution: z.string().min(1, 'Resolució és obligatòria'),
  lampHours: z.number().int().nonnegative().optional(),
  lampMaxHours: z.number().int().positive().optional(),
  inputs: z.array(z.string()).min(1, 'Almenys una entrada és obligatòria'),
});

/**
 * Schema per a especificacions de Punt d'Accés (AP)
 */
export const ApSpecsSchema = z.object({
  standard: z.string().min(1, 'Estàndard WiFi és obligatori'),
  bands: z.array(z.string()).min(1, 'Almenys una banda és obligatòria'),
  maxDevices: z.number().int().positive().optional(),
  poe: z.boolean(),
  firmware: z.string().optional().nullable(),
});

/**
 * Schema per a especificacions de NAS
 */
export const NasSpecsSchema = z.object({
  capacityTotalGB: z.number().positive('Capacitat total ha de ser positiva'),
  capacityUsedGB: z.number().nonnegative().optional(),
  raid: z.string().optional().nullable(),
  disks: z.number().int().positive().optional(),
  firmware: z.string().optional().nullable(),
});

/**
 * Schema per a altres dispositius
 */
export const OtherSpecsSchema = z.object({
  description: z.string().min(1, 'Descripció és obligatòria'),
}).catchall(z.any()); // Permet camps personalitzats

// ============================================================================
// SCHEMA DE CONFIGURACIÓ DE XARXA
// ============================================================================

export const NetworkConfigSchema = z.object({
  ip: z.string().regex(/^(\d{1,3}\.){3}\d{1,3}$/, 'Format IP invàlid').optional().or(z.literal('')),
  mac: z.string().regex(/^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/, 'Format MAC invàlid').optional().or(z.literal('')),
  hostname: z.string().optional().nullable(),
  vlan: z.string().optional().nullable(),
  subnet: z.string().optional().nullable(),
  gateway: z.string().regex(/^(\d{1,3}\.){3}\d{1,3}$/, 'Format gateway invàlid').optional().or(z.literal('')),
  dns: z.array(z.string()).optional(),
}).optional();

// ============================================================================
// SCHEMA BASE D'ACTIU (sense specs)
// ============================================================================

const BaseAssetSchema = z.object({
  saceId: z.string().min(1, 'Identificador SACE és obligatori'),
  deviceType: DeviceTypeSchema,
  
  // Dades bàsiques
  brand: z.string().optional().nullable(),
  model: z.string().optional().nullable(),
  serialNumber: z.string().optional().nullable(),
  
  // Ubicació
  room: z.string().optional().nullable(),
  building: z.string().optional().nullable(),
  owner: z.string().optional().nullable(),
  
  // Estat i metadades
  status: AssetStatusSchema,
  tags: z.array(z.string()).optional(),
  notes: z.string().optional().nullable(),
  
  // Configuració de xarxa
  network: NetworkConfigSchema,
});

// ============================================================================
// SCHEMAS D'ACTIU AMB VALIDACIÓ CONDICIONAL PER TIPUS
// ============================================================================

/**
 * Schema per a PC amb especificacions obligatòries
 */
export const PcAssetSchema = BaseAssetSchema.extend({
  deviceType: z.literal('PC'),
  specs: PcSpecsSchema,
});

/**
 * Schema per a Monitor amb especificacions obligatòries
 */
export const MonitorAssetSchema = BaseAssetSchema.extend({
  deviceType: z.literal('MONITOR'),
  specs: MonitorSpecsSchema,
});

/**
 * Schema per a Router amb especificacions obligatòries
 */
export const RouterAssetSchema = BaseAssetSchema.extend({
  deviceType: z.literal('ROUTER'),
  specs: RouterSpecsSchema,
});

/**
 * Schema per a Switch amb especificacions obligatòries
 */
export const SwitchAssetSchema = BaseAssetSchema.extend({
  deviceType: z.literal('SWITCH'),
  specs: SwitchSpecsSchema,
});

/**
 * Schema per a Impressora amb especificacions obligatòries
 */
export const PrinterAssetSchema = BaseAssetSchema.extend({
  deviceType: z.literal('PRINTER'),
  specs: PrinterSpecsSchema,
});

/**
 * Schema per a Projector amb especificacions obligatòries
 */
export const ProjectorAssetSchema = BaseAssetSchema.extend({
  deviceType: z.literal('PROJECTOR'),
  specs: ProjectorSpecsSchema,
});

/**
 * Schema per a Punt d'Accés amb especificacions obligatòries
 */
export const ApAssetSchema = BaseAssetSchema.extend({
  deviceType: z.literal('AP'),
  specs: ApSpecsSchema,
});

/**
 * Schema per a NAS amb especificacions obligatòries
 */
export const NasAssetSchema = BaseAssetSchema.extend({
  deviceType: z.literal('NAS'),
  specs: NasSpecsSchema,
});

/**
 * Schema per a altres dispositius amb especificacions obligatòries
 */
export const OtherAssetSchema = BaseAssetSchema.extend({
  deviceType: z.literal('OTHER'),
  specs: OtherSpecsSchema,
});

/**
 * Schema discriminat per tipus de dispositiu
 * Valida automàticament les especificacions segons el deviceType
 */
export const AssetSchema = z.discriminatedUnion('deviceType', [
  PcAssetSchema,
  MonitorAssetSchema,
  RouterAssetSchema,
  SwitchAssetSchema,
  PrinterAssetSchema,
  ProjectorAssetSchema,
  ApAssetSchema,
  NasAssetSchema,
  OtherAssetSchema,
]);

// ============================================================================
// SCHEMA PER A CREAR/ACTUALITZAR ACTIUS (sense camps auto-generats)
// ============================================================================

/**
 * Schema per a crear un nou actiu (sense id, timestamps, createdBy, etc.)
 * Nota: Aquest schema simplement valida que les dades coincideixen amb AssetSchema
 */
export const CreateAssetSchema = AssetSchema;

/**
 * Schema per a actualitzar un actiu existent (tots els camps opcionals menys deviceType)
 */
export const UpdateAssetSchema = BaseAssetSchema.partial().extend({
  specs: z.any().optional(), // Les specs es validen després segons deviceType
});

// ============================================================================
// SCHEMA D'INCIDÈNCIA D'ACTIU
// ============================================================================

export const AssetIncidentSchema = z.object({
  assetId: z.string().min(1, 'Asset ID és obligatori'),
  
  title: z.string().min(3, 'Títol ha de tenir almenys 3 caràcters'),
  description: z.string().min(3, 'Descripció ha de tenir almenys 3 caràcters'),
  state: AssetIncidentStateSchema,
  priority: AssetIncidentPrioritySchema,
  
  reportedBy: z.string().min(1, 'Reporter és obligatori'),
  assignedTo: z.string().optional().nullable(),
  
  resolution: z.string().optional().nullable(),
  resolvedAt: z.date().optional().nullable(),
  resolvedBy: z.string().optional().nullable(),
  
  commentsCount: z.number().int().nonnegative().optional().default(0),
});

/**
 * Schema per a crear una nova incidència
 */
export const CreateAssetIncidentSchema = AssetIncidentSchema.omit({
  resolvedAt: true,
  resolvedBy: true,
  commentsCount: true,
}).extend({
  state: z.literal('OPEN').optional().default('OPEN'),
});

/**
 * Schema per a actualitzar una incidència
 */
export const UpdateAssetIncidentSchema = AssetIncidentSchema.partial();

// ============================================================================
// SCHEMA DE COMENTARI D'INCIDÈNCIA
// ============================================================================

export const AssetIncidentCommentSchema = z.object({
  incidentId: z.string().min(1, 'Incident ID és obligatori'),
  text: z.string().min(1, 'Text del comentari és obligatori'),
  createdBy: z.string().min(1, 'Autor és obligatori'),
});

// ============================================================================
// HELPERS DE VALIDACIÓ
// ============================================================================

/**
 * Obté el schema d'especificacions per un tipus de dispositiu
 */
export function getSpecsSchemaForDeviceType(deviceType: DeviceType) {
  switch (deviceType) {
    case 'PC':
      return PcSpecsSchema;
    case 'MONITOR':
      return MonitorSpecsSchema;
    case 'ROUTER':
      return RouterSpecsSchema;
    case 'SWITCH':
      return SwitchSpecsSchema;
    case 'PRINTER':
      return PrinterSpecsSchema;
    case 'PROJECTOR':
      return ProjectorSpecsSchema;
    case 'AP':
      return ApSpecsSchema;
    case 'NAS':
      return NasSpecsSchema;
    case 'OTHER':
      return OtherSpecsSchema;
    default:
      return z.object({});
  }
}

/**
 * Valida un actiu retornant errors si n'hi ha
 */
export function validateAsset(data: unknown) {
  return AssetSchema.safeParse(data);
}

/**
 * Valida les especificacions d'un actiu segons el seu tipus
 */
export function validateAssetSpecs(deviceType: DeviceType, specs: unknown) {
  const schema = getSpecsSchemaForDeviceType(deviceType);
  return schema.safeParse(specs);
}
