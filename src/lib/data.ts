import { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  type QueryConstraint,
} from 'firebase/firestore';
import { db } from '../firebase';
import { useFamily } from '../context/family';
import { useAuth } from '../context/auth';

/**
 * Escucha en tiempo real una colección dentro de la familia.
 * `key` debe cambiar cuando cambian los filtros (por ejemplo, la semana que se mira).
 */
export function useFamilyCollection<T>(name: string, constraints: QueryConstraint[] = [], key = '') {
  const { familyId } = useFamily();
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!familyId) return;
    const q = query(collection(db, 'families', familyId, name), ...constraints);
    return onSnapshot(
      q,
      (snap) => {
        setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T));
        setLoading(false);
      },
      () => setLoading(false)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [familyId, name, key]);

  return { items, loading };
}

/** Alarmas personales del usuario (no las ve el resto de la familia). */
export function useMyAlarms<T>() {
  const { user } = useAuth();
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => {
    if (!user) return;
    return onSnapshot(collection(db, 'users', user.uid, 'alarms'), (snap) =>
      setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T))
    );
  }, [user?.uid]);
  return items;
}

export function familyRef(familyId: string, name: string, id?: string) {
  return id ? doc(db, 'families', familyId, name, id) : collection(db, 'families', familyId, name);
}

export const fdb = {
  add: (familyId: string, name: string, data: object) =>
    addDoc(collection(db, 'families', familyId, name), data),
  set: (familyId: string, name: string, id: string, data: object) =>
    setDoc(doc(db, 'families', familyId, name, id), data, { merge: true }),
  update: (familyId: string, name: string, id: string, data: object) =>
    updateDoc(doc(db, 'families', familyId, name, id), data as Record<string, unknown>),
  remove: (familyId: string, name: string, id: string) => deleteDoc(doc(db, 'families', familyId, name, id)),
};

export { where };
