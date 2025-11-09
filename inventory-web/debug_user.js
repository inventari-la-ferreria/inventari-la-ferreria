// Script para verificar el usuario actual
// Abre la consola del navegador (F12) y pega este código

import { auth, db } from './src/app/firebase';
import { doc, getDoc } from 'firebase/firestore';

auth.onAuthStateChanged(async (user) => {
  if (user) {
    console.log('=== USUARIO FIREBASE AUTH ===');
    console.log('UID:', user.uid);
    console.log('Email:', user.email);
    console.log('Display Name:', user.displayName);
    console.log('Photo URL:', user.photoURL);
    
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    
    console.log('\n=== DOCUMENTO EN FIRESTORE ===');
    if (userDoc.exists()) {
      console.log('Documento existe:', userDoc.data());
    } else {
      console.log('❌ No existe documento en Firestore para este usuario');
    }
  } else {
    console.log('❌ No hay usuario logueado');
  }
});
