// Script para borrar TODOS los PCs de la base de datos
// ADVERTENCIA: Esto borrará permanentemente todos los PCs y sus QRs
// Ejecutar con: node scripts/delete_all_pcs.js

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, deleteDoc } from 'firebase/firestore';
import { getStorage, ref, listAll, deleteObject } from 'firebase/storage';

// Tu configuración de Firebase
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
const storage = getStorage(app);

async function deleteAllPcs() {
  try {
    console.log('🔍 Buscando todos los PCs...');
    
    const pcsSnapshot = await getDocs(collection(db, 'pcs'));
    
    console.log(`📊 Se encontraron ${pcsSnapshot.size} PCs`);
    
    if (pcsSnapshot.size === 0) {
      console.log('✅ No hay PCs para borrar');
      process.exit(0);
    }
    
    console.log('🗑️  Borrando PCs de Firestore...');
    
    let deleted = 0;
    const deletePromises = [];
    
    pcsSnapshot.forEach((doc) => {
      deletePromises.push(
        deleteDoc(doc.ref).then(() => {
          deleted++;
          if (deleted % 10 === 0) {
            console.log(`   Borrados ${deleted}/${pcsSnapshot.size} PCs...`);
          }
        })
      );
    });
    
    await Promise.all(deletePromises);
    console.log(`✅ ${deleted} PCs borrados de Firestore`);

    // Borrar QRs del Storage
    console.log('🗑️  Borrando QRs de Storage...');
    try {
      const qrCodesRef = ref(storage, 'qr-codes');
      const qrsList = await listAll(qrCodesRef);
      
      const deleteQrPromises = qrsList.items.map(itemRef => deleteObject(itemRef));
      await Promise.all(deleteQrPromises);
      
      console.log(`✅ ${qrsList.items.length} QRs borrados de Storage`);
    } catch (storageError) {
      console.warn('⚠️  Error borrando QRs de Storage (puede que no existan):', storageError.message);
    }

    // También borrar de la carpeta qrs antigua
    try {
      const qrsRef = ref(storage, 'qrs');
      const qrsList = await listAll(qrsRef);
      
      const deleteQrPromises = qrsList.items.map(itemRef => deleteObject(itemRef));
      await Promise.all(deleteQrPromises);
      
      console.log(`✅ ${qrsList.items.length} QRs borrados de Storage (carpeta antigua)`);
    } catch (storageError) {
      console.warn('⚠️  Error borrando QRs antiguos (puede que no existan)');
    }
    
    console.log('🎉 ¡Base de datos limpiada completamente!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

deleteAllPcs();
