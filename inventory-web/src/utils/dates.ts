import { Timestamp } from 'firebase/firestore';
import { isValid } from 'date-fns';

export const toDate = (timestamp: any): Date => {
  if (!timestamp) return new Date();

  let result: Date | undefined;

  // Firestore Timestamp
  if (timestamp && typeof timestamp.toDate === 'function') {
    result = timestamp.toDate();
  }
  // JS Date
  else if (timestamp instanceof Date) {
    result = timestamp;
  }
  // Number (ms)
  else if (typeof timestamp === 'number') {
    result = new Date(timestamp);
  }
  // Firestore plain object { seconds, nanoseconds }
  else if (timestamp && typeof timestamp === 'object' && 'seconds' in timestamp) {
    const seconds = Number((timestamp as any).seconds);
    const nanoseconds = Number((timestamp as any).nanoseconds) || 0;
    if (!Number.isNaN(seconds)) {
      result = new Timestamp(seconds, nanoseconds).toDate();
    }
  }

  // Fallback: try Date constructor
  if (!result) {
    try {
      result = new Date(timestamp);
    } catch (e) {
      console.error('Error al convertir timestamp:', e);
      result = new Date();
    }
  }

  // Guard against Invalid Date which breaks date-fns/format
  if (!isValid(result)) {
    return new Date();
  }

  return result;
};

