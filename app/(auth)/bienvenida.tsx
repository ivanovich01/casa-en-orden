import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, H1, Screen, Txt } from '../../src/components/ui';
import { pendingIntent } from '../../src/context/auth';
import { colors } from '../../src/theme';

export default function Bienvenida() {
  const go = (next: 'crear' | 'unirse' | null, mode: 'crear' | 'entrar') => {
    pendingIntent.next = next;
    router.push({ pathname: '/cuenta', params: { mode } });
  };

  return (
    <Screen scroll={false}>
      <View style={{ flex: 1, paddingTop: 40, gap: 18 }}>
        <View
          style={{
            width: 96,
            height: 96,
            borderRadius: 28,
            backgroundColor: colors.accent,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="home" size={52} color={colors.white} />
        </View>
        <H1 style={{ fontSize: 38, lineHeight: 44 }}>Casa en Orden</H1>
        <Txt size={20} color={colors.ink2}>
          Las tareas, las comidas y la compra de toda la familia, en un solo sitio.
        </Txt>
        <View style={{ flex: 1 }} />
        <Button
          title="Crear una familia nueva"
          subtitle="Eres el primero en usar la app"
          onPress={() => go('crear', 'crear')}
        />
        <Button
          variant="outline"
          title="Tengo un código de invitación"
          subtitle="Alguien de tu familia te lo ha enviado"
          onPress={() => go('unirse', 'crear')}
        />
        <Button variant="ghost" title="Ya tengo cuenta · Entrar" onPress={() => go(null, 'entrar')} />
      </View>
    </Screen>
  );
}
