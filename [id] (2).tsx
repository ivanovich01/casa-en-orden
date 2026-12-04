import React, { useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useFamily } from '../../src/context/family';
import { fdb } from '../../src/lib/data';
import { DAY_NAMES, DAY_SHORT, MONTHS, addDays, dateKey, fromKey, weekdayIndex } from '../../src/lib/dates';
import { TASK_ALARM_MINUTES_BEFORE } from '../../src/lib/notifications';
import { colors, colorOf } from '../../src/theme';
import {
  ActionRow,
  Card,
  Chip,
  ErrorText,
  Field,
  NavBar,
  Screen,
  Section,
  Segmented,
  Stepper,
  ToggleRow,
  Txt,
  Wrap,
} from '../../src/components/ui';

const IDEAS = ['Sacar la basura', 'Fregar', 'Aspirar', 'Poner lavadora', 'Tender la ropa', 'Hacer la compra'];
const PRESETS = [
  { label: 'Mañana', time: '09:00' },
  { label: 'Mediodía', time: '14:00' },
  { label: 'Tarde', time: '18:00' },
  { label: 'Noche', time: '21:00' },
];

function addMinutes(time: string, n: number) {
  const [h, m] = time.split(':').map(Number);
  const total = (h * 60 + m + n + 24 * 60) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export default function EditarTarea() {
  const params = useLocalSearchParams<{ id: string; date?: string }>();
  const isNew = params.id === 'nueva';
  const { familyId, me, members, tasks } = useFamily();
  const existing = isNew ? undefined : tasks.find((t) => t.id === params.id);
  const baseDate = params.date ? fromKey(params.date) : new Date();

  const [title, setTitle] = useState('');
  const [memberId, setMemberId] = useState<string | null>(me?.id ?? null);
  const [repeat, setRepeat] = useState<'semana' | 'mes' | 'una'>('semana');
  const [days, setDays] = useState<number[]>([weekdayIndex(baseDate)]);
  const [monthDay, setMonthDay] = useState(Math.min(baseDate.getDate(), 28));
  const [onceDate, setOnceDate] = useState(dateKey(baseDate));
  const [time, setTime] = useState('09:00');
  const [alarm, setAlarm] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!existing) return;
    setTitle(existing.title);
    setMemberId(existing.memberId);
    setTime(existing.time);
    setAlarm(existing.alarm);
    if (existing.onceDate) {
      setRepeat('una');
      setOnceDate(existing.onceDate);
    } else if (existing.monthDay) {
      setRepeat('mes');
      setMonthDay(existing.monthDay);
    } else {
      setRepeat('semana');
      setDays(existing.days);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existing?.id]);

  const save = async () => {
    setError(null);
    if (!familyId || !me) return;
    if (!title.trim()) return setError('Escribe qué hay que hacer.');
    if (!memberId) return setError('Elige quién lo hace.');
    if (repeat === 'semana' && days.length === 0) return setError('Elige al menos un día.');
    const data = {
      title: title.trim(),
      memberId,
      days: repeat === 'semana' ? days.slice().sort() : [],
      monthDay: repeat === 'mes' ? monthDay : null,
      onceDate: repeat === 'una' ? onceDate : null,
      time,
      alarm,
      createdBy: existing?.createdBy ?? me.id,
      updatedBy: me.id,
    };
    setBusy(true);
    try {
      if (existing) await fdb.update(familyId, 'tasks', existing.id, data);
      else await fdb.add(familyId, 'tasks', data);
      router.back();
    } catch {
      setError('No se ha podido guardar. Revisa la conexión.');
    } finally {
      setBusy(false);
    }
  };

  const remove = () => {
    if (!familyId || !existing) return;
    Alert.alert('¿Borrar esta tarea?', `"${existing.title}" desaparecerá para toda la familia.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: async () => {
          await fdb.remove(familyId, 'tasks', existing.id);
          router.back();
        },
      },
    ]);
  };

  const once = fromKey(onceDate);

  return (
    <Screen
      top={
        <NavBar
          left="cancel"
          title={isNew ? 'Nueva tarea' : 'Editar tarea'}
          rightLabel="Guardar"
          onRight={save}
          rightBusy={busy}
        />
      }
    >
      <ErrorText>{error}</ErrorText>

      <View style={{ gap: 8 }}>
        <Field label="Tarea" placeholder="¿Qué hay que hacer?" value={title} onChangeText={setTitle} />
        {isNew && !title ? (
          <Wrap>
            {IDEAS.map((i) => (
              <Chip key={i} label={i} onPress={() => setTitle(i)} />
            ))}
          </Wrap>
        ) : null}
      </View>

      <Section title="¿Quién?" plain>
        <Wrap>
          {members.map((m) => {
            const c = colorOf(m.color);
            return (
              <Chip
                key={m.id}
                label={m.name}
                dot={c.strong}
                strong={c.strong}
                selected={memberId === m.id}
                onPress={() => setMemberId(m.id)}
              />
            );
          })}
        </Wrap>
      </Section>

      <Section title="¿Cuándo?">
        <View style={{ padding: 12, gap: 12 }}>
          <Segmented
            inner
            options={[
              { value: 'semana', label: 'Cada semana' },
              { value: 'mes', label: 'Cada mes' },
              { value: 'una', label: 'Una vez' },
            ]}
            value={repeat}
            onChange={setRepeat}
          />
          {repeat === 'semana' ? (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              {DAY_SHORT.map((d, i) => {
                const on = days.includes(i);
                return (
                  <Pressable
                    key={d}
                    accessibilityRole="checkbox"
                    accessibilityLabel={DAY_NAMES[i]}
                    accessibilityState={{ checked: on }}
                    onPress={() => setDays(on ? days.filter((x) => x !== i) : [...days, i])}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      borderWidth: 1,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: on ? colors.accent : colors.white,
                      borderColor: on ? colors.accent : colors.lineStrong,
                    }}
                  >
                    <Txt size={14} w="semibold" color={on ? colors.white : colors.ink}>
                      {d}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          {repeat === 'semana' ? (
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Chip label="Todos los días" onPress={() => setDays([0, 1, 2, 3, 4, 5, 6])} />
              <Chip label="Lunes a viernes" onPress={() => setDays([0, 1, 2, 3, 4])} />
            </View>
          ) : null}
          {repeat === 'mes' ? (
            <Stepper
              label="Día del mes"
              value={String(monthDay)}
              onMinus={() => setMonthDay(monthDay <= 1 ? 28 : monthDay - 1)}
              onPlus={() => setMonthDay(monthDay >= 28 ? 1 : monthDay + 1)}
            />
          ) : null}
          {repeat === 'una' ? (
            <Stepper
              label="Día"
              value={`${DAY_SHORT[weekdayIndex(once)]} ${once.getDate()} ${MONTHS[once.getMonth()].slice(0, 3)}`}
              onMinus={() => setOnceDate(dateKey(addDays(once, -1)))}
              onPlus={() => setOnceDate(dateKey(addDays(once, 1)))}
            />
          ) : null}
        </View>
      </Section>

      <Section title="Hora">
        <View style={{ padding: 12, gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {PRESETS.map((p) => {
              const on = time === p.time;
              return (
                <Pressable
                  key={p.time}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => setTime(p.time)}
                  style={{
                    flex: 1,
                    height: 52,
                    borderRadius: 10,
                    borderWidth: on ? 1.5 : 1,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: on ? colors.accentSoft : colors.white,
                    borderColor: on ? colors.accent : colors.segment,
                  }}
                >
                  <Txt size={12} color={on ? colors.accentDark : colors.muted} numberOfLines={1} adjustsFontSizeToFit>
                    {p.label}
                  </Txt>
                  <Txt size={15} w="bold" color={on ? colors.accentDark : colors.ink}>
                    {p.time}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
          <Stepper label="Otra hora" value={time} onMinus={() => setTime(addMinutes(time, -15))} onPlus={() => setTime(addMinutes(time, 15))} />
        </View>
      </Section>

      <Card>
        <ToggleRow
          title="Alarma"
          subtitle={`${TASK_ALARM_MINUTES_BEFORE} minutos antes, en el móvil de quien la hace`}
          value={alarm}
          onChange={setAlarm}
          last={!existing}
        />
        {existing ? <ActionRow title="Borrar tarea" icon="trash-outline" danger onPress={remove} last /> : null}
      </Card>
    </Screen>
  );
}
