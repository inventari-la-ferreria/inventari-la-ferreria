import { useEffect, useState } from 'react';
import {
  signInWithPopup,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { doc, getDoc, setDoc, collection, query, where, getDocs, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../../app/firebase';
import type { User } from '../../shared/types';

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAllowed, setIsAllowed] = useState<boolean>(false);

  useEffect(() => {
    let attemptedProfileSync = false;
    setLoading(true);

    // Timeout de seguridad: si después de 5 segundos sigue en loading, forzar false
    const loadingTimeout = setTimeout(() => {
      console.warn('⚠️ Timeout de autenticación alcanzado, forzando loading=false');
      setLoading(false);
    }, 5000);

    // Escuchar cambios en el estado de autenticación
    const unsubscribe = auth.onAuthStateChanged(async (firebaseUser) => {
      console.log('🔄 Auth state changed. User:', firebaseUser?.email || 'null');

      try {
        clearTimeout(loadingTimeout); // Limpiar timeout cuando Auth responde
        
        if (firebaseUser) {
          const email = (firebaseUser.email ?? '').toLowerCase();

          // Buscar en allowed_users si el email está invitado
          const q = query(collection(db, 'allowed_users'), where('email', '==', email));
          const qSnap = await getDocs(q);

          let allowedDoc: any | null = null;
          let allowed = false;

          // Excepciones hardcodeadas (admin/desarrollador)
          const EXCEPTION_ADMIN_EMAILS = ['gerard.alpo17@gmail.com'];

          if (!qSnap.empty) {
            const docSnap = qSnap.docs[0];
            allowedDoc = { id: docSnap.id, ...(docSnap.data() as any) };
            allowed = true;

            // Si la invitación no está enlazada o está enlazada a este mismo uid,
            // marcamos la invitación como consumida en lugar de borrarla para mantener el historial.
            try {
              if (!allowedDoc.linked_uid || allowedDoc.linked_uid === firebaseUser.uid) {
                await updateDoc(doc(db, 'allowed_users', docSnap.id), {
                  linked_uid: firebaseUser.uid,
                  consumed: true,
                  consumedAt: serverTimestamp(),
                });
              } else {
                // Si linked_uid apunta a otro usuario, no la tocamos.
              }
            } catch (err) {
              console.warn('Error marcando allowed_users como consumida al iniciar sesión:', err);
            }
          }

          // Si el email está en la lista de excepciones, forzamos allowed y rol admin
          if (EXCEPTION_ADMIN_EMAILS.includes(email)) {
            allowed = true;
            // Si no hay allowedDoc (no está en allowed_users), creamos un objeto temporal
            if (!allowedDoc) {
              allowedDoc = { role: 'admin', linked_uid: null };
            } else {
              // Asegurar rol admin si existe en allowed_users
              allowedDoc.role = allowedDoc.role ?? 'admin';
            }
          }

          const userRef = doc(db, 'users', firebaseUser.uid);
          const existingUser = await getDoc(userRef);

          const baseUser: User = {
            uid: firebaseUser.uid,
            email,
            displayName: firebaseUser.displayName ?? email,
            role: allowedDoc?.role ?? 'student',
            photoURL: firebaseUser.photoURL ?? undefined,
          };

          if (existingUser.exists()) {
            // Usuario ya existe: no cambiar el rol aquí para cumplir reglas de seguridad.
            // Solo sincronizamos nombre y foto desde Firebase Auth.
            const existingData = existingUser.data() as Partial<User>;
            // Construimos payload solo con campos permitidos y omitiendo undefined
            const updates: Record<string, any> = {
              displayName: firebaseUser.displayName ?? existingData.displayName ?? email,
              updatedAt: serverTimestamp(),
              lastLoginAt: serverTimestamp(),
            };
            if (firebaseUser.photoURL ?? existingData.photoURL) {
              updates.photoURL = firebaseUser.photoURL ?? existingData.photoURL;
            }
            try {
              if (!attemptedProfileSync) {
                attemptedProfileSync = true;
                await updateDoc(userRef, updates);
              }
            } catch (e) {
              // Evitar spam de consola en casos de permisos; registrar una sola vez
              console.warn('No s\'ha pogut Actualitzar el perfil del usuario (se continuará con el login):', e);
            }
            const mergedForState: User = {
              uid: firebaseUser.uid,
              email,
              role: (existingData.role as User['role']) ?? (allowedDoc?.role as User['role']) ?? 'student',
              displayName: updates.displayName!,
              photoURL: updates.photoURL,
              lastSeenWhatsNewVersion: existingData.lastSeenWhatsNewVersion,
            };
            setUser(mergedForState);
          } else {
            // Primera vez: podemos Desar el rol proveniente de la invitación (si existe)
            const payload: User = {
              ...baseUser,
              role: (allowedDoc?.role as User['role']) ?? 'student',
            };
            try {
              await setDoc(userRef, {
                ...payload,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
                lastLoginAt: serverTimestamp(),
              });
            } catch (e) {
              console.warn('No s\'ha pogut crear el perfil del usuario (se continuará con el login):', e);
            }
            setUser(payload);
          }

          console.log('✅ Usuario establecido:', email);
          setIsAllowed(allowed);
        } else {
          console.log('ℹ️ No hay usuario autenticado');
          setUser(null);
          setIsAllowed(false);
        }
      } catch (error) {
        console.error('❌ Error crítico en onAuthStateChanged:', error);
        setUser(null);
        setIsAllowed(false);
      } finally {
        clearTimeout(loadingTimeout);
        setLoading(false);
        console.log('✅ Loading completado');
      }
    });

    return () => {
      clearTimeout(loadingTimeout);
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();

    // No forzar dominio específico - permitir cualquier cuenta Google
    provider.setCustomParameters({
      prompt: 'select_account'
    });

    try {
      console.log('🔄 Iniciando popup de Google...');
      const result = await signInWithPopup(auth, provider);
      console.log('✅ Login exitoso con Google:', result.user.email);
      return result.user;
    } catch (error: any) {
      console.error('❌ Error en popup de Google:', error);
      console.error('Código de error:', error.code);
      console.error('Mensaje:', error.message);
      throw error;
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      console.error('Error al iniciar sesion con correo:', error);
      throw error;
    }
  };

  const signOut = () => auth.signOut();

  const isAdmin = user?.role === 'admin';
  const isOperator = user?.role === 'operator';
  const isConsultant = user?.role === 'consultant';

  return {
    user,
    loading,
    isAllowed,
    signInWithGoogle,
    signInWithEmail,
    signOut,
    isAdmin,
    isOperator,
    isConsultant,
  };
};
