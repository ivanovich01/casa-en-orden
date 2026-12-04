import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { signOut } from 'firebase/auth';
import { auth } from '../../src/firebase';
import { ActionRow, Muted, Screen, Section, Txt } from '../../src/components/ui';

/** Para quien tiene cuenta pero todavía no está en ninguna familia. */
export default function Empezar() {
  return (
    <Screen>
      <View style={{ gap: 4, marginTop: 24 }}>
        <Txt size={26} w="bold" accessibilityRole="header" style={{ lineHeight: 32 }}>
          ¿Qué quieres hacer?
        </Txt>
        <Muted size={15}>Todavía no estás en ninguna familia.</Muted>
      </View>
      <Section>
        <ActionRow title="Crear una familia nueva" icon="add-circle-outline" onPress={() => router.push('/crear')} />
        <ActionRow title="Unirme con un código" icon="key-outline" onPress={() => router.push('/unirse')} last />
      </Section>
      <Section>
        <ActionRow title="Cerrar sesión" icon="log-out-outline" onPress={() => signOut(auth)} last />
      </Section>
    </Screen>
  );
}
