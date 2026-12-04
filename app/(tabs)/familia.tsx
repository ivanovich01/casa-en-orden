import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, Share, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as ExpoLinking from 'expo-linking';
import { signOut } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { auth, db } from '../../src/firebase';
import { useAuth } from '../../src/context/auth';
import { useFamily } from '../../src/context/family';
import { useSettings } from '../../src/context/settings';
import { fdb, useMyAlarms } from '../../src/lib/data';
import { deleteAccount, leaveFamily, newInviteCode } from '../../src/lib/family-actions';
import { describeRepeat } from '../../src/lib/dates';
import { colors, personColors } from '../../src/theme';
import type { Member, PersonalAlarm } from '../../src/types';
import {
  ActionRow,
  Avatar,
  Button,
  Card,
  Field,
  Header,
  IconButton,
  InlineAdd,
  ListRow,
  Muted,
  Row,
  Screen,
  Section,
  ToggleRow,
  Txt,
  Wrap,
} from '../../src/components/ui';

export default function Familia() {
  const { nueva } = useLocalSearchParams<{ nueva?: string }>();
  const { user } = useAuth();
  const { familyId, memberId, family, members, me, tasks } = useFamily();
  const settings = useSettings();
  const alarms = useMyAlarms<PersonalAlarm>();
  const insets = useSafeAreaInsets();

  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState<Member | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('');

  const code = family?.inviteCode ?? '······';
  const link = ExpoLinking.createURL('unirse', { queryParams: { code } });
  const message =
    `¡Únete a "${family?.name}" en Casa en Orden!\n\n` +
    `1. Abre la app Casa en Orden.\n` +
    `2. Toca "Tengo un código de invitación".\n` +
    `3. Escribe este código: ${code}\n\n` +
    `Si ya tienes la app, toca aquí: ${link}`;

  const shareWhatsApp = async () => {
    try {
      await Linking.openURL(`whatsapp://send?text=${encodeURIComponent(message)}`);
    } catch {
      Share.share({ message });
    }
  };

  const addMember = async () => {
    const name = draft.trim();
    if (!name || !familyId) return;
    const used = new Set(members.map((m) => m.color));
    const color = personColors.find((c) => !used.has(c.id))?.id ?? 'gris';
    await fdb.add(familyId, 'members', { name, color, uid: null, order: members.length });
    setDraft('');
    setAdding(false);
  };

  const openEdit = (m: Member) => {
    setEditing(m);
    setEditName(m.name);
    setEditColor(m.color);
  };

  const saveEdit = async () => {
    if (!familyId || !editing || !editName.trim()) return;
    await fdb.update(familyId, 'members', editing.id, { name: editName.trim(), color: editColor });
    setEditing(null);
  };

  const removeMember = () => {
    if (!familyId || !editing) return;
    const theirTasks = tasks.filter((t) => t.memberId === editing.id);
    Alert.alert(
      `¿Quitar a ${editing.name}?`,
      theirTasks.length ? `También se borrarán sus ${theirTasks.length} tareas.` : 'No tiene tareas asignadas.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Quitar',
          style: 'destructive',
          onPress: async () => {
            await Promise.all(theirTasks.map((t) => fdb.remove(familyId, 'tasks', t.id)));
            await fdb.remove(familyId, 'members', editing.id);
            setEditing(null);
          },
        },
      ]
    );
  };

  const toggleAlarm = (a: PersonalAlarm) => {
    if (!user) return;
    updateDoc(doc(db, 'users', user.uid, 'alarms', a.id), { on: !a.on });
  };

  const changeCode = () =>
    Alert.alert('¿Cambiar el código?', 'El código anterior dejará de funcionar. Quien ya está dentro no se ve afectado.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Cambiar',
        onPress: () => familyId && newInviteCode(familyId, family?.inviteCode ?? '').catch((e) => Alert.alert(e.message)),
      },
    ]);

  const leave = () =>
    Alert.alert('¿Salir de la familia?', 'Dejarás de ver sus tareas, menús y compra. Tu nombre se queda para no perder sus tareas.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Salir', style: 'destructive', onPress: () => familyId && leaveFamily(familyId, memberId).catch((e) => Alert.alert(e.message)) },
    ]);

  const logout = () =>
    Alert.alert('¿Cerrar sesión?', 'Podrás volver a entrar con tu correo y contraseña.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', onPress: () => signOut(auth) },
    ]);

  const removeAccount = () =>
    Alert.alert('¿Borrar mi cuenta?', 'Se borra tu cuenta y tus alarmas. Tu nombre sigue en la familia. No se puede deshacer.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar cuenta',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteAccount(familyId, memberId);
          } catch (e: any) {
            if (e?.message === 'requires-recent-login') {
              Alert.alert('Vuelve a entrar', 'Por seguridad, entra otra vez con tu correo y repite "Borrar mi cuenta".');
              await signOut(auth);
            } else {
              Alert.alert('No se ha podido borrar', 'Revisa la conexión y vuelve a intentarlo.');
            }
          }
        },
      },
    ]);

  const myTaskAlarms = tasks.filter((t) => t.memberId === me?.id && t.alarm);

  return (
    <>
      <Screen tab>
        <Header title={family?.name ?? 'Familia'} />

        {nueva ? (
          <Card style={{ padding: 14, gap: 4, backgroundColor: colors.successSoft }}>
            <Txt size={16} w="bold" color={colors.success}>
              ¡Familia creada!
            </Txt>
            <Txt size={14} color={colors.ink2}>
              Envía el código de abajo a tu familia. Al abrir la app, lo escriben y eligen quién son.
            </Txt>
          </Card>
        ) : null}

        <Section title="Invitar a la familia">
          <View style={{ padding: 14, gap: 12 }}>
            <Row>
              <View style={{ flex: 1 }}>
                <Muted>Código</Muted>
                <Txt size={24} w="bold" color={colors.accentDark} style={{ letterSpacing: 4, lineHeight: 30 }} selectable>
                  {code}
                </Txt>
              </View>
              <IconButton icon="refresh" label="Cambiar el código" onPress={changeCode} />
            </Row>
            <Row>
              <Button size="sm" variant="whatsapp" icon="logo-whatsapp" title="WhatsApp" onPress={shareWhatsApp} style={{ flex: 1 }} />
              <Button size="sm" variant="outline" icon="share-outline" title="Otra forma" onPress={() => Share.share({ message })} style={{ flex: 1 }} />
            </Row>
          </View>
        </Section>

        <Section title="Personas">
          {members.map((m) => (
            <ListRow key={m.id}>
              <Avatar name={m.name} color={m.color} />
              <View style={{ flex: 1 }}>
                <Txt size={15} w="semibold">
                  {m.name}
                  {m.id === me?.id ? ' (tú)' : ''}
                </Txt>
                <Txt size={13} color={m.uid ? colors.success : colors.muted}>
                  {m.uid ? 'Usa la app' : 'Aún no ha entrado'}
                </Txt>
              </View>
              <IconButton icon="pencil-outline" label={`Cambiar ${m.name}`} onPress={() => openEdit(m)} />
            </ListRow>
          ))}
          {adding ? (
            <View style={{ padding: 10 }}>
              <InlineAdd placeholder="Nombre (ej. Abuelo)" value={draft} onChangeText={setDraft} onAdd={addMember} />
            </View>
          ) : (
            <ActionRow title="Añadir persona" icon="add" onPress={() => setAdding(true)} last />
          )}
        </Section>

        <Section title="Mis alarmas">
          {myTaskAlarms.map((t) => (
            <ListRow key={t.id}>
              <Txt size={16} w="bold" style={{ width: 52 }}>
                {t.time}
              </Txt>
              <View style={{ flex: 1 }}>
                <Txt size={15} w="semibold">
                  {t.title}
                </Txt>
                <Muted>{describeRepeat(t)} · tarea</Muted>
              </View>
              <IconButton icon="pencil-outline" label={`Cambiar ${t.title}`} onPress={() => router.push({ pathname: '/tarea/[id]', params: { id: t.id } })} />
            </ListRow>
          ))}
          {alarms.map((a) => (
            <ToggleRow
              key={a.id}
              title={a.title}
              subtitle={`${a.days.length === 7 ? 'Todos los días' : `${a.days.length} días por semana`} · personal`}
              value={a.on}
              onChange={() => toggleAlarm(a)}
              onLongPress={() => router.push({ pathname: '/alarma/[id]', params: { id: a.id } })}
              left={
                <Txt size={16} w="bold" color={a.on ? colors.ink : colors.faint} style={{ width: 52 }}>
                  {a.time}
                </Txt>
              }
            />
          ))}
          <ActionRow title="Nueva alarma personal" icon="add" onPress={() => router.push({ pathname: '/alarma/[id]', params: { id: 'nueva' } })} last />
        </Section>
        {alarms.length ? <Muted style={{ marginTop: -12, marginHorizontal: 4 }}>Mantén pulsada una alarma personal para cambiarla o borrarla.</Muted> : null}

        <Section title="Facilidades">
          <ToggleRow title="Letra más grande" subtitle="Agranda todos los textos" value={settings.largeText} onChange={(v) => settings.set({ largeText: v })} />
          <ToggleRow title="Leer en voz alta" subtitle="Botón para escuchar tus tareas en Hoy" value={settings.readAloud} onChange={(v) => settings.set({ readAloud: v })} />
          <ToggleRow title="Modo sencillo" subtitle="Solo Hoy, Compra y Familia" value={settings.simpleMode} onChange={(v) => settings.set({ simpleMode: v })} last />
        </Section>

        <Section title="Cuenta">
          <ListRow>
            <Txt size={15} color={colors.muted} style={{ flex: 1 }} numberOfLines={1}>
              {user?.email}
            </Txt>
          </ListRow>
          <ActionRow title="Cerrar sesión" icon="log-out-outline" onPress={logout} />
          <ActionRow title="Salir de esta familia" icon="exit-outline" onPress={leave} />
          <ActionRow title="Borrar mi cuenta" icon="trash-outline" danger onPress={removeAccount} last />
        </Section>
      </Screen>

      <Modal visible={!!editing} transparent animationType="slide" onRequestClose={() => setEditing(null)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <Pressable style={{ flex: 1, backgroundColor: 'rgba(24,24,27,.4)' }} onPress={() => setEditing(null)} accessibilityLabel="Cerrar" />
          <View style={{ backgroundColor: colors.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, paddingBottom: 16 + insets.bottom, gap: 14 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt size={17} w="bold">
                Cambiar persona
              </Txt>
              <IconButton icon="close" label="Cerrar" onPress={() => setEditing(null)} />
            </Row>
            <Field label="Nombre" value={editName} onChangeText={setEditName} />
            <Txt size={14} w="semibold">
              Color
            </Txt>
            <Wrap gap={10}>
              {personColors.map((c) => (
                <Pressable
                  key={c.id}
                  accessibilityRole="radio"
                  accessibilityLabel={c.label}
                  accessibilityState={{ selected: editColor === c.id }}
                  onPress={() => setEditColor(c.id)}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: c.strong,
                    borderWidth: 3,
                    borderColor: editColor === c.id ? colors.ink : colors.bg,
                  }}
                />
              ))}
            </Wrap>
            <Button title="Guardar" onPress={saveEdit} />
            {editing && !editing.uid ? <Button variant="danger" icon="trash-outline" title="Quitar de la familia" onPress={removeMember} /> : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
