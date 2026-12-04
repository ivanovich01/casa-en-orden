import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../src/firebase';
import { Button, ErrorText, Field, Muted, NavBar, Screen, Txt } from '../../src/components/ui';
import { colors } from '../../src/theme';

function authErrorText(code?: string) {
  switch (code) {
    case 'auth/invalid-email':
      return 'El correo no está bien escrito.';
    case 'auth/email-already-in-use':
      return 'Ya hay una cuenta con ese correo. Toca "Ya tengo cuenta".';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 letras o números.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'El correo o la contraseña no son correctos.';
    case 'auth/network-request-failed':
      return 'No hay conexión a internet.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos. Espera un poco y vuelve a probar.';
    default:
      return 'Algo ha fallado. Vuelve a intentarlo.';
  }
}

export default function Cuenta() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<'crear' | 'entrar'>(params.mode === 'entrar' ? 'entrar' : 'crear');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      if (mode === 'crear') await createUserWithEmailAndPassword(auth, email.trim(), password);
      else await signInWithEmailAndPassword(auth, email.trim(), password);
      // La pantalla principal se encarga de llevarte a crear o unirte a la familia.
    } catch (e: any) {
      setError(authErrorText(e?.code));
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    if (!email.trim()) return setError('Escribe primero tu correo.');
    try {
      await sendPasswordResetEmail(auth, email.trim());
      Alert.alert('Revisa tu correo', 'Te hemos enviado un enlace para poner una contraseña nueva.');
    } catch (e: any) {
      setError(authErrorText(e?.code));
    }
  };

  return (
    <Screen
      top={<NavBar title="" />}
      footer={<Button title={mode === 'crear' ? 'Crear mi cuenta' : 'Entrar'} onPress={submit} loading={busy} disabled={!email || password.length < 6} />}
    >
      <View style={{ gap: 4 }}>
        <Txt size={26} w="bold" accessibilityRole="header" style={{ letterSpacing: -0.4, lineHeight: 32 }}>
          {mode === 'crear' ? 'Crea tu cuenta' : 'Entra en tu cuenta'}
        </Txt>
        <Muted size={15}>
          {mode === 'crear'
            ? 'Solo necesitas un correo y una contraseña. Así no pierdes nada si cambias de móvil.'
            : 'Con el correo y la contraseña que usaste al crearla.'}
        </Muted>
      </View>
      <Field
        label="Correo electrónico"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <View style={{ gap: 6 }}>
        <Field
          label="Contraseña (mínimo 6)"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete={mode === 'crear' ? 'new-password' : 'current-password'}
          textContentType={mode === 'crear' ? 'newPassword' : 'password'}
        />
        {mode === 'entrar' ? (
          <Pressable onPress={forgot} accessibilityRole="button" style={{ alignSelf: 'flex-start', paddingVertical: 6 }}>
            <Txt size={14} w="semibold" color={colors.accent}>
              He olvidado la contraseña
            </Txt>
          </Pressable>
        ) : null}
      </View>
      <ErrorText>{error}</ErrorText>
      <Pressable accessibilityRole="button" onPress={() => setMode(mode === 'crear' ? 'entrar' : 'crear')} style={{ alignItems: 'center', paddingVertical: 8 }}>
        <Txt size={15} color={colors.accent}>
          {mode === 'crear' ? 'Ya tengo cuenta · ' : 'No tengo cuenta · '}
          <Txt size={15} w="bold" color={colors.accent}>
            {mode === 'crear' ? 'Entrar' : 'Crearla'}
          </Txt>
        </Txt>
      </Pressable>
    </Screen>
  );
}
