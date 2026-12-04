import React, { useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useFamily } from '../../src/context/family';
import { fdb } from '../../src/lib/data';
import { DAY_NAMES, DAY_SHORT, MONTHS, addDays, dateKey, fromKey, weekdayIndex } from '../../src/lib/dates';
import { TASK_ALARM_MINUTES_BEFORE } from '../../src/lib/notifications';
import { colors, colorOf } from '../../src/theme';
import {
  BackLink,
  Button,
  Chip,
  ErrorText,
  Field,
  H1,
  H2,
  Row,
  Screen,
  Segmented,
  Stepper,
  ToggleRow,
  Txt,
  Wrap,
} from '../../src/components/ui';

const IDEAS = ['Sacar la basura', 'Fregar', 'Aspirar', 'Poner lavadora', 'Tender la ropa', 'Hacer la compra', 'Limpiar el baño'];
const PRESETS = [
  { label: 'Por la mañana', time: '09:00' },
  { label: 'Al mediodía', time: '14:00' },
  { label: 'Por la tarde', time: '18:00' },
  { label: 'Por la noche', time: '21:00' },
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
  const [monthDay, setMonthDay] = useState(baseDate.getDate());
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
    <Screen footer={<Button icon="checkmark" title="Guardar tarea" onPress={save} loading={busy} />}>
      <BackLink />
      <H1>{isNew ? 'Nueva tarea' : 'Cambiar tarea'}</H1>

      <Field label="1. ¿Qué hay que hacer?" placeholder="Escribe la tarea" value={title} onChangeText={setTitle} />
      {isNew ? (
        <Wrap>
          {IDEAS.map((i) => (
            <Chip key={i} label={i} onPress={() => setTitle(i)} />
          ))}
        </Wrap>
      ) : null}

      <H2>2. ¿Quién lo hace?</H2>
      <Wrap gap={10}>
        {members.map((m) => {
          const c = colorOf(m.color);
          const on = memberId === m.id;
          return (
            <Pressable
              key={m.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => setMemberId(m.id)}
              style={{
                minWidth: '47%',
                flexGrow: 1,
                height: 60,
                borderRadius: 16,
                borderWidth: 3,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: on ? c.strong : c.soft,
                borderColor: on ? c.strong : c.soft,
              }}
            >
              <Txt bold size={19} color={on ? colors.white : c.strong}>
                {m.name}
              </Txt>
            </Pressable>
          );
        })}
      </Wrap>

      <H2>3. ¿Cuándo?</H2>
      <Segmented
        options={[
          { value: 'semana', label: 'Cada semana' },
          { value: 'mes', label: 'Cada mes' },
          { value: 'una', label: 'Una vez' },
        ]}
        value={repeat}
        onChange={setRepeat}
      />
      {repeat === 'semana' ? (
        <>
          <View style={{ flexDirection: 'row', gap: 5 }}>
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
                    flex: 1,
                    height: 54,
                    borderRadius: 14,
                    borderWidth: 2,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: on ? colors.accent : colors.white,
                    borderColor: on ? colors.accent : colors.lineStrong,
                  }}
                >
                  <Txt bold size={18} color={on ? colors.white : colors.ink}>
                    {d}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
          <Row>
            <Button variant="outline" title="Todos los días" style={{ flex: 1, minHeight: 50 }} onPress={() => setDays([0, 1, 2, 3, 4, 5, 6])} />
            <Button variant="outline" title="Lunes a viernes" style={{ flex: 1, minHeight: 50 }} onPress={() => setDays([0, 1, 2, 3, 4])} />
          </Row>
        </>
      ) : null}
      {repeat === 'mes' ? (
        <Stepper
          label={`El día ${monthDay} de cada mes`}
          onMinus={() => setMonthDay(monthDay <= 1 ? 28 : monthDay - 1)}
          onPlus={() => setMonthDay(monthDay >= 28 ? 1 : monthDay + 1)}
        />
      ) : null}
      {repeat === 'una' ? (
        <Stepper
          label={`${DAY_NAMES[weekdayIndex(once)]} ${once.getDate()} de ${MONTHS[once.getMonth()]}`}
          onMinus={() => setOnceDate(dateKey(addDays(once, -1)))}
          onPlus={() => setOnceDate(dateKey(addDays(once, 1)))}
        />
      ) : null}

      <H2>4. ¿A qué hora?</H2>
      <Wrap gap={10}>
        {PRESETS.map((p) => {
          const on = time === p.time;
          return (
            <Pressable
              key={p.time}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => setTime(p.time)}
              style={{
                minWidth: '47%',
                flexGrow: 1,
                height: 74,
                borderRadius: 16,
                borderWidth: 3,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: on ? colors.accentSoft : colors.white,
                borderColor: on ? colors.accent : colors.line,
              }}
            >
              <Txt size={16} color={on ? colors.accent : colors.ink}>
                {p.label}
              </Txt>
              <Txt bold size={22} color={on ? colors.accent : colors.ink}>
                {p.time}
              </Txt>
            </Pressable>
          );
        })}
      </Wrap>
      <Stepper
        label={`Otra hora: ${time}`}
        onMinus={() => setTime(addMinutes(time, -15))}
        onPlus={() => setTime(addMinutes(time, 15))}
      />

      <ToggleRow
        title="Avisar con alarma"
        subtitle={`Suena ${TASK_ALARM_MINUTES_BEFORE} minutos antes en el móvil de quien la hace`}
        value={alarm}
        onChange={setAlarm}
      />
      <ErrorText>{error}</ErrorText>
      {existing ? <Button variant="danger" icon="trash-outline" title="Borrar tarea" onPress={remove} /> : null}
    </Screen>
  );
}
