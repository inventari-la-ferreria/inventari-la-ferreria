/**
 * Script para migrar TAGs de PCs al formato PC-XXXXX (5 dígitos)
 * Convierte: PC-010 → PC-00010, PC-3 → PC-00003, etc.
 */

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, updateDoc } from 'firebase/firestore';

// Configuración de Firebase (usar las mismas credenciales que tu app)
const firebaseConfig = {
  apiKey: "AIzaSyAjbIWBSgQzvvPeHX4KsT7tVfqRQUC1kMc",
  authDomain: "inventari-ies-la-ferreria.firebaseapp.com",
  projectId: "inventari-ies-la-ferreria",
  storageBucket: "inventari-ies-la-ferreria.firebasestorage.app",
  messagingSenderId: "638326714059",
  appId: "1:638326714059:web:74e12d40b7ba04beb9c8a2"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

(async function migratePCTags() {
  try {
    console.log('🔄 Iniciando migración de TAGs de PCs...\n');

    const pcsRef = collection(db, 'pcs');
    const snapshot = await getDocs(pcsRef);

    let migratedCount = 0;
    let skippedCount = 0;
    let errorCount = 0;

    for (const pcDoc of snapshot.docs) {
      const data = pcDoc.data();
      const oldTag = data.tag || '';

      // Verificar si el TAG sigue el formato PC-XXX (sin 5 dígitos)
      const match = oldTag.match(/^PC-(\d+)$/i);
      
      if (match) {
        const number = parseInt(match[1], 10);
        const newTag = `PC-${String(number).padStart(5, '0')}`;

        // Solo actualizar si el TAG cambió
        if (oldTag !== newTag) {
          try {
            await updateDoc(doc(db, 'pcs', pcDoc.id), {
              tag: newTag
            });
            console.log(`✅ Migrado: ${oldTag} → ${newTag} (ID: ${pcDoc.id})`);
            migratedCount++;
          } catch (error) {
            console.error(`❌ Error migrando ${oldTag}:`, error.message);
            errorCount++;
          }
        } else {
          console.log(`⏭️  Ya tiene formato correcto: ${oldTag}`);
          skippedCount++;
        }
      } else {
        console.log(`⚠️  TAG no coincide con patrón PC-XXX: "${oldTag}" (ID: ${pcDoc.id})`);
        skippedCount++;
      }
    }

    console.log('\n📊 Resumen de migración:');
    console.log(`   ✅ Migrados: ${migratedCount}`);
    console.log(`   ⏭️  Omitidos: ${skippedCount}`);
    console.log(`   ❌ Errores: ${errorCount}`);
    console.log(`   📦 Total PCs: ${snapshot.docs.length}`);

  } catch (error) {
    console.error('❌ Error general en la migración:', error);
  +    process.exit(1);
  }
  
  console.log('\n✅ Migración completada');
  process.exit(0);
})();
