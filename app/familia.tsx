import React, { useState } from 'react';
import { Alert, Linking, Modal, Pressable, Share, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ExpoLinking from 'expo-linking';
import { useFamily } from '../src/context/family';
import { fdb } from '../src/lib/data';
import { leaveFamily, newInviteCode } from '../src/lib/family-actions';
import { colors, personColors } from '../src/theme';
import type { Member } from '../src/types';
import {
  Avatar,
  BackLink,
  Button,
  Field,
  H1,
  H2,
  InlineAdd,
  Muted,
  Row,
  Screen,
  Txt,
  Wrap,
} from '../src/components/ui';

export default function Familia() {
  const { nueva } = useLocalSearchParams<{ nueva?: string }>();
  const { familyId, memberId, family, members, me, tasks } = useFamily();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState<Member | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('');

  const code = family?.inviteCode ?? '······';
  const link = ExpoLinking.createURL('unirse', { queryParams: { code } });
  const message =
    `¡Únete a "${family?.name}" en Casa en Orden!\n\n` +
    `1. Descarga la app Casa en Orden.\n` +
    `2. Toca "Tengo un código de invitación".\n` +
    `3. Escribe este código: ${code}\n\n` +
    `Si ya tienes la app, toca aquí: ${link}`;

  const shareWhatsApp = async () => {
    const url = `whatsapp://send?text=${encodeURIComponent(message)}`;
    try {
      await Linking.openURL(url);
    } catch {
      Share.share({ message });
    }
  };

  const add = async () => {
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
      `¿Quitar a ${editing.name} de la familia?`,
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

  const newCode = () =>
    Alert.alert('¿Cambiar el código?', 'El código anterior dejará de funcionar. Quien ya está dentro no se ve afectado.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Cambiar',
        onPress: () =>
          familyId && newInviteCode(familyId, family?.inviteCode ?? '').catch((e) => Alert.alert(e.message)),
      },
    ]);

  const leave = () =>
    Alert.alert('¿Salir de la familia?', 'Dejarás de ver sus tareas, menús y compra. Tu nombre se queda para no perder sus tareas.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Salir',
        style: 'destructive',
        onPress: () => familyId && leaveFamily(familyId, memberId).catch((e) => Alert.alert(e.message)),
      },
    ]);

  return (
    <Screen
      footer={nueva ? <Button title="Empezar a usar la app" onPress={() => router.replace('/(tabs)')} /> : undefined}
    >
      {nueva ? null : <BackLink label="Mi perfil" />}
      {nueva ? (
        <>
          <H1 style={{ marginTop: 16 }}>¡Familia creada!</H1>
          <Txt size={18} color={colors.ink2}>
            Envía este código a tu familia. Al abrir la app, lo escriben y eligen quién son.
          </Txt>
        </>
      ) : (
        <>
          <H1>{family?.name}</H1>
          <Muted size={17}>Todos podéis ver y cambiar las tareas, el menú y la compra.</Muted>
        </>
      )}

      <View
        style={{
          backgroundColor: colors.white,
          borderWidth: 3,
          borderStyle: 'dashed',
          borderColor: colors.accent,
          borderRadius: 22,
          padding: 18,
          alignItems: 'center',
          gap: 10,
        }}
      >
        <Txt bold size={16} color={colors.muted}>
          CÓDIGO PARA INVITAR
        </Txt>
        <Txt bold size={40} color={colors.accent} style={{ letterSpacing: 6, lineHeight: 48 }} selectable>
          {code}
        </Txt>
        <Button variant="whatsapp" icon="logo-whatsapp" title="Enviar por WhatsApp" onPress={shareWhatsApp} style={{ alignSelf: 'stretch' }} />
        <Button variant="outline" icon="share-outline" title="Otras formas de enviarlo" onPress={() => Share.share({ message })} style={{ alignSelf: 'stretch' }} />
      </View>

      <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
        <H2>Personas</H2>
        <Muted>{members.length} en casa</Muted>
      </Row>
      {members.map((m) => (
        <View
          key={m.id}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 14,
            backgroundColor: colors.white,
            borderWidth: 2,
            borderColor: colors.line,
            borderRadius: 18,
            padding: 12,
            minHeight: 72,
          }}
        >
          <Avatar name={m.name} color={m.color} />
          <View style={{ flex: 1 }}>
            <Txt bold size={19}>
              {m.name}
              {m.id === me?.id ? ' (tú)' : ''}
            </Txt>
            <Txt bold size={15} color={m.uid ? '#1F7A45' : colors.muted}>
              {m.uid ? 'Usa la app' : 'Aún no ha entrado'}
            </Txt>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Cambiar ${m.name}`}
            onPress={() => openEdit(m)}
            style={{ width: 48, height: 48, borderRadius: 14, borderWidth: 2, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name="pencil" size={22} color={colors.ink2} />
          </Pressable>
        </View>
      ))}
      {adding ? (
        <InlineAdd placeholder="Nombre (ej. Abuelo)" value={draft} onChangeText={setDraft} onAdd={add} />
      ) : (
        <Button variant="outline" icon="person-add-outline" title="Añadir persona" onPress={() => setAdding(true)} />
      )}
      <Muted size={15}>
        Puedes añadir a alguien sin móvil para asignarle tareas. Si luego instala la app, elige su nombre con el código.
      </Muted>

      {nueva ? null : (
        <>
          <Button variant="ghost" title="Cambiar el código de invitación" onPress={newCode} />
          <Button variant="danger" title="Salir de esta familia" onPress={leave} />
        </>
      )}

      <Modal visible={!!editing} transparent animationType="slide" onRequestClose={() => setEditing(null)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(29,33,37,.45)' }} onPress={() => setEditing(null)} accessibilityLabel="Cerrar" />
        <View style={{ backgroundColor: colors.white, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingBottom: 36, gap: 14 }}>
          <H2>Cambiar persona</H2>
          <Field label="Nombre" value={editName} onChangeText={setEditName} />
          <Txt bold size={18}>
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
                  width: 52,
                  height: 52,
                  borderRadius: 26,
                  backgroundColor: c.strong,
                  borderWidth: 4,
                  borderColor: editColor === c.id ? colors.ink : colors.white,
                }}
              />
            ))}
          </Wrap>
          <Button title="Guardar" onPress={saveEdit} />
          {editing && !editing.uid ? <Button variant="danger" title="Quitar de la familia" onPress={removeMember} /> : null}
          <Button variant="ghost" title="Cancelar" onPress={() => setEditing(null)} />
        </View>
      </Modal>
    </Screen>
  );
}
