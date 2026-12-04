import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { auth } from '../../src/firebase';
import { BackLink, Button, ErrorText, Field, H1, Muted, Screen } from '../../src/components/ui';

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
      // El resto lo hace la pantalla principal: te lleva a crear o unirte a la familia.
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
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        footer={
          <Button
            title={mode === 'crear' ? 'Crear mi cuenta' : 'Entrar'}
            onPress={submit}
            loading={busy}
            disabled={!email || password.length < 6}
          />
        }
      >
        <BackLink />
        <H1>{mode === 'crear' ? 'Crea tu cuenta' : 'Entra en tu cuenta'}</H1>
        <Muted size={17}>
          {mode === 'crear'
            ? 'Solo necesitas un correo y una contraseña. Así no pierdes nada si cambias de móvil.'
            : 'Escribe el correo y la contraseña que usaste.'}
        </Muted>
        <Field
          label="Correo electrónico"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
        />
        <Field
          label="Contraseña (mínimo 6)"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete={mode === 'crear' ? 'new-password' : 'current-password'}
          textContentType={mode === 'crear' ? 'newPassword' : 'password'}
        />
        <ErrorText>{error}</ErrorText>
        {mode === 'entrar' ? <Button variant="ghost" title="He olvidado la contraseña" onPress={forgot} /> : null}
        <Button
          variant="ghost"
          title={mode === 'crear' ? 'Ya tengo cuenta · Entrar' : 'No tengo cuenta · Crearla'}
          onPress={() => setMode(mode === 'crear' ? 'entrar' : 'crear')}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}
