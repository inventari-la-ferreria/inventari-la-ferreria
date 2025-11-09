import { collection, getDocs, query } from 'firebase/firestore';
import { db } from '../app/firebase';

export async function exportDatabase() {
  try {
    // Recopilar todos los datos
    const data: Record<string, any> = {};

    // Exportar PCs y sus incidencias
    const pcsRef = collection(db, 'pcs');
    const pcsSnapshot = await getDocs(query(pcsRef));
    const pcs: Record<string, any> = {};
    
    for (const doc of pcsSnapshot.docs) {
      // doc.data() puede tener estructura variada; usar any para operación de export
      const pc: any = { id: doc.id, ...(doc.data() as any) };
      // Obtener incidencias de este PC
      const incidentsRef = collection(db, `pcs/${doc.id}/incidents`);
      const incidentsSnapshot = await getDocs(query(incidentsRef));
      pc.incidents = incidentsSnapshot.docs.map(inc => ({ id: inc.id, ...(inc.data() as any) }));
      pcs[doc.id] = pc;
    }
    data.pcs = pcs;

    // Exportar componentes
    const componentsRef = collection(db, 'components');
    const componentsSnapshot = await getDocs(query(componentsRef));
    const components: Record<string, any> = {};
    for (const doc of componentsSnapshot.docs) {
      components[doc.id] = { id: doc.id, ...doc.data() };
    }
    data.components = components;

    // Exportar accesorios
    const accessoriesRef = collection(db, 'accessories');
    const accessoriesSnapshot = await getDocs(query(accessoriesRef));
    const accessories: Record<string, any> = {};
    for (const doc of accessoriesSnapshot.docs) {
      accessories[doc.id] = { id: doc.id, ...doc.data() };
    }
    data.accessories = accessories;

    // Exportar registres d'accions
    const logsRef = collection(db, 'actions_log');
    const logsSnapshot = await getDocs(query(logsRef));
    const logs: Record<string, any> = {};
    for (const doc of logsSnapshot.docs) {
      logs[doc.id] = { id: doc.id, ...doc.data() };
    }
    data.actions_log = logs;

    // Convertir dates a format ISO per a millor compatibilitat
    const stringifyWithDates = (obj: any): string => {
      return JSON.stringify(obj, (_key, value) => {
        if (value && typeof value === 'object' && value.constructor.name === 'Timestamp') {
          return value.toDate().toISOString();
        }
        return value;
      }, 2);
    };

    // Crear el blob i descarregar
    const jsonString = stringifyWithDates(data);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;

    // Nom del fitxer amb data
    const date = new Date().toISOString().split('T')[0];
    link.download = `inventario_backup_${date}.json`;
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    return true;
  } catch (error) {
    console.error('Error exportando la base de datos:', error);
    throw error;
  }
}