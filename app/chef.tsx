import React, { useMemo, useState } from 'react';
import { Alert, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useFamily } from '../src/context/family';
import { fdb, useFamilyCollection } from '../src/lib/data';
import { tidy } from '../src/lib/names';
import { addManyToShopping } from '../src/lib/shopping';
import { suggestMeals, type Idea } from '../src/lib/ai';
import { DAY_SHORT, addDays, dateKey, fromKey, weekdayIndex } from '../src/lib/dates';
import { colors } from '../src/theme';
import type { ShopItem } from '../src/types';
import {
  Button,
  Chip,
  ErrorText,
  InlineAdd,
  ListRow,
  Muted,
  NavBar,
  Row,
  Screen,
  Section,
  Txt,
  Wrap,
} from '../src/components/ui';

const PREFS = ['Rápido', 'Sano', 'Para niños', 'Vegetariano', 'Sin horno', 'Aprovechar sobras'];
const DAY_LOWER = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

export default function Chef() {
  const params = useLocalSearchParams<{ date?: string; slot?: 'comida' | 'cena' }>();
  const { familyId, me, members } = useFamily();
  const { items: allShop } = useFamilyCollection<ShopItem>('shopping');
  const have = allShop.filter((i) => i.have);

  const [off, setOff] = useState<Record<string, boolean>>({});
  const [extra, setExtra] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [prefs, setPrefs] = useState<Record<string, boolean>>({ [PREFS[0]]: true });
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Record<number, 'receta' | 'dia' | undefined>>({});
  const [added, setAdded] = useState<Record<number, string>>({});

  const all = useMemo(() => [...new Set([...have.map((h) => h.name), ...extra])], [have, extra]);
  const selected = all.filter((n) => !off[n]);

  const ask = async () => {
    setError(null);
    if (selected.length < 2) return setError('Marca al menos 2 cosas que tengáis en casa.');
    setBusy(true);
    try {
      const res = await suggestMeals(selected, PREFS.filter((p) => prefs[p]), Math.max(1, members.length));
      setIdeas(res);
      setOpen({});
      setAdded({});
    } catch (e: any) {
      setError(e?.message || 'La IA no ha respondido. Vuelve a intentarlo en un momento.');
    } finally {
      setBusy(false);
    }
  };

  const putOnMenu = async (n: number, date: string, slot: 'comida' | 'cena') => {
    if (!familyId) return;
    await fdb.set(familyId, 'meals', `${date}_${slot}`, { date, slot, dish: ideas[n].name });
    const d = fromKey(date);
    setAdded({ ...added, [n]: `${slot === 'comida' ? 'la comida' : 'la cena'} del ${DAY_LOWER[weekdayIndex(d)]} ${d.getDate()}` });
    setOpen({ ...open, [n]: undefined });
  };

  const saveRecipe = async (idea: Idea) => {
    if (!familyId || !me) return;
    await fdb.add(familyId, 'recipes', {
      name: idea.name,
      minutes: idea.minutes || null,
      servings: members.length || null,
      ingredientList: [...new Set([...idea.uses, ...idea.missing].map(tidy))],
      ingredients: [...idea.uses, ...idea.missing].map(tidy).join('\n'),
      steps: idea.steps.map((s, i) => `${i + 1}. ${s}`).join('\n'),
      memberId: me.id,
    });
    Alert.alert('Guardada', `"${idea.name}" está ahora en Recetas.`);
  };

  const buyMissing = async (idea: Idea) => {
    if (!familyId || !me || !idea.missing.length) return;
    const n = await addManyToShopping(familyId, me.id, allShop, idea.missing);
    Alert.alert('Hecho', n ? `Añadido a la compra: ${n} cosa${n === 1 ? '' : 's'}. Lo que ya estaba no se repite.` : 'Todo eso ya estaba en la lista o en casa.');
  };

  const nextDays = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i));

  return (
    <Screen top={<NavBar title="Ideas con IA" />}>
      <Section title="Lo que hay en casa">
        <View style={{ padding: 12, gap: 10 }}>
          {all.length === 0 ? <Muted size={14}>Aún no hay nada en "En casa". Escribe aquí lo que tengáis.</Muted> : null}
          <Wrap>
            {all.map((n) => (
              <Chip key={n} label={n} selected={!off[n]} strong={colors.accent} onPress={() => setOff({ ...off, [n]: !off[n] })} />
            ))}
          </Wrap>
          <InlineAdd
            placeholder="Otra cosa que haya"
            value={draft}
            onChangeText={setDraft}
            onAdd={() => {
              const n = draft.trim();
              if (n) setExtra([...extra, n]);
              setDraft('');
            }}
          />
          <Muted>Sale de lo que está en "En casa" de la compra. Toca para quitar o poner.</Muted>
        </View>
      </Section>

      <Section title="Preferencias" plain>
        <Wrap>
          {PREFS.map((p) => (
            <Chip key={p} label={p} selected={!!prefs[p]} onPress={() => setPrefs({ ...prefs, [p]: !prefs[p] })} />
          ))}
        </Wrap>
      </Section>

      <Button icon="sparkles" title={ideas.length ? 'Pedir otras ideas' : 'Pedir ideas'} onPress={ask} loading={busy} />
      {busy ? <Muted style={{ textAlign: 'center', marginTop: -8 }}>Pensando… puede tardar unos segundos.</Muted> : null}
      <ErrorText>{error}</ErrorText>

      {ideas.length ? (
        <Section title="Ideas">
          {ideas.map((idea, n) => (
            <ListRow key={`${idea.name}-${n}`} last={n === ideas.length - 1} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6, paddingVertical: 12, paddingRight: 14 }}>
              <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Txt size={16} w="semibold" style={{ flex: 1 }}>
                  {idea.name}
                </Txt>
                <Muted>
                  {idea.minutes} min · {idea.difficulty}
                </Muted>
              </Row>
              <Muted>Usa: {idea.uses.join(', ')}</Muted>
              {idea.missing.length ? (
                <Txt size={13} color={colors.danger}>
                  Falta: {idea.missing.join(', ')}
                </Txt>
              ) : null}

              {added[n] ? (
                <Txt size={14} w="semibold" color={colors.success}>
                  ✓ Añadido a {added[n]}
                </Txt>
              ) : null}

              {open[n] === 'receta' ? (
                <View style={{ gap: 4, marginTop: 4 }}>
                  {idea.steps.map((s, i) => (
                    <Txt key={i} size={14}>
                      {i + 1}. {s}
                    </Txt>
                  ))}
                  <Row style={{ marginTop: 6, flexWrap: 'wrap' }}>
                    <Button size="sm" variant="outline" title="Guardar en recetas" onPress={() => saveRecipe(idea)} />
                    {idea.missing.length ? <Button size="sm" variant="outline" icon="cart-outline" title="Comprar lo que falta" onPress={() => buyMissing(idea)} /> : null}
                  </Row>
                </View>
              ) : null}

              {open[n] === 'dia' ? (
                <View style={{ gap: 8, marginTop: 4 }}>
                  {(['comida', 'cena'] as const).map((slot) => (
                    <View key={slot} style={{ gap: 6 }}>
                      <Muted>{slot === 'comida' ? 'Para comer el…' : 'Para cenar el…'}</Muted>
                      <Wrap>
                        {nextDays.map((d) => (
                          <Chip key={dateKey(d) + slot} label={`${DAY_SHORT[weekdayIndex(d)]} ${d.getDate()}`} onPress={() => putOnMenu(n, dateKey(d), slot)} />
                        ))}
                      </Wrap>
                    </View>
                  ))}
                </View>
              ) : null}

              <Row style={{ marginTop: 4 }}>
                <Button
                  size="sm"
                  variant="outline"
                  title={open[n] === 'receta' ? 'Ocultar' : 'Ver receta'}
                  onPress={() => setOpen({ ...open, [n]: open[n] === 'receta' ? undefined : 'receta' })}
                />
                <Button
                  size="sm"
                  variant="soft"
                  title="Añadir al menú"
                  onPress={() => {
                    if (params.date && params.slot) putOnMenu(n, params.date, params.slot).then(() => router.back());
                    else setOpen({ ...open, [n]: open[n] === 'dia' ? undefined : 'dia' });
                  }}
                />
              </Row>
            </ListRow>
          ))}
        </Section>
      ) : null}
    </Screen>
  );
}
