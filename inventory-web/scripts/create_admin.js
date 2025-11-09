// Script para crear el primer usuario admin
// Ejecutar con: node scripts/create_admin.js

import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

// Tu configuración de Firebase (cópiala de src/app/firebase.ts)
const firebaseConfig = {
  // REEMPLAZA CON TUS CREDENCIALES
  apiKey: "TU_API_KEY",
  authDomain: "TU_AUTH_DOMAIN",
  projectId: "TU_PROJECT_ID",
  storageBucket: "TU_STORAGE_BUCKET",
  messagingSenderId: "TU_MESSAGING_SENDER_ID",
  appId: "TU_APP_ID"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

async function createAdminUser() {
  try {
    // REEMPLAZA CON TU UID (lo encuentras en Firebase Console > Authentication)
    const adminUid = "TU_UID_DE_FIREBASE_AUTH";
    const adminEmail = "tuemail@inslaferreria.cat";
    const adminName = "Administrador";

    const adminData = {
      email: adminEmail,
      role: 'admin',
      displayName: adminName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      linked_uid: adminUid
    };

    await setDoc(doc(db, 'users', adminUid), adminData);
    
    console.log('✅ Usuario admin creado correctamente!');
    console.log('UID:', adminUid);
    console.log('Email:', adminEmail);
    console.log('Role: admin');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creando usuario admin:', error);
    process.exit(1);
  }
}

createAdminUser();
