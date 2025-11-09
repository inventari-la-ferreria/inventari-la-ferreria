/*
  Seed script to create accessory documents in Firestore.
  Usage (PowerShell):

  # Set path to service account key (adjust if needed)
  $env:GOOGLE_APPLICATION_CREDENTIALS = "${PWD}\src\config\credentials\service-account.json"
  node .\scripts\seed_accessories.js

  Notes:
  - This uses the Firebase Admin SDK and requires the service account JSON present at the path above.
  - It will avoid creating duplicates by checking for an existing document with the same name.
*/

const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

const serviceAccountPath = path.join(__dirname, '..', 'src', 'config', 'credentials', 'service-account.json');
if (!fs.existsSync(serviceAccountPath) && !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.error('No service account found. Either set GOOGLE_APPLICATION_CREDENTIALS env var or place service-account.json at:', serviceAccountPath);
  process.exit(1);
}

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(process.env.GOOGLE_APPLICATION_CREDENTIALS || serviceAccountPath),
  });
}

const db = admin.firestore();

const templates = [
  {
    type: 'cable',
    name: 'Cable HDMI 1.8m',
    status: 'spare',
    specs: { length: '1.8m', standard: 'HDMI 2.0' },
    price: 5.99,
  },
  {
    type: 'converter',
    name: 'Conversor VGA a HDMI',
    status: 'spare',
    specs: { input: 'VGA', output: 'HDMI' },
    price: 12.5,
  },
  {
    type: 'charger',
    name: 'Cargador USB-C 65W',
    status: 'spare',
    specs: { power: '65W', connector: 'USB-C' },
    price: 19.99,
  },
  {
    type: 'adapter',
    name: 'Adaptador USB a Ethernet',
    status: 'spare',
    specs: { speed: '1Gbps' },
    price: 9.5,
  },
  {
    type: 'accessory_generic',
    name: 'Kit de cables (HDMI + audio)',
    status: 'spare',
    specs: { items: 'HDMI, audio' },
    price: 8.0,
  },
];

async function seed() {
  const coll = db.collection('components');
  for (const t of templates) {
    // Avoid duplicates by name
    const q = await coll.where('name', '==', t.name).limit(1).get();
    if (!q.empty) {
      console.log('Skipping existing:', t.name);
      continue;
    }
    const docRef = await coll.add({
      ...t,
      pcId: null,
      serialNumber: null,
      purchaseDate: null,
      installDate: null,
      warrantyUntil: null,
      vendor: '',
      notes: '',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    console.log('Created', t.name, '->', docRef.id);
  }
  console.log('Done.');
  process.exit(0);
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
