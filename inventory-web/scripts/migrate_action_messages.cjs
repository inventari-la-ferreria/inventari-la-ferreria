/**
 * Script per migrar els missatges d'acció de castellà a català
 * Executa amb: node scripts/migrate_action_messages.js
 */

const admin = require('firebase-admin');
const serviceAccount = require('../inventari-ies-la-ferreria-d5d31fd2798b.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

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
    console.log('🔄 Iniciant migració de missatges d\'acció...');
    
    const actionsRef = db.collection('actions');
    const snapshot = await actionsRef.get();
    
    console.log(`📊 Trobats ${snapshot.size} documents a migrar`);
    
    let updated = 0;
    let skipped = 0;
    const batch = db.batch();
    let batchCount = 0;
    
    for (const doc of snapshot.docs) {
      const data = doc.data();
      
      if (data.details) {
        const translatedDetails = translateMessage(data.details);
        
        if (translatedDetails !== data.details) {
          batch.update(doc.ref, { details: translatedDetails });
          updated++;
          batchCount++;
          
          console.log(`✏️  ${doc.id}: "${data.details}" → "${translatedDetails}"`);
          
          // Firestore permet màxim 500 operacions per batch
          if (batchCount >= 500) {
            await batch.commit();
            console.log(`💾 Commit de ${batchCount} actualitzacions`);
            batchCount = 0;
          }
        } else {
          skipped++;
        }
      }
    }
    
    // Commit final si queden operacions
    if (batchCount > 0) {
      await batch.commit();
      console.log(`💾 Commit final de ${batchCount} actualitzacions`);
    }
    
    console.log('\n✅ Migració completada!');
    console.log(`   - Actualitzats: ${updated}`);
    console.log(`   - Sense canvis: ${skipped}`);
    console.log(`   - Total: ${snapshot.size}`);
    
  } catch (error) {
    console.error('❌ Error durant la migració:', error);
    throw error;
  }
}

// Executar la migració
migrateActions()
  .then(() => {
    console.log('\n🎉 Procés finalitzat correctament');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Error fatal:', error);
    process.exit(1);
  });
