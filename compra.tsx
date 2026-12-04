import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useFamily } from '../../src/context/family';
import { fdb, useFamilyCollection } from '../../src/lib/data';
import { colors } from '../../src/theme';
import type { ShopItem } from '../../src/types';
import {
  Button,
  Check,
  Empty,
  Header,
  IconButton,
  InlineAdd,
  ListRow,
  Muted,
  Row,
  Screen,
  Section,
  Segmented,
  Txt,
} from '../../src/components/ui';

export default function Compra() {
  const { familyId, me, memberById } = useFamily();
  const { items } = useFamilyCollection<ShopItem>('shopping');
  const [tab, setTab] = useState<'falta' | 'casa'>('falta');
  const [draft, setDraft] = useState('');

  const need = items.filter((i) => !i.have).sort((a, b) => b.updatedAt - a.updatedAt);
  const have = items.filter((i) => i.have).sort((a, b) => a.name.localeCompare(b.name));

  const add = async () => {
    const name = draft.trim();
    if (!name || !familyId || !me) return;
    setDraft('');
    await fdb.add(familyId, 'shopping', { name, have: false, byMemberId: me.id, updatedAt: Date.now() });
  };

  const flip = (it: ShopItem) => {
    if (!familyId || !me) return;
    fdb.update(familyId, 'shopping', it.id, { have: !it.have, byMemberId: me.id, updatedAt: Date.now() });
  };

  const remove = (it: ShopItem) => {
    if (!familyId) return;
    fdb.remove(familyId, 'shopping', it.id);
  };

  const clearHave = () => {
    if (!familyId || !have.length) return;
    Alert.alert('¿Vaciar lo que hay en casa?', `Se quitan las ${have.length} cosas de "En casa". La IA dejará de tenerlas en cuenta.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Vaciar', style: 'destructive', onPress: () => have.forEach((i) => fdb.remove(familyId, 'shopping', i.id)) },
    ]);
  };

  return (
    <Screen tab>
      <Header title="Compra" />
      <Segmented
        options={[
          { value: 'falta', label: `Falta comprar · ${need.length}` },
          { value: 'casa', label: `En casa · ${have.length}` },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'falta' ? (
        <>
          <InlineAdd placeholder="Añadir algo que falta…" value={draft} onChangeText={setDraft} onAdd={add} />
          <View style={{ gap: 6 }}>
            <Muted style={{ marginHorizontal: 4 }}>Toca el cuadrado cuando lo metas en el carro. La papelera lo quita de la lista.</Muted>
            <Section>
              {need.length === 0 ? <Empty>No falta nada. ¡Bien!</Empty> : null}
              {need.map((it, i) => (
                <ListRow key={it.id} last={i === need.length - 1}>
                  <Check square done={false} onPress={() => flip(it)} label={`Marcar como comprado: ${it.name}`} />
                  <Pressable style={{ flex: 1 }} onPress={() => flip(it)} importantForAccessibility="no" accessibilityElementsHidden>
                    <Txt size={15} w="medium">
                      {it.name}
                    </Txt>
                  </Pressable>
                  <Muted size={12}>{memberById(it.byMemberId)?.name ?? ''}</Muted>
                  <IconButton icon="trash-outline" label={`Quitar ${it.name} de la lista`} onPress={() => remove(it)} />
                </ListRow>
              ))}
            </Section>
          </View>
        </>
      ) : (
        <>
          <Row style={{ justifyContent: 'space-between' }}>
            <Button size="sm" variant="soft" icon="sparkles-outline" title="¿Qué cocino?" onPress={() => router.push('/chef')} />
            <Button size="sm" variant="danger" title="Vaciar todo" onPress={clearHave} disabled={!have.length} />
          </Row>
          <View style={{ gap: 6 }}>
            <Muted style={{ marginHorizontal: 4 }}>Lo que se ha comprado. Papelera cuando se acabe; "Pedir" para volver a comprarlo.</Muted>
            <Section>
              {have.length === 0 ? <Empty>No hay nada marcado como comprado.</Empty> : null}
              {have.map((it, i) => (
                <ListRow key={it.id} last={i === have.length - 1}>
                  <Txt size={15} w="medium" style={{ flex: 1 }}>
                    {it.name}
                  </Txt>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Volver a pedir ${it.name}`}
                    onPress={() => flip(it)}
                    style={{ height: 34, paddingHorizontal: 10, borderRadius: 17, backgroundColor: colors.segmentInner, flexDirection: 'row', alignItems: 'center', gap: 4 }}
                  >
                    <Ionicons name="refresh" size={14} color={colors.ink2} />
                    <Txt size={13} w="semibold" color={colors.ink2}>
                      Pedir
                    </Txt>
                  </Pressable>
                  <IconButton icon="trash-outline" label={`Quitar ${it.name}`} onPress={() => remove(it)} />
                </ListRow>
              ))}
            </Section>
          </View>
        </>
      )}
    </Screen>
  );
}
