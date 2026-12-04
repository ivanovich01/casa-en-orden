import React from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Muted, Screen, Txt } from '../../src/components/ui';
import { pendingIntent } from '../../src/context/auth';
import { colors } from '../../src/theme';

function BigChoice({ title, subtitle, icon, primary, onPress }: { title: string; subtitle: string; icon: React.ComponentProps<typeof Ionicons>['name']; primary?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        padding: 16,
        borderRadius: 14,
        backgroundColor: primary ? colors.accent : colors.white,
        borderWidth: 1,
        borderColor: primary ? colors.accent : colors.segment,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <Ionicons name={icon} size={26} color={primary ? colors.white : colors.accent} />
      <View style={{ flex: 1 }}>
        <Txt size={16} w="semibold" color={primary ? colors.white : colors.ink}>
          {title}
        </Txt>
        <Txt size={13} color={primary ? '#DCE5FA' : colors.muted}>
          {subtitle}
        </Txt>
      </View>
      <Ionicons name="chevron-forward" size={18} color={primary ? colors.white : colors.faint} />
    </Pressable>
  );
}

export default function Bienvenida() {
  const go = (next: 'crear' | 'unirse' | null, mode: 'crear' | 'entrar') => {
    pendingIntent.next = next;
    router.push({ pathname: '/cuenta', params: { mode } });
  };

  return (
    <Screen scroll={false}>
      <View style={{ flex: 1, paddingTop: 40, gap: 16 }}>
        <View style={{ width: 64, height: 64, borderRadius: 18, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="home" size={34} color={colors.white} />
        </View>
        <Txt size={30} w="bold" style={{ letterSpacing: -0.5, lineHeight: 36 }} accessibilityRole="header">
          Casa en Orden
        </Txt>
        <Muted size={16}>Las tareas, las comidas y la compra de toda la familia, en un solo sitio.</Muted>
        <View style={{ flex: 1 }} />
        <BigChoice primary icon="add-circle-outline" title="Crear una familia nueva" subtitle="Eres el primero en usar la app" onPress={() => go('crear', 'crear')} />
        <BigChoice icon="key-outline" title="Tengo un código de invitación" subtitle="Alguien de tu familia te lo ha enviado" onPress={() => go('unirse', 'crear')} />
        <Pressable accessibilityRole="button" onPress={() => go(null, 'entrar')} style={{ paddingVertical: 12, alignItems: 'center' }}>
          <Txt size={15} color={colors.accent}>
            Ya tengo cuenta · <Txt size={15} w="bold" color={colors.accent}>Entrar</Txt>
          </Txt>
        </Pressable>
      </View>
    </Screen>
  );
}
