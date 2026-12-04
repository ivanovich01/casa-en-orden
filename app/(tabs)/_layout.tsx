import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../../src/theme';
import { useSettings } from '../../src/context/settings';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const icon =
  (off: IconName, on: IconName) =>
  ({ color, focused }: { color: string; focused: boolean }) => <Ionicons name={focused ? on : off} size={24} color={color} />;

export default function TabsLayout() {
  const { simpleMode } = useSettings();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 12, fontFamily: fonts.semibold },
        tabBarAllowFontScaling: false,
        tabBarStyle: {
          height: 62 + insets.bottom,
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 8),
          borderTopColor: colors.segment,
          backgroundColor: colors.white,
        },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Hoy', tabBarIcon: icon('home-outline', 'home') }} />
      <Tabs.Screen
        name="tareas"
        options={{ title: 'Tareas', tabBarIcon: icon('calendar-outline', 'calendar'), href: simpleMode ? null : undefined }}
      />
      <Tabs.Screen
        name="comidas"
        options={{ title: 'Comidas', tabBarIcon: icon('restaurant-outline', 'restaurant'), href: simpleMode ? null : undefined }}
      />
      <Tabs.Screen name="compra" options={{ title: 'Compra', tabBarIcon: icon('cart-outline', 'cart') }} />
      <Tabs.Screen name="familia" options={{ title: 'Familia', tabBarIcon: icon('people-outline', 'people') }} />
    </Tabs>
  );
}
