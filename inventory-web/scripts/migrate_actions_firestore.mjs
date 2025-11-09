/**
 * Script per migrar els missatges d'acció de castellà a català
 * Executa amb: node scripts/migrate_actions_firestore.mjs
 * 
 * Aquest script utilitza el SDK web de Firebase amb credencials d'administrador
 */

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, writeBatch, doc } from 'firebase/firestore';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';

// Configuració de Firebase
const firebaseConfig = {
  apiKey: "AIzaSyDlABzaF9WC2QqIz7fAVN8qmNbw5sWcg8w",
  authDomain: "inventario-proyecto-bc455.firebaseapp.com",
  projectId: "inventario-proyecto-bc455",
  storageBucket: "inventario-proyecto-bc455.firebasestorage.app",
  messagingSenderId: "1011679450481",
  appId: "1:1011679450481:web:e794a24f22619288ee12d0",
  measurementId: "G-ZR4560RTEG"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Diccionari de traduccions
const translations = {
  // Accessoris
  'Añadió': 'Afegí',
  'unidad(es)': 'unitat(s)',
  'Actualizó el accesorio': 'Actualitzà l\'accessori',
  'Añadió el accesorio': 'Afegí l\'accessori',
  
  // PCs
  'Creó nueva PC': 'Creà nova PC',
  'Editó la PC': 'Edità la PC',
  
  // Rols
  'Cambió el rol de usuario': 'Canvià el rol d\'usuari',
  
  // Actualitzacions
  'Actualización': 'Actualització',
  'Aumento de memoria': 'Augment de memòria',
  
  // Tipus d'actualització
  'Almacenamiento': 'Emmagatzematge',
  'Motherboard': 'Placa Base',
  'Fuente de alimentación': 'Font d\'alimentació',
  'Refrigeración': 'Refrigeració',
  'Otro': 'Altre',
};

function translateMessage(message) {
  if (!message || typeof message !== 'string') return message;
  
  let translated = message;
  
  // Aplicar totes les traduccions
  for (const [spanish, catalan] of Object.entries(translations)) {
    translated = translated.replace(new RegExp(spanish, 'g'), catalan);
  }
  
  return translated;
}

async function migrateActions() {
  try {
    console.log('🔐 Autenticant-se amb Firebase...');
    console.log('⚠️  Introdueix les teves credencials d\'administrador:');
    
    // Nota: En producció, hauríes d'usar variables d'entorn o un fitxer de config
    const email = process.env.FIREBASE_ADMIN_EMAIL || 'gerard.alpo17@gmail.com';
    const password = process.env.FIREBASE_ADMIN_PASSWORD;
    
    if (!password) {
      console.error('❌ Error: Defineix la variable d\'entorn FIREBASE_ADMIN_PASSWORD');
      console.log('\nExemple d\'ús:');
      console.log('  $env:FIREBASE_ADMIN_PASSWORD="la_teva_contrasenya"; node scripts/migrate_actions_firestore.mjs');
      process.exit(1);
    }
    
    await signInWithEmailAndPassword(auth, email, password);
    console.log('✅ Autenticat correctament!');
    
    console.log('\n🔄 Iniciant migració de missatges d\'acció...');
    
    const actionsRef = collection(db, 'actions');
    const snapshot = await getDocs(actionsRef);
    
    console.log(`📊 Trobats ${snapshot.size} documents a migrar\n`);
    
    let updated = 0;
    let skipped = 0;
    let batch = writeBatch(db);
    let batchCount = 0;
    let totalBatches = 0;
    
    for (const docSnapshot of snapshot.docs) {
      const data = docSnapshot.data();
      
      if (data.details) {
        const translatedDetails = translateMessage(data.details);
        
        if (translatedDetails !== data.details) {
          batch.update(docSnapshot.ref, { details: translatedDetails });
          updated++;
          batchCount++;
          
          console.log(`✏️  ${docSnapshot.id}:`);
          console.log(`   Abans: "${data.details}"`);
          console.log(`   Després: "${translatedDetails}"\n`);
          
          // Firestore permet màxim 500 operacions per batch
          if (batchCount >= 500) {
            console.log(`💾 Commit batch ${totalBatches + 1} (${batchCount} operacions)...`);
            await batch.commit();
            totalBatches++;
            batch = writeBatch(db);
            batchCount = 0;
          }
        } else {
          skipped++;
        }
      }
    }
    
    // Commit final si queden operacions
    if (batchCount > 0) {
      console.log(`💾 Commit final batch ${totalBatches + 1} (${batchCount} operacions)...`);
      await batch.commit();
      totalBatches++;
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ MIGRACIÓ COMPLETADA!');
    console.log('='.repeat(60));
    console.log(`📈 Estadístiques:`);
    console.log(`   • Actualitzats: ${updated}`);
    console.log(`   • Sense canvis: ${skipped}`);
    console.log(`   • Total documents: ${snapshot.size}`);
    console.log(`   • Batches executats: ${totalBatches}`);
    console.log('='.repeat(60) + '\n');
    
  } catch (error) {
    console.error('\n❌ Error durant la migració:', error.message);
    if (error.code === 'auth/invalid-credential') {
      console.error('💡 Comprova que la contrasenya sigui correcta');
    }
    throw error;
  }
}

// Executar la migració
migrateActions()
  .then(() => {
    console.log('🎉 Procés finalitzat correctament');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Error fatal:', error);
    process.exit(1);
  });
