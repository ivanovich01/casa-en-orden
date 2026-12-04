import React from 'react';
import { router } from 'expo-router';
import { signOut } from 'firebase/auth';
import { auth } from '../../src/firebase';
import { Button, H1, Muted, Screen } from '../../src/components/ui';

/** Para quien tiene cuenta pero todavía no está en ninguna familia. */
export default function Empezar() {
  return (
    <Screen>
      <H1 style={{ marginTop: 24 }}>¿Qué quieres hacer?</H1>
      <Muted size={18}>Todavía no estás en ninguna familia.</Muted>
      <Button
        title="Crear una familia nueva"
        subtitle="Y luego invitar a los demás"
        onPress={() => router.push('/crear')}
      />
      <Button
        variant="outline"
        title="Unirme con un código"
        subtitle="Alguien de tu familia te lo ha enviado"
        onPress={() => router.push('/unirse')}
      />
      <Button variant="ghost" title="Cerrar sesión" onPress={() => signOut(auth)} />
    </Screen>
  );
}
