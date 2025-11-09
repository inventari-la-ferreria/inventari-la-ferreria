import { doc, getDoc, setDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebaseClient';
import type { User } from '../shared/types';

export const ensureUserProfile = async (firebaseUser: any) => {
  if (!firebaseUser) return null;
  const userRef = doc(db, 'users', firebaseUser.uid);
  const snap = await getDoc(userRef);

  const baseUser: Partial<User> = {
    uid: firebaseUser.uid,
    email: firebaseUser.email ?? '',
    displayName: firebaseUser.displayName ?? firebaseUser.email ?? '',
    role: 'student',
  };

  if (snap.exists()) {
    // update lastLoginAt
    await updateDoc(userRef, {
      lastLoginAt: serverTimestamp(),
    }).catch(() => {});
    return { ...(snap.data() as User), ...baseUser } as User;
  }

  // create
  await setDoc(userRef, {
    ...baseUser,
    createdAt: serverTimestamp(),
    lastLoginAt: serverTimestamp(),
  });

  return { ...(baseUser as User) };
};

export const getCurrentUserProfile = async (uid: string) => {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  return snap.data() as User;
};

export const hasRole = (user: User | null, role: 'admin' | 'teacher' | 'intern' | 'student') => {
  if (!user) return false;
  // admin has all privileges
  if (user.role === 'admin') return true;
  return user.role === role;
};

export default { ensureUserProfile, getCurrentUserProfile, hasRole };
