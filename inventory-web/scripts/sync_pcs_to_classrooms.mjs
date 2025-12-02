/**
 * Script de migración: Sincronizar PCs existentes con aulas
 * 
 * Este script busca todos los PCs que tienen una ubicación (location)
 * y actualiza el array assignedPCs de la aula correspondiente.
 */

import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Cargar credenciales
const serviceAccount = JSON.parse(
  readFileSync(join(__dirname, '..', 'inventari-ies-la-ferreria-d5d31fd2798b.json'), 'utf8')
);

// Inicializar Firebase Admin
initializeApp({
  credential: cert(serviceAccount),
});

const db = getFirestore();

async function syncPCsToClassrooms() {
  try {
    console.log('🚀 Iniciando sincronización de PCs con aulas...\n');

    // 1. Obtener todas las aulas
    const classroomsSnapshot = await db.collection('classrooms').get();
    const classroomsMap = new Map();
    
    classroomsSnapshot.forEach(doc => {
      const data = doc.data();
      classroomsMap.set(data.name, {
        id: doc.id,
        name: data.name,
        currentPCs: data.assignedPCs || []
      });
    });

    console.log(`📚 Encontradas ${classroomsMap.size} aulas\n`);

    // 2. Obtener todos los PCs con ubicación
    const pcsSnapshot = await db.collection('pcs').get();
    const pcsByClassroom = new Map();

    pcsSnapshot.forEach(doc => {
      const data = doc.data();
      if (data.location && data.location.trim() !== '') {
        if (!pcsByClassroom.has(data.location)) {
          pcsByClassroom.set(data.location, []);
        }
        pcsByClassroom.get(data.location).push({
          id: doc.id,
          tag: data.tag,
          location: data.location
        });
      }
    });

    console.log(`💻 Encontrados ${pcsSnapshot.size} PCs en total`);
    console.log(`📍 PCs con ubicación: ${Array.from(pcsByClassroom.values()).flat().length}\n`);

    // 3. Actualizar cada aula con sus PCs
    let updatedClassrooms = 0;
    let totalPCsAssigned = 0;

    for (const [classroomName, pcs] of pcsByClassroom.entries()) {
      const classroom = classroomsMap.get(classroomName);
      
      if (classroom) {
        // Obtener IDs de PCs que deben estar asignados
        const pcIds = pcs.map(pc => pc.id);
        
        // Filtrar duplicados
        const uniquePCIds = [...new Set([...classroom.currentPCs, ...pcIds])];
        
        // Actualizar aula si hay cambios
        if (uniquePCIds.length !== classroom.currentPCs.length || 
            !uniquePCIds.every(id => classroom.currentPCs.includes(id))) {
          
          await db.collection('classrooms').doc(classroom.id).update({
            assignedPCs: uniquePCIds,
            updatedAt: new Date()
          });

          console.log(`✅ ${classroomName}: ${uniquePCIds.length} PCs assignats`);
          pcs.forEach(pc => {
            console.log(`   - ${pc.tag}`);
          });
          console.log('');

          updatedClassrooms++;
          totalPCsAssigned += uniquePCIds.length;
        } else {
          console.log(`⏭️  ${classroomName}: Ja està sincronitzat (${uniquePCIds.length} PCs)`);
        }
      } else {
        console.log(`⚠️  Aula "${classroomName}" no trobada en la BD (${pcs.length} PCs assignats)`);
        pcs.forEach(pc => {
          console.log(`   - ${pc.tag}: ${pc.location}`);
        });
        console.log('');
      }
    }

    console.log('\n✨ Sincronització completada!');
    console.log(`📊 Resum:`);
    console.log(`   - Aules actualitzades: ${updatedClassrooms}`);
    console.log(`   - Total PCs assignats: ${totalPCsAssigned}`);

  } catch (error) {
    console.error('❌ Error en la sincronització:', error);
    throw error;
  }
}

// Ejecutar
syncPCsToClassrooms()
  .then(() => {
    console.log('\n✅ Script finalitzat correctament');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n❌ Error:', error);
    process.exit(1);
  });
