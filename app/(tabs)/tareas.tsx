import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFamily } from '../../src/context/family';
import { fdb, useFamilyCollection, where } from '../../src/lib/data';
import {
  DAY_NAMES,
  DAY_SHORT,
  MONTHS,
  addDays,
  dateKey,
  monthGrid,
  sameDay,
  startOfWeek,
  tasksOn,
  weekdayIndex,
} from '../../src/lib/dates';
import { colors, colorOf } from '../../src/theme';
import type { Completion } from '../../src/types';
import { Button, Chip, CheckButton, Empty, H1, H2, Muted, PersonTag, Row, Segmented, Txt, s } from '../../src/components/ui';

export default function Tareas() {
  const { familyId, me, members, tasks, memberById } = useFamily();
  const [view, setView] = useState<'semana' | 'mes'>('semana');
  const [who, setWho] = useState<string>('todos');
  const [selected, setSelected] = useState(new Date());
  const [monthCursor, setMonthCursor] = useState(new Date());

  const selKey = dateKey(selected);
  const { items: done } = useFamilyCollection<Completion>('completions', [where('date', '==', selKey)], selKey);
  const doneIds = new Set(done.map((d) => d.taskId));

  const filtered = useMemo(() => (who === 'todos' ? tasks : tasks.filter((t) => t.memberId === who)), [tasks, who]);
  const list = tasksOn(filtered, selected);
  const weekStart = startOfWeek(selected);
  const today = new Date();

  const toggle = (taskId: string) => {
    if (!familyId || !me) return;
    const id = `${selKey}_${taskId}`;
    if (doneIds.has(taskId)) fdb.remove(familyId, 'completions', id);
    else fdb.set(familyId, 'completions', id, { taskId, date: selKey, doneBy: me.id });
  };

  const changeMonth = (n: number) => {
    const d = new Date(monthCursor.getFullYear(), monthCursor.getMonth() + n, 1);
    setMonthCursor(d);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={[s.screen, { paddingBottom: 120 }]}>
        <H1>Tablón de tareas</H1>
        <Segmented
          options={[
            { value: 'semana', label: 'Semana' },
            { value: 'mes', label: 'Mes' },
          ]}
          value={view}
          onChange={setView}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <Chip label="Todos" selected={who === 'todos'} onPress={() => setWho('todos')} />
          {members.map((m) => {
            const c = colorOf(m.color);
            return (
              <Chip
                key={m.id}
                label={m.name}
                selected={who === m.id}
                onPress={() => setWho(m.id)}
                strong={c.strong}
                soft={c.soft}
              />
            );
          })}
        </ScrollView>

        {view === 'semana' ? (
          <>
            <Row style={{ justifyContent: 'space-between' }}>
              <ArrowBtn dir="back" label="Semana anterior" onPress={() => setSelected(addDays(selected, -7))} />
              <Txt bold size={17}>
                {weekStart.getDate()} {MONTHS[weekStart.getMonth()].slice(0, 3)} – {addDays(weekStart, 6).getDate()}{' '}
                {MONTHS[addDays(weekStart, 6).getMonth()].slice(0, 3)}
              </Txt>
              <ArrowBtn dir="forward" label="Semana siguiente" onPress={() => setSelected(addDays(selected, 7))} />
            </Row>
            <View style={{ flexDirection: 'row', gap: 5 }}>
              {Array.from({ length: 7 }, (_, i) => {
                const d = addDays(weekStart, i);
                const on = sameDay(d, selected);
                const isToday = sameDay(d, today);
                return (
                  <Pressable
                    key={i}
                    accessibilityRole="button"
                    accessibilityLabel={`${DAY_NAMES[i]} ${d.getDate()}`}
                    accessibilityState={{ selected: on }}
                    onPress={() => setSelected(d)}
                    style={{
                      flex: 1,
                      height: 70,
                      borderRadius: 16,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 2,
                      backgroundColor: on ? colors.accent : colors.white,
                      borderColor: on || isToday ? colors.accent : colors.line,
                    }}
                  >
                    <Txt bold size={14} color={on ? colors.white : colors.ink}>
                      {DAY_SHORT[i]}
                    </Txt>
                    <Txt bold size={20} color={on ? colors.white : colors.ink}>
                      {d.getDate()}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : (
          <View style={[s.card, { paddingHorizontal: 8 }]}>
            <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}>
              <ArrowBtn dir="back" label="Mes anterior" onPress={() => changeMonth(-1)} />
              <Txt bold size={20}>
                {MONTHS[monthCursor.getMonth()][0].toUpperCase() + MONTHS[monthCursor.getMonth()].slice(1)}{' '}
                {monthCursor.getFullYear()}
              </Txt>
              <ArrowBtn dir="forward" label="Mes siguiente" onPress={() => changeMonth(1)} />
            </Row>
            <View style={{ flexDirection: 'row' }}>
              {DAY_SHORT.map((d) => (
                <Txt key={d} bold size={14} color={colors.muted} style={{ flex: 1, textAlign: 'center' }}>
                  {d}
                </Txt>
              ))}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
              {monthGrid(monthCursor.getFullYear(), monthCursor.getMonth()).map((d, i) => {
                if (!d) return <View key={i} style={{ width: `${100 / 7}%`, height: 52 }} />;
                const on = sameDay(d, selected);
                const whoThatDay = [...new Set(tasksOn(filtered, d).map((t) => t.memberId))].slice(0, 4);
                return (
                  <View key={i} style={{ width: `${100 / 7}%`, padding: 2 }}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${d.getDate()} de ${MONTHS[d.getMonth()]}`}
                      accessibilityState={{ selected: on }}
                      onPress={() => setSelected(d)}
                      style={{
                        height: 50,
                        borderRadius: 12,
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 3,
                        borderWidth: 2,
                        backgroundColor: on ? colors.accent : colors.white,
                        borderColor: on || sameDay(d, today) ? colors.accent : colors.white,
                      }}
                    >
                      <Txt bold size={16} color={on ? colors.white : colors.ink}>
                        {d.getDate()}
                      </Txt>
                      <View style={{ flexDirection: 'row', gap: 2, height: 5 }}>
                        {whoThatDay.map((mid) => (
                          <View
                            key={mid}
                            style={{
                              width: 6,
                              height: 5,
                              borderRadius: 3,
                              backgroundColor: on ? colors.white : colorOf(memberById(mid)?.color).strong,
                            }}
                          />
                        ))}
                      </View>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
          <H2>
            {sameDay(selected, today) ? 'Hoy, ' : ''}
            {DAY_NAMES[weekdayIndex(selected)]} {selected.getDate()}
          </H2>
          <Muted>{list.length} tareas</Muted>
        </Row>
        <Muted size={15}>Toca para marcar como hecha. Mantén pulsado para cambiarla.</Muted>
        {list.length === 0 ? <Empty>Nada para este día.</Empty> : null}
        {list.map((t) => {
          const m = memberById(t.memberId);
          return (
            <CheckButton
              key={t.id}
              done={doneIds.has(t.id)}
              title={t.title}
              subtitle={t.time + (t.alarm ? ' · alarma' : '')}
              onPress={() => toggle(t.id)}
              onLongPress={() => router.push({ pathname: '/tarea/[id]', params: { id: t.id } })}
              right={m ? <PersonTag name={m.name} color={m.color} /> : null}
            />
          );
        })}
      </ScrollView>
      <View style={{ position: 'absolute', left: 20, right: 20, bottom: 16 }}>
        <Button
          icon="add"
          title="Añadir tarea"
          onPress={() => router.push({ pathname: '/tarea/[id]', params: { id: 'nueva', date: selKey } })}
        />
      </View>
    </SafeAreaView>
  );
}

function ArrowBtn({ dir, label, onPress }: { dir: 'back' | 'forward'; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        width: 48,
        height: 48,
        borderRadius: 14,
        backgroundColor: colors.white,
        borderWidth: 2,
        borderColor: colors.line,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={dir === 'back' ? 'chevron-back' : 'chevron-forward'} size={24} color={colors.ink} />
    </Pressable>
  );
}
