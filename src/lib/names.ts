import type { Recipe, ShopItem } from '../types';

/** Para comparar nombres: sin mayúsculas, sin tildes y sin espacios de más. "Leche " = "leche" = "LECHE". */
export function norm(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Primera letra en mayúscula, el resto tal cual. */
export function tidy(text: string) {
  const t = text.replace(/\s+/g, ' ').trim();
  return t ? t[0].toUpperCase() + t.slice(1) : t;
}

/** Ingredientes de una receta (lista nueva o texto antiguo con una línea por ingrediente). */
export function recipeIngredients(r: Recipe): string[] {
  if (r.ingredientList && r.ingredientList.length) return r.ingredientList;
  return (r.ingredients || '')
    .split(/\n|,/)
    .map((l) => l.replace(/^[-•\d.\s]+/, '').trim())
    .filter(Boolean);
}

export type IngredientState = 'home' | 'list' | 'missing';

/** Mapa nombre normalizado → artículo de la compra. */
export function shopIndex(items: ShopItem[]) {
  const map = new Map<string, ShopItem>();
  for (const it of items) {
    const k = norm(it.name);
    const prev = map.get(k);
    // si hubiera repetidos antiguos, manda el que está "en casa"
    if (!prev || (it.have && !prev.have)) map.set(k, it);
  }
  return map;
}

export function ingredientState(name: string, index: Map<string, ShopItem>): IngredientState {
  const it = index.get(norm(name));
  if (!it) return 'missing';
  return it.have ? 'home' : 'list';
}

export function recipeStatus(r: Recipe, index: Map<string, ShopItem>) {
  const ings = recipeIngredients(r);
  const states = ings.map((name) => ({ name, state: ingredientState(name, index) }));
  const notHome = states.filter((s) => s.state !== 'home');
  return {
    ingredients: states,
    canMake: notHome.length === 0,
    missing: states.filter((s) => s.state === 'missing').map((s) => s.name),
    notHome: notHome.map((s) => s.name),
  };
}
