import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { collection, doc, onSnapshot, orderBy, query } from 'firebase/firestore';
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
  useEffect(() => {
    if (!user) {
      setLink({ loading: false, familyId: null, memberId: null });
      return;
    }
    setLink((l) => ({ ...l, loading: true }));
    return onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        const d = snap.data();
        setLink({ loading: false, familyId: d?.familyId ?? null, memberId: d?.memberId ?? null });
      },
      () => setLink({ loading: false, familyId: null, memberId: null })
    );
  }, [user?.uid]);

  // 2. Datos de la familia en tiempo real
  useEffect(() => {
    const fid = link.familyId;
    if (!fid) {
      setFamily(null);
      setMembers([]);
      setTasks([]);
      return;
    }
    const unsubs = [
      onSnapshot(doc(db, 'families', fid), (s) => setFamily(s.exists() ? ({ id: s.id, ...s.data() } as Family) : null)),
      onSnapshot(query(collection(db, 'families', fid, 'members'), orderBy('order')), (s) =>
        setMembers(s.docs.map((d) => ({ id: d.id, ...d.data() }) as Member))
      ),
      onSnapshot(collection(db, 'families', fid, 'tasks'), (s) =>
        setTasks(s.docs.map((d) => ({ id: d.id, ...d.data() }) as Task))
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
