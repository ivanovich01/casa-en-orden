/**
 * Acciones de familia hechas desde la propia app (sin servidor, plan gratuito de Firebase).
 * La seguridad la ponen las reglas de firestore.rules: cada escritura se comprueba allí.
 */
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  writeBatch,
} from 'firebase/firestore';
import { deleteUser } from 'firebase/auth';
import { auth, db } from '../firebase';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sin 0/O ni 1/I para no confundir

function me() {
  const user = auth.currentUser;
  if (!user) throw new Error('Tienes que entrar en tu cuenta.');
  return user.uid;
}

export function cleanCode(raw: string) {
  return raw.replace(/[^A-Z0-9]/gi, '').toUpperCase();
}

/** Busca un código libre comprobando que no exista ya. */
async function freeCode() {
  for (let i = 0; i < 10; i++) {
    let code = '';
    for (let j = 0; j < 6; j++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    const snap = await getDoc(doc(db, 'invites', code));
    if (!snap.exists()) return code;
  }
  throw new Error('No se ha podido crear el código. Vuelve a intentarlo.');
}

function friendly(e: unknown, fallback: string): Error {
  const code = (e as { code?: string })?.code ?? '';
  if (code.includes('unavailable') || code.includes('network')) return new Error('No hay conexión a internet.');
  if (code.includes('permission-denied')) return new Error('No tienes permiso para hacer esto. ¿Has escrito bien el código?');
  if (e instanceof Error && !code) return e;
  return new Error(fallback);
}

/** Crea la familia con todas sus personas. La primera persona eres tú. */
export async function createFamily(name: string, members: { name: string; color: string }[]) {
  const uid = me();
  try {
    const code = await freeCode();
    const famRef = doc(collection(db, 'families'));
    const batch = writeBatch(db);
    batch.set(famRef, { name, inviteCode: code, memberUids: [uid], createdBy: uid });
    batch.set(doc(db, 'invites', code), { familyId: famRef.id });
    let myMemberId = '';
    members.slice(0, 20).forEach((m, i) => {
      const ref = doc(collection(db, 'families', famRef.id, 'members'));
      if (i === 0) myMemberId = ref.id;
      batch.set(ref, { name: m.name, color: m.color, uid: i === 0 ? uid : null, order: i });
    });
    batch.set(doc(db, 'users', uid), { familyId: famRef.id, memberId: myMemberId, joinCode: null });
    await batch.commit();
    return { familyId: famRef.id, inviteCode: code };
  } catch (e) {
    throw friendly(e, 'No se ha podido crear la familia. Revisa la conexión.');
  }
}

/**
 * Paso 1 para unirse: con el código entras en la familia (aún sin elegir quién eres).
 * Después la app te enseña sus personas para que elijas.
 */
export async function joinWithCode(rawCode: string) {
  const uid = me();
  const code = cleanCode(rawCode);
  if (code.length !== 6) throw new Error('El código tiene 6 letras y números.');
  let familyId: string;
  try {
    const invite = await getDoc(doc(db, 'invites', code));
    if (!invite.exists()) throw new Error('No encontramos ese código. Revísalo o pide uno nuevo.');
    familyId = invite.data().familyId as string;
  } catch (e) {
    throw friendly(e, 'No encontramos ese código. Revísalo o pide uno nuevo.');
  }
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'families', familyId), { memberUids: arrayUnion(uid) });
    batch.set(doc(db, 'users', uid), { familyId, memberId: null, joinCode: code });
    await batch.commit();
    return familyId;
  } catch (e) {
    throw friendly(e, 'No se ha podido entrar en la familia.');
  }
}

/** Paso 2: "Soy esta persona". */
export async function claimMember(familyId: string, memberId: string) {
  const uid = me();
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'families', familyId, 'members', memberId), { uid });
    batch.set(doc(db, 'users', uid), { familyId, memberId, joinCode: null });
    await batch.commit();
  } catch (e) {
    throw friendly(e, 'Otra persona ya ha elegido ese nombre. Elige otro o crea tu perfil.');
  }
}

/** Paso 2 (alternativa): "No estoy en la lista", crear mi perfil. */
export async function createMyMember(familyId: string, name: string, color: string, order: number) {
  const uid = me();
  try {
    const ref = doc(collection(db, 'families', familyId, 'members'));
    const batch = writeBatch(db);
    batch.set(ref, { name, color, uid, order });
    batch.set(doc(db, 'users', uid), { familyId, memberId: ref.id, joinCode: null });
    await batch.commit();
  } catch (e) {
    throw friendly(e, 'No se ha podido crear tu perfil.');
  }
}

/** Cambia el código de invitación (el anterior deja de valer). */
export async function newInviteCode(familyId: string, oldCode: string) {
  try {
    const code = await freeCode();
    const batch = writeBatch(db);
    batch.update(doc(db, 'families', familyId), { inviteCode: code });
    batch.set(doc(db, 'invites', code), { familyId });
    if (oldCode) batch.delete(doc(db, 'invites', oldCode));
    await batch.commit();
    return code;
  } catch (e) {
    throw friendly(e, 'No se ha podido cambiar el código.');
  }
}

/** Salir de la familia. Tu nombre se queda (sin móvil) para no perder sus tareas. */
export async function leaveFamily(familyId: string, memberId: string | null) {
  const uid = me();
  try {
    const batch = writeBatch(db);
    if (memberId) batch.update(doc(db, 'families', familyId, 'members', memberId), { uid: null });
    batch.update(doc(db, 'families', familyId), { memberUids: arrayRemove(uid) });
    batch.set(doc(db, 'users', uid), { familyId: null, memberId: null, joinCode: null });
    await batch.commit();
  } catch (e) {
    throw friendly(e, 'No se ha podido salir. Revisa la conexión.');
  }
}

/**
 * Borra la cuenta: sale de la familia, borra tus alarmas y tus datos, y la cuenta.
 * Si hace mucho que entraste, Firebase pide volver a entrar antes (lanza 'requires-recent-login').
 */
export async function deleteAccount(familyId: string | null, memberId: string | null) {
  const user = auth.currentUser;
  if (!user) return;
  if (familyId) await leaveFamily(familyId, memberId);
  const alarms = await getDocs(collection(db, 'users', user.uid, 'alarms'));
  await Promise.all(alarms.docs.map((d) => deleteDoc(d.ref)));
  await deleteDoc(doc(db, 'users', user.uid));
  try {
    await deleteUser(user);
  } catch (e) {
    if ((e as { code?: string })?.code === 'auth/requires-recent-login') throw new Error('requires-recent-login');
    throw e;
  }
}
