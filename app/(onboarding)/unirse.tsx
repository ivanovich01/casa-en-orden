import React, { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { pendingIntent } from '../../src/context/auth';
import { useFamily } from '../../src/context/family';
import { claimMember, cleanCode, createMyMember, joinWithCode, leaveFamily } from '../../src/lib/family-actions';
import { colors, fonts, personColors } from '../../src/theme';
import { Avatar, BackLink, Button, ErrorText, Field, H1, Loading, Muted, Screen, Txt, Wrap } from '../../src/components/ui';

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
    } finally {
      setBusy(false);
    }
  };

  const otherCode = async () => {
    if (!familyId) return;
    setPick(null);
    await leaveFamily(familyId, null).catch(() => {});
  };

  if (!familyId) {
    return (
      <Screen footer={<Button title="Continuar" onPress={() => enter()} loading={busy} />}>
        <BackLink />
        <H1>Escribe el código</H1>
        <Muted size={18}>Son 6 letras y números. Te lo ha enviado alguien de tu familia.</Muted>
        <TextInput
          accessibilityLabel="Código de la familia"
          value={code}
          onChangeText={(t) => setCode(t.toUpperCase())}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={6}
          style={{
            height: 80,
            borderRadius: 20,
            borderWidth: 3,
            borderColor: colors.accent,
            backgroundColor: colors.white,
            textAlign: 'center',
            fontSize: 36,
            letterSpacing: 8,
            fontFamily: fonts.bold,
            color: colors.ink,
          }}
        />
        <ErrorText>{error}</ErrorText>
      </Screen>
    );
  }

  if (!family) return <Loading />;

  const chosen = members.find((m) => m.id === pick);
  return (
    <Screen
      footer={
        <Button
          title={pick === 'nuevo' ? 'Crear mi perfil y entrar' : chosen ? `Soy ${chosen.name}, entrar` : 'Entrar'}
          onPress={choose}
          loading={busy}
          disabled={!pick}
        />
      }
    >
      <Button
        variant="ghost"
        title="‹ Usar otro código"
        onPress={otherCode}
        style={{ alignSelf: 'flex-start', minHeight: 44, paddingHorizontal: 0 }}
      />
      <Txt bold size={16} color={colors.accent}>
        {family.name.toUpperCase()}
      </Txt>
      <H1>¿Quién eres?</H1>
      <Muted size={17}>Toca tu nombre.</Muted>
      {members.map((m) => {
        const taken = !!m.uid;
        const on = pick === m.id;
        return (
          <Pressable
            key={m.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: on, disabled: taken }}
            disabled={taken}
            onPress={() => setPick(m.id)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
              minHeight: 76,
              padding: 14,
              borderRadius: 18,
              borderWidth: 3,
              borderColor: on ? colors.accent : colors.line,
              backgroundColor: taken ? '#EEEAE3' : on ? colors.accentSoft : colors.white,
              opacity: taken ? 0.7 : 1,
            }}
          >
            <Avatar name={m.name} color={m.color} />
            <View style={{ flex: 1 }}>
              <Txt bold size={20}>
                {m.name}
              </Txt>
              <Muted size={15}>{taken ? 'Ya está usando la app' : 'Libre'}</Muted>
            </View>
          </Pressable>
        );
      })}
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ selected: pick === 'nuevo' }}
        onPress={() => setPick('nuevo')}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          minHeight: 76,
          padding: 14,
          borderRadius: 18,
          borderWidth: 3,
          borderStyle: pick === 'nuevo' ? 'solid' : 'dashed',
          borderColor: pick === 'nuevo' ? colors.accent : '#A9A39A',
          backgroundColor: pick === 'nuevo' ? colors.accentSoft : colors.white,
        }}
      >
        <View
          style={{
            width: 46,
            height: 46,
            borderRadius: 23,
            backgroundColor: colors.accentSoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Txt bold size={26} color={colors.accent}>
            +
          </Txt>
        </View>
        <Txt bold size={19} style={{ flex: 1 }}>
          No estoy en la lista: crear mi perfil
        </Txt>
      </Pressable>
      {pick === 'nuevo' ? (
        <>
          <Field label="Tu nombre" value={newName} onChangeText={setNewName} />
          <Txt bold size={18}>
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
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 26,
                  backgroundColor: c.strong,
                  borderWidth: 4,
                  borderColor: color === c.id ? colors.ink : colors.white,
                }}
              />
            ))}
          </Wrap>
        </>
      ) : null}
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
