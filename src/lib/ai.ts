/**
 * Ideas de menú con Gemini (Google), usando su nivel gratuito.
 * La clave se crea gratis en https://aistudio.google.com sin poner tarjeta:
 * si el proyecto no tiene facturación, Google no puede cobrar nada (como mucho,
 * si se pasa el límite gratuito, responde "inténtalo más tarde").
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '';
const MODEL = process.env.EXPO_PUBLIC_GEMINI_MODEL || 'gemini-flash-latest';
const DAILY_LIMIT = 20; // por móvil, para no gastar el cupo gratuito de toda la familia

export type Idea = {
  name: string;
  minutes: number;
  difficulty: string;
  uses: string[];
  missing: string[];
  steps: string[];
};

async function countToday() {
  const key = `casa-en-orden:ia:${new Date().toISOString().slice(0, 10)}`;
  const n = Number((await AsyncStorage.getItem(key)) ?? '0');
  if (n >= DAILY_LIMIT) throw new Error('Por hoy ya se han pedido muchas ideas desde este móvil. Prueba mañana.');
  await AsyncStorage.setItem(key, String(n + 1));
}

function parseIdeas(text: string): Idea[] {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end < 0) return [];
  try {
    const parsed = JSON.parse(text.slice(start, end + 1));
    const list = Array.isArray(parsed?.ideas) ? parsed.ideas : [];
    const strList = (v: unknown) =>
      Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 15) : [];
    return list.slice(0, 4).map((i: any) => ({
      name: String(i?.name ?? 'Plato').slice(0, 80),
      minutes: Math.max(5, Math.min(240, Number(i?.minutes) || 30)),
      difficulty: String(i?.difficulty ?? 'Fácil').slice(0, 20),
      uses: strList(i?.uses),
      missing: strList(i?.missing),
      steps: strList(i?.steps),
    }));
  } catch {
    return [];
  }
}

export async function suggestMeals(ingredients: string[], preferences: string[], people: number): Promise<Idea[]> {
  if (!API_KEY) throw new Error('Falta configurar la IA (EXPO_PUBLIC_GEMINI_API_KEY en el archivo .env).');
  await countToday();

  const prompt =
    `Eres un cocinero de casa en España. Propón 3 platos sencillos y caseros para ${people} personas ` +
    `usando sobre todo estos ingredientes que hay en casa: ${ingredients.join(', ')}. ` +
    `Supón que hay aceite, sal, agua y especias básicas. ` +
    (preferences.length ? `Preferencias: ${preferences.join(', ')}. ` : '') +
    `Responde SOLO con JSON con esta forma: ` +
    `{"ideas":[{"name":"...","minutes":30,"difficulty":"Fácil","uses":["ingrediente de casa"],` +
    `"missing":["lo que haría falta comprar, si algo"],"steps":["paso corto 1","paso corto 2"]}]}. ` +
    `Pasos claros y cortos (máximo 7), en español de España.`;

  let res: Response;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': API_KEY },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.9 },
      }),
    });
  } catch {
    throw new Error('No hay conexión a internet.');
  }
  if (res.status === 429) throw new Error('La IA gratuita está saturada ahora mismo. Prueba en un rato.');
  if (!res.ok) throw new Error('La IA no está disponible ahora. Vuelve a intentarlo en un momento.');

  const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const text = (body.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('');
  const ideas = parseIdeas(text);
  if (!ideas.length) throw new Error('La IA no ha dado ideas válidas. Pide otras.');
  return ideas;
}
