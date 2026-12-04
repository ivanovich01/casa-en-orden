import React, { useState } from 'react';
import { View } from 'react-native';
import { pendingIntent } from '../../src/context/auth';
import { createFamily } from '../../src/lib/family-actions';
import { personColors } from '../../src/theme';
import { Avatar, Button, ErrorText, Field, IconButton, InlineAdd, ListRow, Muted, NavBar, Screen, Section, Txt } from '../../src/components/ui';

const colorFor = (i: number) => personColors[i % (personColors.length - 1)].id;

export default function CrearFamilia() {
  const [familyName, setFamilyName] = useState('');
  const [myName, setMyName] = useState('');
  const [others, setOthers] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const add = () => {
    const n = draft.trim();
    if (!n) return;
    setOthers((o) => [...o, n]);
    setDraft('');
  };

  const create = async () => {
    setError(null);
    if (!familyName.trim()) return setError('Escribe el nombre de la familia.');
    if (!myName.trim()) return setError('Escribe tu nombre.');
    setBusy(true);
    try {
      const members = [myName.trim(), ...others].map((name, i) => ({ name, color: colorFor(i) }));
      pendingIntent.justCreated = true;
      pendingIntent.next = null;
      await createFamily(familyName.trim(), members);
      // Al guardarse, la app te lleva sola a "Familia", con el código para invitar.
    } catch (e: any) {
      pendingIntent.justCreated = false;
      setError(e?.message || 'No se ha podido crear la familia. Revisa la conexión.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen top={<NavBar title="Crear familia" />} footer={<Button title="Crear familia" onPress={create} loading={busy} />}>
      <ErrorText>{error}</ErrorText>
      <Field label="Nombre de la familia" placeholder="Ej. Familia García" value={familyName} onChangeText={setFamilyName} />
      <Field label="Tu nombre" placeholder="Cómo te llaman en casa" value={myName} onChangeText={setMyName} />
      <View style={{ gap: 6 }}>
        <Section title="¿Quién más vive en casa?">
          {others.length === 0 ? (
            <Txt size={14} color="#66666E" style={{ padding: 14 }}>
              Añade a los demás aquí abajo.
            </Txt>
          ) : null}
          {others.map((name, i) => (
            <ListRow key={`${name}-${i}`} last={i === others.length - 1}>
              <Avatar name={name} color={colorFor(i + 1)} />
              <Txt size={15} w="semibold" style={{ flex: 1 }}>
                {name}
              </Txt>
              <IconButton icon="close" label={`Quitar a ${name}`} onPress={() => setOthers((o) => o.filter((_, j) => j !== i))} />
            </ListRow>
          ))}
        </Section>
        <InlineAdd placeholder="Nombre (ej. Mamá)" value={draft} onChangeText={setDraft} onAdd={add} />
        <Muted style={{ marginHorizontal: 4 }}>
          Pon también a quien no tenga móvil. Luego cada uno entra con el código y elige quién es.
        </Muted>
      </View>
    </Screen>
  );
}
