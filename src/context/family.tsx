import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  type DocumentReference,
  type Query,
} from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './auth';
import type { Family, Member, Task } from '../types';

type FamilyState = {
  loading: boolean;
  familyId: string | null;
  memberId: string | null;
  family: Family | null;
  members: Member[];
  me: Member | null;
  tasks: Task[];
  memberById: (id: string) => Member | undefined;
};

const empty: FamilyState = {
  loading: true,
  familyId: null,
  memberId: null,
  family: null,
  members: [],
  me: null,
  tasks: [],
  memberById: () => undefined,
};

const FamilyContext = createContext<FamilyState>(empty);

/**
 * Escucha un documento o una consulta y, si da error (por ejemplo, porque el permiso
 * para leer la familia aún no ha llegado al servidor justo después de unirse),
 * lo vuelve a intentar unos segundos después en lugar de quedarse colgado.
 */
export function listenWithRetry<T>(
  target: DocumentReference | Query,
  onData: (snap: T) => void,
  maxTries = 12
) {
  let unsub: (() => void) | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let stopped = false;
  let tries = 0;

  const start = () => {
    if (stopped) return;
    unsub = onSnapshot(
      target as any,
      (snap: any) => {
        tries = 0;
        onData(snap as T);
      },
      () => {
        unsub?.();
        unsub = null;
        if (stopped || tries >= maxTries) return;
        tries += 1;
        timer = setTimeout(start, Math.min(500 * tries, 3000));
      }
    );
  };
  start();
  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    unsub?.();
  };
}

export function FamilyProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [link, setLink] = useState<{ loading: boolean; familyId: string | null; memberId: string | null }>({
    loading: true,
    familyId: null,
    memberId: null,
  });
  const [family, setFamily] = useState<Family | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);

  // 1. ¿A qué familia pertenece este usuario?
  //    Solo hacemos caso a los datos ya confirmados por el servidor, para no intentar
  //    leer la familia antes de tener permiso (eso era lo que dejaba la app colgada).
  useEffect(() => {
    if (!user) {
      setLink({ loading: false, familyId: null, memberId: null });
      return;
    }
    setLink((l) => ({ ...l, loading: true }));
    return onSnapshot(
      doc(db, 'users', user.uid),
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.metadata.hasPendingWrites) return;
        const d = snap.data();
        setLink({ loading: false, familyId: d?.familyId ?? null, memberId: d?.memberId ?? null });
      },
      () => setLink({ loading: false, familyId: null, memberId: null })
    );
  }, [user?.uid]);

  // 2. Datos de la familia en tiempo real
  useEffect(() => {
    const fid = link.familyId;
    setFamily(null);
    setMembers([]);
    setTasks([]);
    if (!fid) return;
    const unsubs = [
      listenWithRetry<any>(doc(db, 'families', fid), (s) =>
        setFamily(s.exists() ? ({ id: s.id, ...s.data() } as Family) : null)
      ),
      listenWithRetry<any>(query(collection(db, 'families', fid, 'members'), orderBy('order')), (s) =>
        setMembers(s.docs.map((d: any) => ({ id: d.id, ...d.data() }) as Member))
      ),
      listenWithRetry<any>(collection(db, 'families', fid, 'tasks'), (s) =>
        setTasks(s.docs.map((d: any) => ({ id: d.id, ...d.data() }) as Task))
      ),
    ];
    return () => unsubs.forEach((u) => u());
  }, [link.familyId]);

  const value = useMemo<FamilyState>(() => {
    const byId = new Map(members.map((m) => [m.id, m]));
    return {
      loading: link.loading,
      familyId: link.familyId,
      memberId: link.memberId,
      family,
      members,
      me: link.memberId ? byId.get(link.memberId) ?? null : null,
      tasks,
      memberById: (id: string) => byId.get(id),
    };
  }, [link, family, members, tasks]);

  return <FamilyContext.Provider value={value}>{children}</FamilyContext.Provider>;
}

export const useFamily = () => useContext(FamilyContext);
