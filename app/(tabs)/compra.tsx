import React, { useState } from 'react';
import { Alert, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useFamily } from '../../src/context/family';
import { fdb, useFamilyCollection } from '../../src/lib/data';
import { colors } from '../../src/theme';
import type { ShopItem } from '../../src/types';
import { Button, CheckButton, Empty, H1, InlineAdd, Muted, Screen, Segmented, Txt } from '../../src/components/ui';

export default function Compra() {
  const { familyId, me, memberById } = useFamily();
  const { items } = useFamilyCollection<ShopItem>('shopping');
  const [tab, setTab] = useState<'falta' | 'comprado'>('falta');
  const [draft, setDraft] = useState('');

  const need = items.filter((i) => !i.have).sort((a, b) => b.updatedAt - a.updatedAt);
  const have = items.filter((i) => i.have).sort((a, b) => b.updatedAt - a.updatedAt);
  const list = tab === 'falta' ? need : have;

  const add = async () => {
    const name = draft.trim();
    if (!name || !familyId || !me) return;
    setDraft('');
    setTab('falta');
    await fdb.add(familyId, 'shopping', { name, have: false, byMemberId: me.id, updatedAt: Date.now() });
  };

  const flip = (it: ShopItem) => {
    if (!familyId || !me) return;
    fdb.update(familyId, 'shopping', it.id, { have: !it.have, byMemberId: me.id, updatedAt: Date.now() });
  };

  const remove = (it: ShopItem) => {
    if (!familyId) return;
    Alert.alert(`¿Quitar "${it.name}"?`, 'Desaparece de la lista de todos.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Quitar', style: 'destructive', onPress: () => fdb.remove(familyId, 'shopping', it.id) },
    ]);
  };

  const clearHave = () => {
    if (!familyId || !have.length) return;
    Alert.alert('¿Vaciar lo comprado?', 'Úsalo cuando ya no quede nada de eso en casa. La IA deja de tenerlo en cuenta.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Vaciar', style: 'destructive', onPress: () => have.forEach((i) => fdb.remove(familyId, 'shopping', i.id)) },
    ]);
  };

  return (
    <Screen>
      <H1>Lista de la compra</H1>
      <InlineAdd placeholder="¿Qué hace falta?" value={draft} onChangeText={setDraft} onAdd={add} />
      <Segmented
        options={[
          { value: 'falta', label: `Falta (${need.length})` },
          { value: 'comprado', label: `Comprado (${have.length})` },
        ]}
        value={tab}
        onChange={setTab}
      />
      <Muted>
        {tab === 'falta'
          ? 'Toca una cosa cuando la metas en el carro. Mantén pulsado para quitarla.'
          : 'Esto es lo que hay en casa. Toca para volver a pedirlo.'}
      </Muted>
      {list.length === 0 ? <Empty>{tab === 'falta' ? 'No falta nada. ¡Bien!' : 'Nada marcado como comprado.'}</Empty> : null}
      {list.map((it) => {
        const who = memberById(it.byMemberId)?.name ?? 'Alguien';
        return (
          <CheckButton
            key={it.id}
            square
            done={it.have}
            title={it.name}
            subtitle={it.have ? `Comprado por ${who}` : `Lo pidió ${who}`}
            onPress={() => flip(it)}
            onLongPress={() => remove(it)}
          />
        );
      })}
      {tab === 'comprado' && have.length ? (
        <Button variant="danger" title="Vaciar lo comprado" onPress={clearHave} />
      ) : null}
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push('/chef')}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.accentSoft, borderRadius: 18, padding: 16, marginTop: 4 }}
      >
        <Ionicons name="sparkles-outline" size={28} color={colors.accent} />
        <Txt size={16} style={{ flex: 1 }}>
          Con lo comprado, la IA te sugiere qué cocinar.{' '}
          <Txt bold size={16} color={colors.accent}>
            Ver ideas →
          </Txt>
        </Txt>
      </Pressable>
    </Screen>
  );
}
