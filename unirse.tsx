import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { pendingIntent } from '../../src/context/auth';
import { useFamily } from '../../src/context/family';
import { claimMember, cleanCode, createMyMember, joinWithCode, leaveFamily } from '../../src/lib/family-actions';
import { colors, fonts, personColors } from '../../src/theme';
import { Avatar, Button, ErrorText, Field, ListRow, Muted, NavBar, Screen, Section, Txt, Wrap } from '../../src/components/ui';
import { Ionicons } from '@expo/vector-icons';

export default function Unirse() {
  const params = useLocalSearchParams<{ code?: string }>();
  const { familyId, family, members } = useFamily();
  const [code, setCode] = useState((params.code || pendingIntent.code || '').toUpperCase());
  const [pick, setPick] = useState<string | 'nuevo' | null>(null);
  const [newName, setNewName] = useState('');
  const [color, setColor] = useState(personColors[4].id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Paso 1: entrar con el código
  const enter = async (c = code) => {
    setError(null);
    if (cleanCode(c).length !== 6) return setError('El código tiene 6 letras y números.');
    setBusy(true);
    try {
      await joinWithCode(c);
      pendingIntent.code = null;
    } catch (e: any) {
      setError(e?.message || 'No encontramos ese código. Revísalo.');
    } finally {
      setBusy(false);
    }
  };

  // Si se entró con el enlace de invitación, entramos directamente.
  useEffect(() => {
    if (!familyId && cleanCode(code).length === 6) enter(code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Paso 2: elegir quién eres
  const choose = async () => {
    setError(null);
    if (!familyId) return;
    if (!pick) return setError('Toca tu nombre o crea tu perfil.');
    if (pick === 'nuevo' && !newName.trim()) return setError('Escribe tu nombre.');
    setBusy(true);
    try {
      pendingIntent.next = null;
      if (pick === 'nuevo') await createMyMember(familyId, newName.trim(), color, members.length);
      else await claimMember(familyId, pick);
      // Al terminar, la app te lleva sola a la pantalla de Hoy.
    } catch (e: any) {
      setError(e?.message || 'No se ha podido entrar en la familia.');
      setBusy(false);
    }
  };

  const otherCode = async () => {
    setPick(null);
    setError(null);
    if (familyId) await leaveFamily(familyId, null).catch(() => {});
  };

  if (!familyId) {
    return (
      <Screen top={<NavBar title="Unirse a una familia" />} footer={<Button title="Continuar" onPress={() => enter()} loading={busy} />}>
        <View style={{ gap: 4 }}>
          <Txt size={24} w="bold" accessibilityRole="header" style={{ lineHeight: 30 }}>
            Escribe el código
          </Txt>
          <Muted size={15}>Son 6 letras y números. Te lo ha enviado alguien de tu familia.</Muted>
        </View>
        <TextInput
          accessibilityLabel="Código de la familia"
          value={code}
          onChangeText={(t) => setCode(t.toUpperCase())}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={6}
          maxFontSizeMultiplier={1.2}
          returnKeyType="go"
          onSubmitEditing={() => enter()}
          style={{
            height: 64,
            borderRadius: 14,
            borderWidth: 1.5,
            borderColor: colors.accent,
            backgroundColor: colors.white,
            textAlign: 'center',
            fontSize: 28,
            letterSpacing: 8,
            fontFamily: fonts.bold,
            color: colors.ink,
          }}
        />
        <ErrorText>{error}</ErrorText>
      </Screen>
    );
  }

  const chosen = members.find((m) => m.id === pick);
  return (
    <Screen
      top={<NavBar title="¿Quién eres?" left="back" leftLabel="Otro código" onLeft={otherCode} />}
      footer={
        <Button
          title={pick === 'nuevo' ? 'Crear mi perfil y entrar' : chosen ? `Soy ${chosen.name}, entrar` : 'Toca tu nombre'}
          onPress={choose}
          loading={busy}
          disabled={!pick}
        />
      }
    >
      {!family ? (
        <View style={{ alignItems: 'center', gap: 10, paddingVertical: 40 }}>
          <ActivityIndicator color={colors.accent} />
          <Muted size={14}>Cargando la familia…</Muted>
        </View>
      ) : (
        <>
          <View style={{ gap: 2 }}>
            <Txt size={13} w="semibold" color={colors.accent} style={{ textTransform: 'uppercase', letterSpacing: 0.4 }}>
              {family.name}
            </Txt>
            <Txt size={24} w="bold" accessibilityRole="header" style={{ lineHeight: 30 }}>
              ¿Quién eres?
            </Txt>
          </View>
          <Section>
            {members.map((m) => {
              const taken = !!m.uid;
              const on = pick === m.id;
              return (
                <ListRow key={m.id} onPress={taken ? undefined : () => setPick(m.id)} style={on ? { backgroundColor: colors.accentSoft } : null}>
                  <Avatar name={m.name} color={m.color} />
                  <View style={{ flex: 1, opacity: taken ? 0.5 : 1 }}>
                    <Txt size={15} w="semibold">
                      {m.name}
                    </Txt>
                    <Muted>{taken ? 'Ya está usando la app' : 'Libre'}</Muted>
                  </View>
                  {on ? <Ionicons name="checkmark-circle" size={24} color={colors.accent} /> : null}
                </ListRow>
              );
            })}
            <ListRow onPress={() => setPick('nuevo')} last style={pick === 'nuevo' ? { backgroundColor: colors.accentSoft } : null}>
              <Ionicons name="person-add-outline" size={22} color={colors.accent} style={{ width: 36, textAlign: 'center' }} />
              <Txt size={15} w="semibold" color={colors.accent} style={{ flex: 1 }}>
                No estoy en la lista: crear mi perfil
              </Txt>
              {pick === 'nuevo' ? <Ionicons name="checkmark-circle" size={24} color={colors.accent} /> : null}
            </ListRow>
          </Section>
          {pick === 'nuevo' ? (
            <>
              <Field label="Tu nombre" value={newName} onChangeText={setNewName} />
              <Txt size={14} w="semibold">
                Tu color
              </Txt>
              <Wrap gap={10}>
                {personColors.map((c) => (
                  <Pressable
                    key={c.id}
                    accessibilityRole="radio"
                    accessibilityLabel={c.label}
                    accessibilityState={{ selected: color === c.id }}
                    onPress={() => setColor(c.id)}
                    style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.strong, borderWidth: 3, borderColor: color === c.id ? colors.ink : colors.bg }}
                  />
                ))}
              </Wrap>
            </>
          ) : null}
        </>
      )}
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
