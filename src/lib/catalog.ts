/**
 * Catálogo de productos para el buscador (solo NOMBRES).
 *
 * Cada móvil lo descarga de la tienda web de Mercadona y lo guarda para sí mismo:
 * no se publica en ningún sitio ni se sube a Firebase. Se descarga la primera vez y
 * luego, como mucho, una vez al mes, de forma pausada para no cargar su web.
 * Mercadona no tiene API oficial: si un día cambia su web y deja de funcionar,
 * el buscador sigue con la última lista descargada y con una lista de productos habituales.
 */
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { norm, tidy } from './names';

const KEY = 'casa-en-orden:catalogo-mercadona';
const HISTORY_KEY = 'casa-en-orden:historial-compra';
const BASE = 'https://tienda.mercadona.es/api';
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // un mes
const PAUSE_MS = 300; // pausa entre peticiones

/** Productos habituales: se usan siempre, también si falla la descarga. */
const BASICS = [
  'Aceite de oliva', 'Aceite de girasol', 'Agua', 'Ajo', 'Arroz', 'Atún en lata', 'Azúcar', 'Bacon', 'Berenjena',
  'Bolsas de basura', 'Brócoli', 'Café', 'Calabacín', 'Caldo de pollo', 'Cebolla', 'Cerveza', 'Champiñones', 'Chorizo',
  'Detergente', 'Espaguetis', 'Espinacas', 'Fregasuelos', 'Fresas', 'Galletas', 'Garbanzos', 'Gel de ducha',
  'Harina', 'Helado', 'Huevos', 'Jamón cocido', 'Jamón serrano', 'Judías verdes', 'Ketchup', 'Leche', 'Lechuga',
  'Lejía', 'Lentejas', 'Levadura', 'Limones', 'Lavavajillas', 'Macarrones', 'Mahonesa', 'Mandarinas', 'Mantequilla',
  'Manzanas', 'Merluza', 'Mermelada', 'Naranjas', 'Nata para cocinar', 'Pan', 'Pan de molde', 'Pan rallado',
  'Papel de cocina', 'Papel higiénico', 'Pasta de dientes', 'Patatas', 'Pechuga de pollo', 'Pepino', 'Peras',
  'Pimienta', 'Pimiento rojo', 'Pimiento verde', 'Pizza', 'Plátanos', 'Pollo', 'Queso', 'Queso rallado', 'Sal',
  'Salmón', 'Salchichas', 'Servilletas', 'Suavizante', 'Tomate', 'Tomate frito', 'Tomate triturado', 'Vinagre',
  'Yogures', 'Zanahorias', 'Zumo de naranja',
];

type Stored = { updatedAt: number; names: string[] };
type Status = 'idle' | 'loading' | 'ready' | 'error';

let names: string[] = BASICS;
let status: Status = 'idle';
let started = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(() => r(), ms));

async function getJson(url: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function merge(list: string[]) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const n of [...list, ...BASICS]) {
    const k = norm(n);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(n.trim());
  }
  return out.sort((a, b) => a.localeCompare(b, 'es'));
}

async function download(): Promise<string[]> {
  const root = await getJson(`${BASE}/categories/?lang=es`);
  const subIds: number[] = [];
  for (const top of root?.results ?? []) for (const sub of top?.categories ?? []) if (typeof sub?.id === 'number') subIds.push(sub.id);
  if (!subIds.length) throw new Error('Sin categorías');

  const found: string[] = [];
  for (const id of subIds) {
    try {
      const cat = await getJson(`${BASE}/categories/${id}/?lang=es`);
      for (const group of cat?.categories ?? []) {
        for (const p of group?.products ?? []) {
          if (typeof p?.display_name === 'string') found.push(p.display_name);
        }
      }
    } catch {
      // si falla una categoría, seguimos con las demás
    }
    await sleep(PAUSE_MS);
  }
  if (found.length < 100) throw new Error('Catálogo incompleto');
  return found;
}

async function ensure() {
  if (started) return;
  started = true;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const stored: Stored | null = raw ? JSON.parse(raw) : null;
    if (stored?.names?.length) {
      names = merge(stored.names);
      status = 'ready';
      notify();
      if (Date.now() - stored.updatedAt < MAX_AGE_MS) return;
    }
    if (!stored) {
      status = 'loading';
      notify();
    }
    const fresh = await download();
    await AsyncStorage.setItem(KEY, JSON.stringify({ updatedAt: Date.now(), names: fresh } as Stored));
    names = merge(fresh);
    status = 'ready';
  } catch {
    if (status !== 'ready') status = 'error';
  }
  notify();
}

/** Lista de nombres para el buscador. Empieza la descarga la primera vez que se usa. */
export function useCatalog() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    ensure();
    return () => {
      listeners.delete(l);
    };
  }, []);
  return { names, status };
}

// ---------- Historial: lo que se suele comprar en este móvil ----------

let history: string[] = [];
let historyLoaded = false;

async function loadHistory() {
  if (historyLoaded) return;
  historyLoaded = true;
  try {
    const raw = await AsyncStorage.getItem(HISTORY_KEY);
    history = raw ? JSON.parse(raw) : [];
  } catch {
    history = [];
  }
  notify();
}

export function rememberName(name: string) {
  const k = norm(name);
  history = [tidy(name), ...history.filter((h) => norm(h) !== k)].slice(0, 300);
  AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(history)).catch(() => {});
}

export function useHistory() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    loadHistory();
    return () => {
      listeners.delete(l);
    };
  }, []);
  return history;
}

/**
 * Busca sugerencias: primero lo que soléis comprar, luego lo que empieza por el texto,
 * luego lo que lo contiene. Todas las palabras escritas tienen que aparecer.
 */
export function searchNames(query: string, pools: { names: string[]; source: 'historial' | 'catalogo' }[], limit = 6) {
  const q = norm(query);
  if (q.length < 2) return [];
  const words = q.split(' ');
  const seen = new Set<string>();
  const scored: { name: string; source: 'historial' | 'catalogo'; score: number }[] = [];
  for (const pool of pools) {
    for (const name of pool.names) {
      const n = norm(name);
      if (seen.has(n)) continue;
      if (!words.every((w) => n.includes(w))) continue;
      seen.add(n);
      const score = (pool.source === 'historial' ? 0 : 10) + (n.startsWith(q) ? 0 : 5) + n.length / 100;
      scored.push({ name, source: pool.source, score });
    }
  }
  return scored.sort((a, b) => a.score - b.score).slice(0, limit);
}
