/**
 * Tipos para el sistema de gestión de aulas
 */

export interface Classroom {
  id: string;
  name: string;                    // Nombre del aula (ej: "Aula 101", "Lab Informática A")
  building: string;                // Edificio (A, B, C)
  floor: string;                   // Piso (0, 1, 2, 3)
  capacity: number;                // Capacidad de estudiantes
  type: ClassroomType;             // Tipo de aula
  hasProjector: boolean;           // Tiene proyector
  hasSmartBoard: boolean;          // Tiene pizarra digital
  description?: string;            // Descripción opcional
  assignedPCs: string[];           // IDs de PCs asignados
  assignedAssets: string[];        // IDs de Assets asignados
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  updatedBy: string;
}

export type ClassroomType = 
  | 'STANDARD'          // Aula estándar
  | 'COMPUTER_LAB'      // Laboratorio de informática
  | 'SCIENCE_LAB'       // Laboratorio de ciencias
  | 'WORKSHOP'          // Taller
  | 'AUDITORIUM'        // Auditorio/Aula magna
  | 'LIBRARY'           // Biblioteca
  | 'MULTIMEDIA';       // Sala multimedia

export interface CreateClassroomData {
  name: string;
  building: string;
  floor: string;
  capacity: number;
  type: ClassroomType;
  hasProjector: boolean;
  hasSmartBoard: boolean;
  description?: string;
}

export interface UpdateClassroomData extends Partial<CreateClassroomData> {
  assignedPCs?: string[];
  assignedAssets?: string[];
}
