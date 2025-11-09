// Script para expandir accesorios con quantity > 1 en documentos individuales
const admin = require('firebase-admin');
const serviceAccount = require('../inventari-ies-la-ferreria-d5d31fd2798b.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function expandAccessories() {
  try {
    console.log('🔍 Buscando accesorios con quantity > 1...');
    
    const snapshot = await db.collection('accessories').get();
    
    for (const doc of snapshot.docs) {
      const data = doc.data();
      const quantity = data.quantity || 1;
      
      if (quantity > 1) {
        console.log(`\n📦 Encontrado: ${data.name} con quantity: ${quantity}`);
        console.log(`   ID original: ${doc.id}`);
        
        // Crear quantity-1 copias adicionales (el documento original cuenta como 1)
        for (let i = 1; i < quantity; i++) {
          const newDoc = {
            ...data,
            quantity: 1, // Cada documento individual tiene quantity 1
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            // Si el original tiene pcId, solo la primera copia lo mantiene
            ...(i > 1 && data.pcId ? { pcId: null, status: 'spare' } : {})
          };
          
          const docRef = await db.collection('accessories').add(newDoc);
          console.log(`   ✅ Creada copia ${i}: ${docRef.id} - status: ${newDoc.status || data.status}, pcId: ${newDoc.pcId || 'null'}`);
        }
        
        // Actualizar el documento original para que tenga quantity: 1
        await db.collection('accessories').doc(doc.id).update({
          quantity: 1,
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
        console.log(`   ✅ Original actualizado a quantity: 1`);
        console.log(`   📊 Total: ${quantity} documentos (1 original + ${quantity - 1} nuevos)`);
      }
    }
    
    console.log('\n✨ Expansión completada');
    
    // Mostrar resumen
    const finalSnapshot = await db.collection('accessories').get();
    console.log(`\n📊 Total de accesorios ahora: ${finalSnapshot.docs.length}`);
    
    const byName = {};
    finalSnapshot.docs.forEach(doc => {
      const data = doc.data();
      const name = data.name;
      if (!byName[name]) {
        byName[name] = { total: 0, available: 0, assigned: 0 };
      }
      byName[name].total++;
      if (data.pcId) {
        byName[name].assigned++;
      } else {
        byName[name].available++;
      }
    });
    
    console.log('\n📦 Resumen por accesorio:');
    Object.entries(byName).forEach(([name, counts]) => {
      console.log(`   ${name}: ${counts.total} total (${counts.available} disponibles, ${counts.assigned} asignados)`);
    });
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

expandAccessories();
