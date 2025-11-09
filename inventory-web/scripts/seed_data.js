const { initializeApp } = require('firebase/app');
const { getFirestore, collection, addDoc, doc, setDoc } = require('firebase/firestore');
const { getAuth, signInWithEmailAndPassword } = require('firebase/auth');

// Configuración de Firebase (usa las mismas variables de entorno)
const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

async function seedData() {
  try {
    // Iniciar sesión como admin (necesitas credenciales)
    console.log('Iniciando sesión...');
    await signInWithEmailAndPassword(auth, 'admin@example.com', 'password'); // Cambia por credenciales reales

    console.log('Creando PCs de ejemplo...');
    const pc1 = await addDoc(collection(db, 'pcs'), {
      tag: 'PC001',
      status: 'ok',
      location: 'Aula 101',
      cpu: 'Intel i5-10400',
      gpu: 'NVIDIA GTX 1650',
      ram_gb: 16,
      storage_capacity_gb: 512,
      storage_type: 'SSD',
      brand_model: 'Dell OptiPlex 3080',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const pc2 = await addDoc(collection(db, 'pcs'), {
      tag: 'PC002',
      status: 'maintenance',
      location: 'Aula 102',
      cpu: 'AMD Ryzen 5 3600',
      gpu: null,
      ram_gb: 8,
      storage_capacity_gb: 256,
      storage_type: 'SSD',
      brand_model: 'HP ProDesk 400',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log('PCs creados:', pc1.id, pc2.id);

    console.log('Creando accesorios...');
    await addDoc(collection(db, 'accessories'), {
      type: 'cable',
      name: 'Cable HDMI 2m',
      quantity: 1,
      status: 'active',
      specs: { length: '2m', standard: 'HDMI 2.0' },
      pcId: pc1.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await addDoc(collection(db, 'accessories'), {
      type: 'charger',
      name: 'Cargador USB-C 65W',
      quantity: 1,
      status: 'spare',
      specs: { power: '65W', connector: 'USB-C' },
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log('Accesorios creados');

    console.log('Creando incidencias...');
    await addDoc(collection(db, `pcs/${pc1.id}/incidents`), {
      title: 'Pantalla no enciende',
      description: 'La pantalla no muestra imagen al encender el PC.',
      status: 'pending',
      priority: 'high',
      category: 'hardware',
      type: 'error',
      tags: ['urgent'],
      createdBy: 'admin',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await addDoc(collection(db, `pcs/${pc2.id}/incidents`), {
      title: 'Teclado no responde',
      description: 'El teclado USB no funciona en algunos puertos.',
      status: 'in_progress',
      priority: 'medium',
      category: 'peripherals',
      type: 'error',
      tags: [],
      createdBy: 'admin',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log('Incidencias creadas');

    console.log('Datos de ejemplo sembrados exitosamente!');
  } catch (error) {
    console.error('Error sembrando datos:', error);
  }
}

seedData();