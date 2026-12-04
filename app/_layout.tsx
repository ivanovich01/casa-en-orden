import React, { useEffect, useRef } from 'react';
import { Stack, router, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Linking from 'expo-linking';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  AtkinsonHyperlegible_400Regular,
  AtkinsonHyperlegible_700Bold,
} from '@expo-google-fonts/atkinson-hyperlegible';
import { AuthProvider, pendingIntent, useAuth } from '../src/context/auth';
import { FamilyProvider, useFamily } from '../src/context/family';
import { SettingsProvider } from '../src/context/settings';
import { Loading } from '../src/components/ui';
import { useMyAlarms } from '../src/lib/data';
import { rescheduleAll } from '../src/lib/notifications';
import type { PersonalAlarm } from '../src/types';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Decide a qué parte de la app tiene que ir cada persona. */
function Gate() {
  const { user, loading: authLoading } = useAuth();
  const { familyId, memberId, loading: famLoading } = useFamily();
  const segments = useSegments();
  const url = Linking.useURL();

  // Enlace de invitación: casaenorden://unirse?code=ABC123
  useEffect(() => {
    if (!url) return;
    const { queryParams } = Linking.parse(url);
    const code = typeof queryParams?.code === 'string' ? queryParams.code : null;
    if (code) {
      pendingIntent.code = code.toUpperCase();
      pendingIntent.next = 'unirse';
    }
  }, [url]);

  useEffect(() => {
    if (authLoading || (user && famLoading)) return;
    const group = segments[0];
    if (!user) {
      if (group !== '(auth)') router.replace('/bienvenida');
      return;
    }
    if (!familyId) {
      if (group !== '(onboarding)') {
        const next = pendingIntent.next;
        router.replace(next === 'unirse' ? '/unirse' : next === 'crear' ? '/crear' : '/empezar');
      }
      return;
    }
    // Ha entrado con el código pero aún no ha elegido quién es.
    if (!memberId) {
      if (segments[1] !== 'unirse') router.replace('/unirse');
      return;
    }
    if (group === '(auth)' || group === '(onboarding)' || group === undefined) {
      if (pendingIntent.justCreated) {
        pendingIntent.justCreated = false;
        router.replace('/(tabs)');
        router.push({ pathname: '/familia', params: { nueva: '1' } });
      } else {
        router.replace('/(tabs)');
      }
    }
  }, [user, familyId, memberId, authLoading, famLoading, segments]);

  return null;
}

/** Mantiene programadas en este móvil las alarmas de mis tareas y mis alarmas personales. */
function AlarmSync() {
  const { tasks, memberId } = useFamily();
  const personal = useMyAlarms<PersonalAlarm>();
  const last = useRef('');

  useEffect(() => {
    if (!memberId) return;
    const mine = tasks.filter((t) => t.memberId === memberId && t.alarm);
    const key = JSON.stringify([mine.map((t) => [t.title, t.time, t.days, t.monthDay, t.onceDate]), personal]);
    if (key === last.current) return;
    last.current = key;
    const timer = setTimeout(() => {
      rescheduleAll(mine, personal).catch(() => {});
    }, 800);
    return () => clearTimeout(timer);
  }, [tasks, memberId, personal]);

  return null;
}

function Root() {
  const { loading } = useAuth();
  const [fontsLoaded] = useFonts({ AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold });

  useEffect(() => {
    if (fontsLoaded && !loading) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded, loading]);

  if (!fontsLoaded || loading) return <Loading />;

  return (
    <>
      <Gate />
      <AlarmSync />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F6F3EE' } }} />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SettingsProvider>
        <AuthProvider>
          <FamilyProvider>
            <Root />
          </FamilyProvider>
        </AuthProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
