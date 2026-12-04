import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { pendingIntent } from '../../src/context/auth';
import { createFamily } from '../../src/lib/family-actions';
import { personColors, colors } from '../../src/theme';
import {
  Avatar,
  BackLink,
  Button,
  Card,
  ErrorText,
  Field,
  H1,
  H2,
  InlineAdd,
  Muted,
  Row,
  Screen,
  Txt,
} from '../../src/components/ui';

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
      const members = [myName.trim(), ...others].map((name, i) => ({
        name,
        color: personColors[i % (personColors.length - 1)].id,
      }));
      pendingIntent.justCreated = true;
      pendingIntent.next = null;
      await createFamily(familyName.trim(), members);
      // Al guardarse, la app te lleva sola a la pantalla con el código para invitar.
    } catch (e: any) {
      pendingIntent.justCreated = false;
      setError(e?.message || 'No se ha podido crear la familia. Revisa la conexión.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen footer={<Button title="Crear familia" onPress={create} loading={busy} />}>
      <BackLink />
      <H1>Crea tu familia</H1>
      <Field label="¿Cómo se llama la familia?" placeholder="Ej. Familia García" value={familyName} onChangeText={setFamilyName} />
      <Field label="¿Cómo te llamas tú?" placeholder="Tu nombre" value={myName} onChangeText={setMyName} />

      <H2 style={{ marginTop: 8 }}>¿Quién más vive en casa?</H2>
      <Muted>Pon a todos (también a quien no tenga móvil). Luego cada uno entra con el código y elige quién es.</Muted>
      {others.map((name, i) => (
        <Card key={`${name}-${i}`} style={{ paddingVertical: 10 }}>
          <Row gap={12}>
            <Avatar name={name} color={personColors[(i + 1) % (personColors.length - 1)].id} size={42} />
            <Txt bold size={19} style={{ flex: 1 }}>
              {name}
            </Txt>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Quitar a ${name}`}
              onPress={() => setOthers((o) => o.filter((_, j) => j !== i))}
              style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
            >
              <Ionicons name="close" size={26} color={colors.muted} />
            </Pressable>
          </Row>
        </Card>
      ))}
      <InlineAdd placeholder="Nombre (ej. Mamá)" value={draft} onChangeText={setDraft} onAdd={add} />
      <View style={{ height: 4 }} />
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
