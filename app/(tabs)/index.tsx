import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { useFamily } from '../../src/context/family';
import { useSettings } from '../../src/context/settings';
import { fdb, useFamilyCollection, where } from '../../src/lib/data';
import { dateKey, longDate, tasksOn } from '../../src/lib/dates';
import { colors, colorOf } from '../../src/theme';
import type { Completion, Meal, ShopItem } from '../../src/types';
import {
  Avatar,
  Button,
  Card,
  Check,
  Empty,
  Header,
  IconButton,
  ListRow,
  Muted,
  Screen,
  Section,
  Txt,
} from '../../src/components/ui';

export default function Hoy() {
  const { familyId, me, members, tasks } = useFamily();
  const { readAloud } = useSettings();
  const today = new Date();
  const key = dateKey(today);

  const { items: done } = useFamilyCollection<Completion>('completions', [where('date', '==', key)], key);
  const { items: meals } = useFamilyCollection<Meal>('meals', [where('date', '==', key)], key);
  const { items: need } = useFamilyCollection<ShopItem>('shopping', [where('have', '==', false)], 'need');

  const todayTasks = useMemo(() => tasksOn(tasks, today), [tasks, key]);
  const mine = todayTasks.filter((t) => t.memberId === me?.id);
  const doneIds = new Set(done.map((d) => d.taskId));
  const doneCount = mine.filter((t) => doneIds.has(t.id)).length;
  const pct = mine.length ? Math.round((doneCount / mine.length) * 100) : 0;
  const next = mine.find((t) => !doneIds.has(t.id));

  const toggle = (taskId: string) => {
    if (!familyId || !me) return;
    const id = `${key}_${taskId}`;
    if (doneIds.has(taskId)) fdb.remove(familyId, 'completions', id);
    else fdb.set(familyId, 'completions', id, { taskId, date: key, doneBy: me.id });
  };

  const speak = () => {
    const pending = mine.filter((t) => !doneIds.has(t.id));
    const text = pending.length
      ? `Hoy te quedan ${pending.length} tareas. ` + pending.map((t) => `${t.title}, a las ${t.time}.`).join(' ')
      : 'Has terminado todas tus tareas de hoy. ¡Muy bien!';
    Speech.stop();
    Speech.speak(text, { language: 'es-ES', rate: 0.9 });
  };

  const comida = meals.find((m) => m.slot === 'comida')?.dish;
  const cena = meals.find((m) => m.slot === 'cena')?.dish;

  return (
    <Screen tab>
      <Header
        subtitle={longDate(today)}
        title={me ? `¡Hola, ${me.name}!` : '¡Hola!'}
        right={
          <Pressable accessibilityRole="link" accessibilityLabel="Familia y ajustes" onPress={() => router.push('/familia')}>
            <Avatar name={me?.name ?? '?'} color={me?.color} size={44} />
          </Pressable>
        }
      />

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 }}>
        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Txt size={13} w="bold" color={colors.accentDark}>
            {pct}%
          </Txt>
        </View>
        <View style={{ flex: 1 }}>
          <Txt size={16} w="semibold">
            {doneCount} de {mine.length} tareas hechas
          </Txt>
          <Muted size={14}>{next ? `Siguiente: ${next.title} (${next.time})` : mine.length ? '¡Todo hecho por hoy!' : 'Hoy no tienes tareas'}</Muted>
        </View>
        {readAloud ? <IconButton icon="volume-high-outline" label="Leer mis tareas en voz alta" onPress={speak} color={colors.accent} /> : null}
      </Card>

      <Section
        title="Mis tareas"
        right={
          <Pressable onPress={() => router.push('/tareas')} accessibilityRole="link" hitSlop={8}>
            <Txt size={14} w="semibold" color={colors.accent}>
              Ver todas
            </Txt>
          </Pressable>
        }
      >
        {mine.length === 0 ? <Empty>Hoy no tienes tareas. ¡A descansar!</Empty> : null}
        {mine.map((t, i) => {
          const isDone = doneIds.has(t.id);
          return (
            <ListRow key={t.id} last={i === mine.length - 1}>
              <Check done={isDone} onPress={() => toggle(t.id)} label={(isDone ? 'Desmarcar ' : 'Marcar como hecha: ') + t.title} />
              <Pressable style={{ flex: 1 }} onPress={() => toggle(t.id)} accessibilityElementsHidden importantForAccessibility="no">
                <Txt
                  size={15}
                  w="semibold"
                  color={isDone ? colors.faint : colors.ink}
                  style={isDone ? { textDecorationLine: 'line-through' } : null}
                >
                  {t.title}
                </Txt>
                <Muted>
                  {t.time}
                  {t.alarm ? ' · alarma' : ''}
                </Muted>
              </Pressable>
              <IconButton
                icon="pencil-outline"
                label={`Cambiar o borrar ${t.title}`}
                onPress={() => router.push({ pathname: '/tarea/[id]', params: { id: t.id } })}
              />
            </ListRow>
          );
        })}
      </Section>

      <Section title="Comidas de hoy">
        <ListRow onPress={() => router.push('/comidas')}>
          <Txt size={13} w="semibold" color={colors.muted} style={{ width: 60 }}>
            Comida
          </Txt>
          <Txt size={15} w="medium" style={{ flex: 1 }} color={comida ? colors.ink : colors.faint}>
            {comida ?? 'Sin decidir'}
          </Txt>
        </ListRow>
        <ListRow onPress={() => router.push('/comidas')} last>
          <Txt size={13} w="semibold" color={colors.muted} style={{ width: 60 }}>
            Cena
          </Txt>
          <Txt size={15} w="medium" style={{ flex: 1 }} color={cena ? colors.ink : colors.faint}>
            {cena ?? 'Sin decidir'}
          </Txt>
          <Ionicons name="chevron-forward" size={18} color={colors.faint} />
        </ListRow>
      </Section>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button
          variant="outline"
          icon="cart-outline"
          title={need.length ? `Faltan ${need.length}` : 'Compra'}
          onPress={() => router.push('/compra')}
          style={{ flex: 1 }}
        />
        <Button variant="soft" icon="sparkles-outline" title="¿Qué cocino?" onPress={() => router.push('/chef')} style={{ flex: 1 }} />
      </View>

      <Section title="La familia hoy">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingVertical: 12, paddingHorizontal: 6 }}>
          {members.map((m) => {
            const theirs = todayTasks.filter((t) => t.memberId === m.id);
            const theirsDone = theirs.filter((t) => doneIds.has(t.id)).length;
            return (
              <View key={m.id} style={{ width: '25%', alignItems: 'center', gap: 4, paddingVertical: 4 }}>
                <Avatar name={m.name} color={m.color} />
                <Txt size={13} w="semibold" numberOfLines={1} color={colorOf(m.color).strong}>
                  {m.name}
                </Txt>
                <Muted size={12}>
                  {theirsDone}/{theirs.length}
                </Muted>
              </View>
            );
          })}
        </View>
      </Section>
    </Screen>
  );
}
