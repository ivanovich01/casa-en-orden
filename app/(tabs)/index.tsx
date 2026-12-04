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
import { Avatar, Button, Card, CheckButton, Empty, H1, H2, Muted, Row, Screen, Txt } from '../../src/components/ui';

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
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Muted size={17}>{longDate(today)}</Muted>
          <H1>¡Hola{me ? `, ${me.name}` : ''}!</H1>
        </View>
        <Pressable accessibilityRole="link" accessibilityLabel="Mi perfil" onPress={() => router.push('/perfil')}>
          <Avatar name={me?.name ?? '?'} color={me?.color} size={56} />
        </Pressable>
      </Row>

      <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
        <H2>Mis tareas de hoy</H2>
        <Muted>
          {doneCount} de {mine.length} hechas
        </Muted>
      </Row>
      <View style={{ height: 10, backgroundColor: colors.line, borderRadius: 5, overflow: 'hidden' }}>
        <View
          style={{
            height: '100%',
            width: `${mine.length ? Math.round((doneCount / mine.length) * 100) : 0}%`,
            backgroundColor: colors.accent,
          }}
        />
      </View>
      {readAloud ? <Button variant="soft" icon="volume-high-outline" title="Leer mis tareas" onPress={speak} /> : null}
      {mine.length === 0 ? <Empty>Hoy no tienes tareas. ¡A descansar!</Empty> : null}
      {mine.map((t) => (
        <CheckButton
          key={t.id}
          done={doneIds.has(t.id)}
          title={t.title}
          subtitle={`${t.time}${t.alarm ? ' · con alarma' : ''}`}
          onPress={() => toggle(t.id)}
          onLongPress={() => router.push({ pathname: '/tarea/[id]', params: { id: t.id } })}
        />
      ))}
      <Button variant="ghost" title="Ver el tablón de toda la familia →" onPress={() => router.push('/tareas')} />

      <Card style={{ gap: 12 }}>
        <H2>Hoy comemos</H2>
        <Row gap={12}>
          <Txt bold size={15} color={colors.muted} style={{ width: 76 }}>
            COMIDA
          </Txt>
          <Txt size={19} style={{ flex: 1 }}>
            {comida ?? 'Sin decidir'}
          </Txt>
        </Row>
        <View style={{ height: 1, backgroundColor: colors.line }} />
        <Row gap={12}>
          <Txt bold size={15} color={colors.muted} style={{ width: 76 }}>
            CENA
          </Txt>
          <Txt size={19} style={{ flex: 1 }}>
            {cena ?? 'Sin decidir'}
          </Txt>
        </Row>
        <Button variant="ghost" title="Ver el menú de la semana →" onPress={() => router.push('/comidas')} />
      </Card>

      <Row gap={12} style={{ alignItems: 'stretch' }}>
        <Tile
          icon="cart-outline"
          bg="#FDF0E3"
          fg="#9A440D"
          title="Lista de la compra"
          sub={need.length ? `Faltan ${need.length} cosas` : 'No falta nada'}
          onPress={() => router.push('/compra')}
        />
        <Tile
          icon="sparkles-outline"
          bg={colors.accentSoft}
          fg={colors.accent}
          title="¿Qué cocino?"
          sub="Pide ideas a la IA"
          onPress={() => router.push('/chef')}
        />
      </Row>

      <H2 style={{ marginTop: 4 }}>La familia hoy</H2>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {members.map((m) => {
          const c = colorOf(m.color);
          const theirs = todayTasks.filter((t) => t.memberId === m.id);
          const theirsDone = theirs.filter((t) => doneIds.has(t.id)).length;
          return (
            <View
              key={m.id}
              style={{ backgroundColor: c.soft, borderRadius: 16, padding: 12, minWidth: '30%', flexGrow: 1, alignItems: 'center' }}
            >
              <Txt bold size={17} color={c.strong}>
                {m.name}
              </Txt>
              <Txt size={15} color={colors.ink2}>
                {theirsDone}/{theirs.length} hechas
              </Txt>
            </View>
          );
        })}
      </View>
    </Screen>
  );
}

function Tile({
  icon,
  bg,
  fg,
  title,
  sub,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  bg: string;
  fg: string;
  title: string;
  sub: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{ flex: 1, backgroundColor: bg, borderRadius: 20, padding: 16, gap: 6, minHeight: 124 }}
    >
      <Ionicons name={icon} size={32} color={fg} />
      <Txt bold size={18}>
        {title}
      </Txt>
      <Txt size={15} color={colors.ink2}>
        {sub}
      </Txt>
    </Pressable>
  );
}
