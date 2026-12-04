import React, { useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { addDoc, collection, deleteDoc, doc, setDoc } from 'firebase/firestore';
import { db } from '../../src/firebase';
import { useAuth } from '../../src/context/auth';
import { useMyAlarms } from '../../src/lib/data';
import { DAY_NAMES, DAY_SHORT } from '../../src/lib/dates';
import { colors } from '../../src/theme';
import type { PersonalAlarm } from '../../src/types';
import { ActionRow, Card, Chip, ErrorText, Field, NavBar, Screen, Section, Stepper, Txt, Wrap } from '../../src/components/ui';

function addMinutes(time: string, n: number) {
  const [h, m] = time.split(':').map(Number);
  const total = (h * 60 + m + n + 24 * 60) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export default function EditarAlarma() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const alarms = useMyAlarms<PersonalAlarm>();
  const existing = id === 'nueva' ? undefined : alarms.find((a) => a.id === id);

  const [title, setTitle] = useState('');
  const [time, setTime] = useState('09:00');
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!existing) return;
    setTitle(existing.title);
    setTime(existing.time);
    setDays(existing.days);
  }, [existing?.id]);

  const save = async () => {
    if (!user) return;
    if (!title.trim()) return setError('Escribe para qué es la alarma.');
    if (!days.length) return setError('Elige al menos un día.');
    const data = { title: title.trim(), time, days: days.slice().sort(), on: existing?.on ?? true };
    try {
      if (existing) await setDoc(doc(db, 'users', user.uid, 'alarms', existing.id), data);
      else await addDoc(collection(db, 'users', user.uid, 'alarms'), data);
      router.back();
    } catch {
      setError('No se ha podido guardar. Revisa la conexión.');
    }
  };

  const remove = () => {
    if (!user || !existing) return;
    Alert.alert('¿Borrar esta alarma?', existing.title, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: async () => {
          await deleteDoc(doc(db, 'users', user.uid, 'alarms', existing.id));
          router.back();
        },
      },
    ]);
  };

  return (
    <Screen top={<NavBar left="cancel" title={existing ? 'Editar alarma' : 'Nueva alarma'} rightLabel="Guardar" onRight={save} />}>
      <ErrorText>{error}</ErrorText>
      <Field label="¿Para qué es?" placeholder="Ej. Tomar la pastilla" value={title} onChangeText={setTitle} />
      <Section title="Hora">
        <View style={{ padding: 12, gap: 12 }}>
          <Wrap>
            {['08:00', '14:00', '21:00'].map((t) => (
              <Chip key={t} label={t} selected={time === t} strong={colors.accent} onPress={() => setTime(t)} />
            ))}
          </Wrap>
          <Stepper label="Otra hora" value={time} onMinus={() => setTime(addMinutes(time, -15))} onPlus={() => setTime(addMinutes(time, 15))} />
        </View>
      </Section>
      <Section title="Días">
        <View style={{ padding: 12, flexDirection: 'row', justifyContent: 'space-between' }}>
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
      </Section>
      {existing ? (
        <Card>
          <ActionRow title="Borrar alarma" icon="trash-outline" danger onPress={remove} last />
        </Card>
      ) : null}
    </Screen>
  );
}
