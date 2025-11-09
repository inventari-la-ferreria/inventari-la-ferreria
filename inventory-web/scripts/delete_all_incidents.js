// Script para borrar TODAS las incidencias de la base de datos
// ADVERTENCIA: Esto borrará permanentemente todas las incidencias
// Ejecutar con: node scripts/delete_all_incidents.js

import { initializeApp } from 'firebase/app';
import { getFirestore, collectionGroup, getDocs, deleteDoc } from 'firebase/firestore';

// Tu configuración de Firebase (cópiala de src/app/firebase.ts o .env)
const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function deleteAllIncidents() {
  try {
    console.log('🔍 Buscando todas las incidencias...');
    
    // Usar collectionGroup para buscar todas las subcolecciones 'incidents'
    const incidentsQuery = collectionGroup(db, 'incidents');
    const snapshot = await getDocs(incidentsQuery);
    
    console.log(`📊 Se encontraron ${snapshot.size} incidencias`);
    
    if (snapshot.size === 0) {
      console.log('✅ No hay incidencias para borrar');
      process.exit(0);
    }
    
    console.log('🗑️  Borrando incidencias...');
    
    let deleted = 0;
    const deletePromises = [];
    
    snapshot.forEach((doc) => {
      deletePromises.push(
        deleteDoc(doc.ref).then(() => {
          deleted++;
          if (deleted % 10 === 0) {
            console.log(`   Borradas ${deleted}/${snapshot.size} incidencias...`);
          }
        })
      );
    });
    
    await Promise.all(deletePromises);
    
    console.log(`✅ Se borraron ${deleted} incidencias correctamente`);
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Error borrando incidencias:', error);
    process.exit(1);
  }
}

deleteAllIncidents();
