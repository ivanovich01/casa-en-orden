import React from 'react';
import { Alert, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { signOut } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../../src/firebase';
import { useAuth } from '../../src/context/auth';
import { useFamily } from '../../src/context/family';
import { useSettings } from '../../src/context/settings';
import { useMyAlarms } from '../../src/lib/data';
import { deleteAccount as deleteMyAccount } from '../../src/lib/family-actions';
import { describeRepeat } from '../../src/lib/dates';
import { colors } from '../../src/theme';
import type { PersonalAlarm } from '../../src/types';
import { Avatar, Button, Empty, H1, H2, Muted, Row, Screen, ToggleRow, Txt } from '../../src/components/ui';

export default function Perfil() {
  const { user } = useAuth();
  const { me, family, tasks, familyId, memberId } = useFamily();
  const settings = useSettings();
  const alarms = useMyAlarms<PersonalAlarm>();
  const myTaskAlarms = tasks.filter((t) => t.memberId === me?.id && t.alarm);

  const toggleAlarm = (a: PersonalAlarm) => {
    if (!user) return;
    updateDoc(doc(db, 'users', user.uid, 'alarms', a.id), { on: !a.on });
  };

  const logout = () =>
    Alert.alert('¿Cerrar sesión?', 'Podrás volver a entrar con tu correo y contraseña.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', onPress: () => signOut(auth) },
    ]);

  const deleteAccount = () =>
    Alert.alert(
      '¿Borrar mi cuenta?',
      'Se borra tu cuenta y tus alarmas. Tu nombre sigue en la familia para no perder sus tareas. No se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Borrar cuenta',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteMyAccount(familyId, memberId);
            } catch (e: any) {
              if (e?.message === 'requires-recent-login') {
                Alert.alert(
                  'Vuelve a entrar',
                  'Por seguridad, cierra sesión, entra otra vez con tu correo y repite "Borrar mi cuenta".'
                );
                await signOut(auth);
              } else {
                Alert.alert('No se ha podido borrar', 'Revisa la conexión y vuelve a intentarlo.');
              }
            }
          },
        },
      ]
    );

  return (
    <Screen>
      <Row gap={16}>
        <Avatar name={me?.name ?? '?'} color={me?.color} size={76} />
        <View style={{ flex: 1 }}>
          <H1>{me?.name ?? 'Mi espacio'}</H1>
          <Muted>{family?.name}</Muted>
        </View>
      </Row>
      <Button variant="outline" icon="people-outline" title="Mi familia e invitaciones" onPress={() => router.push('/familia')} />

      <Row style={{ justifyContent: 'space-between', marginTop: 8 }}>
        <H2>Mis alarmas</H2>
        <Muted>{alarms.filter((a) => a.on).length + myTaskAlarms.length} activas</Muted>
      </Row>
      {myTaskAlarms.map((t) => (
        <View
          key={t.id}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.white, borderRadius: 18, borderWidth: 2, borderColor: colors.line, padding: 14 }}
        >
          <Txt bold size={21} style={{ width: 64 }}>
            {t.time}
          </Txt>
          <View style={{ flex: 1 }}>
            <Txt bold size={18}>
              {t.title}
            </Txt>
            <Muted size={15}>{describeRepeat(t)} · tarea</Muted>
          </View>
          <Ionicons name="alarm-outline" size={26} color={colors.accent} />
        </View>
      ))}
      {alarms.map((a) => (
        <ToggleRow
          key={a.id}
          title={a.title}
          subtitle={`${a.time} · ${a.days.length === 7 ? 'Todos los días' : `${a.days.length} días por semana`}`}
          value={a.on}
          onChange={() => toggleAlarm(a)}
          onLongPress={() => router.push({ pathname: '/alarma/[id]', params: { id: a.id } })}
          left={
            <Txt bold size={21} color={a.on ? colors.ink : colors.field} style={{ width: 64 }}>
              {a.time}
            </Txt>
          }
        />
      ))}
      {alarms.length + myTaskAlarms.length === 0 ? <Empty>No tienes alarmas.</Empty> : null}
      <Button icon="add" title="Nueva alarma personal" onPress={() => router.push({ pathname: '/alarma/[id]', params: { id: 'nueva' } })} />
      <Muted size={15}>Las alarmas de tareas se ponen al crear la tarea. Las personales solo las ves tú. Mantén pulsada una para cambiarla.</Muted>

      <H2 style={{ marginTop: 8 }}>Hacerlo más fácil</H2>
      <ToggleRow title="Letra más grande" subtitle="Todo se lee mejor" value={settings.largeText} onChange={(v) => settings.set({ largeText: v })} />
      <ToggleRow title="Leer en voz alta" subtitle="Aparece un botón para escuchar tus tareas" value={settings.readAloud} onChange={(v) => settings.set({ readAloud: v })} />
      <ToggleRow title="Modo sencillo" subtitle="Solo se ve Hoy, la Compra y Yo" value={settings.simpleMode} onChange={(v) => settings.set({ simpleMode: v })} />

      <Button
        variant="soft"
        icon="sparkles-outline"
        title="Pedir un menú a la IA"
        onPress={() => router.push('/chef')}
        style={{ marginTop: 8 }}
      />

      <H2 style={{ marginTop: 8 }}>Cuenta</H2>
      <Muted size={15}>{user?.email}</Muted>
      <Button variant="outline" title="Cerrar sesión" onPress={logout} />
      <Button variant="danger" title="Borrar mi cuenta" onPress={deleteAccount} />
    </Screen>
  );
}
