import { Timestamp } from 'firebase/firestore';
import type { Incident } from './types';

// Tipo para las fechas que vienen de Firestore
export interface FirestoreIncident extends Omit<Incident, 'createdAt' | 'updatedAt' | 'resolvedAt'> {
  createdAt: Timestamp;
  updatedAt: Timestamp;
  resolvedAt?: Timestamp;
}