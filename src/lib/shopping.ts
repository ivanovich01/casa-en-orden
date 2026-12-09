import { fdb } from './data';
import { norm, shopIndex, tidy } from './names';
import { rememberName } from './catalog';
import type { ShopItem } from '../types';

export type AddResult =
  | { kind: 'added'; name: string }
  | { kind: 'inList'; item: ShopItem }
  | { kind: 'atHome'; item: ShopItem }
  | { kind: 'empty' };

/**
 * Añade algo a "Falta comprar" sin repetir:
 * - si ya está en la lista, no lo añade (avisa);
 * - si está en "En casa", no lo duplica (avisa para que decidas volver a pedirlo).
 */
export async function addToShopping(familyId: string, memberId: string, items: ShopItem[], rawName: string): Promise<AddResult> {
  const name = tidy(rawName);
  if (!name) return { kind: 'empty' };
  const existing = shopIndex(items).get(norm(name));
  if (existing) return existing.have ? { kind: 'atHome', item: existing } : { kind: 'inList', item: existing };
  await fdb.add(familyId, 'shopping', { name, have: false, byMemberId: memberId, updatedAt: Date.now() });
  rememberName(name);
  return { kind: 'added', name };
}

/** Vuelve a pasar algo de "En casa" a "Falta comprar". */
export function rebuy(familyId: string, memberId: string, item: ShopItem) {
  return fdb.update(familyId, 'shopping', item.id, { have: false, byMemberId: memberId, updatedAt: Date.now() });
}

/**
 * Añade varios nombres (por ejemplo, lo que le falta a una receta) sin duplicar.
 * Lo que ya está en la lista o en casa se deja como está. Devuelve cuántos se añadieron.
 */
export async function addManyToShopping(familyId: string, memberId: string, items: ShopItem[], names: string[]) {
  const index = shopIndex(items);
  const seen = new Set<string>();
  let added = 0;
  for (const raw of names) {
    const name = tidy(raw);
    const k = norm(name);
    if (!k || seen.has(k) || index.has(k)) continue;
    seen.add(k);
    await fdb.add(familyId, 'shopping', { name, have: false, byMemberId: memberId, updatedAt: Date.now() });
    rememberName(name);
    added += 1;
  }
  return added;
}
