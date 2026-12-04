import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../../src/theme';
import { useSettings } from '../../src/context/settings';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const icon =
  (name: IconName) =>
  ({ color }: { color: string }) => <Ionicons name={name} size={28} color={color} />;

export default function TabsLayout() {
  const { simpleMode } = useSettings();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarActiveBackgroundColor: colors.accentSoft,
        tabBarLabelStyle: { fontSize: 14, fontFamily: fonts.bold, marginBottom: 4 },
        tabBarItemStyle: { borderRadius: 14, margin: 4 },
        tabBarStyle: {
          height: 76 + insets.bottom,
          paddingBottom: insets.bottom,
          borderTopColor: colors.line,
          backgroundColor: colors.white,
        },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Hoy', tabBarIcon: icon('home-outline') }} />
      <Tabs.Screen
        name="tareas"
        options={{ title: 'Tareas', tabBarIcon: icon('calendar-outline'), href: simpleMode ? null : undefined }}
      />
      <Tabs.Screen
        name="comidas"
        options={{ title: 'Comidas', tabBarIcon: icon('restaurant-outline'), href: simpleMode ? null : undefined }}
      />
      <Tabs.Screen name="compra" options={{ title: 'Compra', tabBarIcon: icon('cart-outline') }} />
      <Tabs.Screen name="perfil" options={{ title: 'Yo', tabBarIcon: icon('person-outline') }} />
    </Tabs>
  );
}
