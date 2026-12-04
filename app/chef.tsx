import React, { useMemo, useState } from 'react';
import { Alert, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useFamily } from '../src/context/family';
import { fdb, useFamilyCollection, where } from '../src/lib/data';
import { suggestMeals, type Idea } from '../src/lib/ai';
import { DAY_SHORT, addDays, dateKey, fromKey, weekdayIndex } from '../src/lib/dates';
import { colors } from '../src/theme';
import type { ShopItem } from '../src/types';
import {
  BackLink,
  Button,
  Card,
  Chip,
  ErrorText,
  H1,
  H2,
  InlineAdd,
  Muted,
  Row,
  Screen,
  Txt,
  Wrap,
} from '../src/components/ui';

const PREFS = ['Rápido (menos de 30 min)', 'Sano', 'Para niños', 'Vegetariano', 'Sin horno', 'Aprovechar sobras'];

export default function Chef() {
  const params = useLocalSearchParams<{ date?: string; slot?: 'comida' | 'cena' }>();
  const { familyId, me, members } = useFamily();
  const { items: have } = useFamilyCollection<ShopItem>('shopping', [where('have', '==', true)], 'have');

  const [off, setOff] = useState<Record<string, boolean>>({});
  const [extra, setExtra] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [prefs, setPrefs] = useState<Record<string, boolean>>({ [PREFS[0]]: true });
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Record<number, 'receta' | 'dia' | undefined>>({});
  const [added, setAdded] = useState<Record<number, string>>({});

  const all = useMemo(() => {
    const names = [...new Set([...have.map((h) => h.name), ...extra])];
    return names;
  }, [have, extra]);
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
    setAdded({ ...added, [n]: `${slot === 'comida' ? 'la comida' : 'la cena'} del ${['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'][weekdayIndex(d)]} ${d.getDate()}` });
    setOpen({ ...open, [n]: undefined });
  };

  const saveRecipe = async (idea: Idea) => {
    if (!familyId || !me) return;
    await fdb.add(familyId, 'recipes', {
      name: idea.name,
      minutes: idea.minutes || null,
      servings: members.length || null,
      ingredients: [...idea.uses, ...idea.missing].join('\n'),
      steps: idea.steps.map((s, i) => `${i + 1}. ${s}`).join('\n'),
      memberId: me.id,
    });
    Alert.alert('Guardada', `"${idea.name}" está ahora en Nuestras recetas.`);
  };

  const buyMissing = async (idea: Idea) => {
    if (!familyId || !me || !idea.missing.length) return;
    await Promise.all(
      idea.missing.map((name) => fdb.add(familyId, 'shopping', { name, have: false, byMemberId: me.id, updatedAt: Date.now() }))
    );
    Alert.alert('Hecho', 'Lo que falta está en la lista de la compra.');
  };

  const nextDays = Array.from({ length: 8 }, (_, i) => addDays(new Date(), i));

  return (
    <Screen>
      <BackLink />
      <H1>¿Qué cocinamos?</H1>
      <Muted size={17}>La IA te propone platos con lo que hay en casa.</Muted>

      <Card style={{ gap: 12 }}>
        <H2>Lo que tenemos en casa</H2>
        <Muted size={15}>Sale de lo marcado como comprado. Toca para quitar o poner.</Muted>
        {all.length === 0 ? <Muted>Aún no hay nada marcado como comprado. Escríbelo aquí abajo.</Muted> : null}
        <Wrap>
          {all.map((n) => (
            <Chip
              key={n}
              label={n}
              selected={!off[n]}
              onPress={() => setOff({ ...off, [n]: !off[n] })}
              strong={colors.accent}
              soft={colors.white}
            />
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
      </Card>

      <H2>¿Cómo lo queréis?</H2>
      <Wrap>
        {PREFS.map((p) => (
          <Chip key={p} label={p} selected={!!prefs[p]} onPress={() => setPrefs({ ...prefs, [p]: !prefs[p] })} />
        ))}
      </Wrap>

      <Button icon="sparkles" title={ideas.length ? 'Pedir otras ideas' : 'Pedir ideas'} onPress={ask} loading={busy} />
      <ErrorText>{error}</ErrorText>

      {ideas.map((idea, n) => (
        <Card key={`${idea.name}-${n}`} style={{ gap: 10 }}>
          <Txt bold size={20}>
            {idea.name}
          </Txt>
          <Txt size={16} color={colors.ink2}>
            {idea.minutes} min · {idea.difficulty}
          </Txt>
          <Muted size={15}>Usa: {idea.uses.join(', ')}</Muted>
          {idea.missing.length ? (
            <Txt size={15} color={colors.danger}>
              Falta: {idea.missing.join(', ')}
            </Txt>
          ) : null}

          {added[n] ? (
            <View style={{ backgroundColor: colors.accentSoft, borderRadius: 14, padding: 12 }}>
              <Txt bold size={17} color={colors.accent}>
                ✓ Añadido a {added[n]}
              </Txt>
            </View>
          ) : null}

          {open[n] === 'receta' ? (
            <View style={{ gap: 6 }}>
              {idea.steps.map((s, i) => (
                <Txt key={i} size={17}>
                  {i + 1}. {s}
                </Txt>
              ))}
              <Button variant="soft" title="Guardar en nuestras recetas" onPress={() => saveRecipe(idea)} />
              {idea.missing.length ? (
                <Button variant="outline" icon="cart-outline" title="Añadir lo que falta a la compra" onPress={() => buyMissing(idea)} />
              ) : null}
            </View>
          ) : null}

          {open[n] === 'dia' ? (
            <View style={{ gap: 8 }}>
              <Txt bold size={17}>
                ¿Qué día?
              </Txt>
              {(['comida', 'cena'] as const).map((slot) => (
                <View key={slot} style={{ gap: 6 }}>
                  <Muted size={15}>{slot === 'comida' ? 'Para comer' : 'Para cenar'}</Muted>
                  <Wrap gap={6}>
                    {nextDays.map((d) => (
                      <Button
                        key={dateKey(d) + slot}
                        variant="outline"
                        title={`${DAY_SHORT[weekdayIndex(d)]} ${d.getDate()}`}
                        style={{ minHeight: 48, paddingHorizontal: 12, borderRadius: 12 }}
                        onPress={() => putOnMenu(n, dateKey(d), slot)}
                      />
                    ))}
                  </Wrap>
                </View>
              ))}
            </View>
          ) : null}

          <Row>
            <Button
              variant="outline"
              title={open[n] === 'receta' ? 'Ocultar' : 'Ver receta'}
              style={{ flex: 1, minHeight: 52 }}
              onPress={() => setOpen({ ...open, [n]: open[n] === 'receta' ? undefined : 'receta' })}
            />
            <Button
              variant="soft"
              title="Al menú"
              style={{ flex: 1, minHeight: 52 }}
              onPress={() => {
                if (params.date && params.slot) {
                  putOnMenu(n, params.date, params.slot).then(() => router.back());
                } else setOpen({ ...open, [n]: open[n] === 'dia' ? undefined : 'dia' });
              }}
            />
          </Row>
        </Card>
      ))}
    </Screen>
  );
}
