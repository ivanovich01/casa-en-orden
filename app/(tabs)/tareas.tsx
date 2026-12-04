import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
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
import {
  Button,
  Card,
  Check,
  Chip,
  Empty,
  Header,
  IconButton,
  ListRow,
  Muted,
  PersonLabel,
  Row,
  Screen,
  Section,
  Segmented,
  Txt,
} from '../../src/components/ui';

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

  const shortMonth = (d: Date) => MONTHS[d.getMonth()].slice(0, 3);
  const monthName = MONTHS[monthCursor.getMonth()];

  return (
    <Screen tab>
      <Header
        title="Tareas"
        right={
          <Button
            size="sm"
            icon="add"
            title="Añadir"
            onPress={() => router.push({ pathname: '/tarea/[id]', params: { id: 'nueva', date: selKey } })}
          />
        }
      />

      <Segmented
        options={[
          { value: 'semana', label: 'Semana' },
          { value: 'mes', label: 'Mes' },
        ]}
        value={view}
        onChange={setView}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 6 }}>
        <Chip label="Todos" selected={who === 'todos'} onPress={() => setWho('todos')} />
        {members.map((m) => (
          <Chip key={m.id} label={m.name} dot={colorOf(m.color).strong} selected={who === m.id} onPress={() => setWho(m.id)} />
        ))}
      </ScrollView>

      {view === 'semana' ? (
        <Card style={{ paddingVertical: 8, paddingHorizontal: 6 }}>
          <Row style={{ justifyContent: 'space-between', paddingBottom: 6 }}>
            <IconButton icon="chevron-back" label="Semana anterior" color={colors.ink} onPress={() => setSelected(addDays(selected, -7))} />
            <Txt size={15} w="semibold">
              {weekStart.getDate()} {shortMonth(weekStart)} – {addDays(weekStart, 6).getDate()} {shortMonth(addDays(weekStart, 6))}
            </Txt>
            <IconButton icon="chevron-forward" label="Semana siguiente" color={colors.ink} onPress={() => setSelected(addDays(selected, 7))} />
          </Row>
          <View style={{ flexDirection: 'row', gap: 3 }}>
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
                    height: 52,
                    borderRadius: 10,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1.5,
                    backgroundColor: on ? colors.accent : 'transparent',
                    borderColor: on ? colors.accent : isToday ? colors.accent : 'transparent',
                  }}
                >
                  <Txt size={12} w="semibold" color={on ? colors.white : colors.muted}>
                    {DAY_SHORT[i]}
                  </Txt>
                  <Txt size={16} w="bold" color={on ? colors.white : colors.ink}>
                    {d.getDate()}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
        </Card>
      ) : (
        <Card style={{ paddingVertical: 8, paddingHorizontal: 6 }}>
          <Row style={{ justifyContent: 'space-between', paddingBottom: 4 }}>
            <IconButton
              icon="chevron-back"
              label="Mes anterior"
              color={colors.ink}
              onPress={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1))}
            />
            <Txt size={15} w="semibold">
              {monthName[0].toUpperCase() + monthName.slice(1)} {monthCursor.getFullYear()}
            </Txt>
            <IconButton
              icon="chevron-forward"
              label="Mes siguiente"
              color={colors.ink}
              onPress={() => setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1))}
            />
          </Row>
          <View style={{ flexDirection: 'row' }}>
            {DAY_SHORT.map((d) => (
              <Txt key={d} size={12} w="semibold" color={colors.muted} style={{ flex: 1, textAlign: 'center' }}>
                {d}
              </Txt>
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>
            {monthGrid(monthCursor.getFullYear(), monthCursor.getMonth()).map((d, i) => {
              if (!d) return <View key={i} style={{ width: `${100 / 7}%`, height: 42 }} />;
              const on = sameDay(d, selected);
              const whoThatDay = [...new Set(tasksOn(filtered, d).map((t) => t.memberId))].slice(0, 4);
              return (
                <View key={i} style={{ width: `${100 / 7}%`, padding: 1 }}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${d.getDate()} de ${MONTHS[d.getMonth()]}`}
                    accessibilityState={{ selected: on }}
                    onPress={() => setSelected(d)}
                    style={{
                      height: 40,
                      borderRadius: 8,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 2,
                      borderWidth: 1.5,
                      backgroundColor: on ? colors.accent : 'transparent',
                      borderColor: on || sameDay(d, today) ? colors.accent : 'transparent',
                    }}
                  >
                    <Txt size={14} w="semibold" color={on ? colors.white : colors.ink}>
                      {d.getDate()}
                    </Txt>
                    <View style={{ flexDirection: 'row', gap: 2, height: 4 }}>
                      {whoThatDay.map((mid) => (
                        <View
                          key={mid}
                          style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: on ? colors.white : colorOf(memberById(mid)?.color).strong }}
                        />
                      ))}
                    </View>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </Card>
      )}

      <Section
        title={`${sameDay(selected, today) ? 'Hoy · ' : ''}${DAY_NAMES[weekdayIndex(selected)]} ${selected.getDate()}`}
        right={<Muted>{list.length} tareas</Muted>}
      >
        {list.length === 0 ? <Empty>Nada para este día.</Empty> : null}
        {list.map((t, i) => {
          const m = memberById(t.memberId);
          const isDone = doneIds.has(t.id);
          return (
            <ListRow key={t.id} last={i === list.length - 1}>
              <Check done={isDone} onPress={() => toggle(t.id)} label={(isDone ? 'Desmarcar ' : 'Marcar como hecha: ') + t.title} />
              <Pressable style={{ flex: 1 }} onPress={() => toggle(t.id)} importantForAccessibility="no" accessibilityElementsHidden>
                <Txt size={15} w="semibold" color={isDone ? colors.faint : colors.ink} style={isDone ? { textDecorationLine: 'line-through' } : null}>
                  {t.title}
                </Txt>
                <Row gap={8}>
                  <Muted>{t.time}</Muted>
                  {m ? <PersonLabel name={m.name} color={m.color} /> : null}
                </Row>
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
    </Screen>
  );
}
