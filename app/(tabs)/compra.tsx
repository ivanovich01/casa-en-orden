import React, { useMemo, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useFamily } from '../../src/context/family';
import { fdb, useFamilyCollection } from '../../src/lib/data';
import { norm, shopIndex } from '../../src/lib/names';
import { addToShopping, rebuy } from '../../src/lib/shopping';
import { colors } from '../../src/theme';
import type { ShopItem } from '../../src/types';
import { NameSearch } from '../../src/components/NameSearch';
import {
  Button,
  Check,
  Empty,
  Header,
  IconButton,
  ListRow,
  Muted,
  Row,
  Screen,
  Section,
  Segmented,
  Txt,
} from '../../src/components/ui';

type Msg = { text: string; tone: 'ok' | 'warn' | 'info'; rebuyItem?: ShopItem } | null;

export default function Compra() {
  const { familyId, me, memberById } = useFamily();
  const { items } = useFamilyCollection<ShopItem>('shopping');
  const [tab, setTab] = useState<'falta' | 'casa'>('falta');
  const [draft, setDraft] = useState('');
  const [msg, setMsg] = useState<Msg>(null);

  const need = items.filter((i) => !i.have).sort((a, b) => b.updatedAt - a.updatedAt);
  const have = items.filter((i) => i.have).sort((a, b) => a.name.localeCompare(b.name));
  const index = useMemo(() => shopIndex(items), [items]);

  const add = async (name: string) => {
    if (!familyId || !me) return;
    const r = await addToShopping(familyId, me.id, items, name);
    if (r.kind === 'added') {
      setDraft('');
      setMsg({ text: `«${r.name}» añadido.`, tone: 'ok' });
    } else if (r.kind === 'inList') {
      setMsg({ text: `«${r.item.name}» ya está en la lista.`, tone: 'warn' });
    } else if (r.kind === 'atHome') {
      setMsg({ text: `«${r.item.name}» está en «En casa».`, tone: 'info', rebuyItem: r.item });
    }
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
    Alert.alert('¿Vaciar lo que hay en casa?', `Se quitan las ${have.length} cosas de "En casa". Las recetas que las usen saldrán en rojo.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Vaciar', style: 'destructive', onPress: () => have.forEach((i) => fdb.remove(familyId, 'shopping', i.id)) },
    ]);
  };

  const msgColors = {
    ok: { bg: colors.successSoft, fg: colors.success },
    warn: { bg: colors.dangerSoft, fg: colors.danger },
    info: { bg: colors.accentSoft, fg: colors.accentDark },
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
        onChange={(v) => {
          setTab(v);
          setMsg(null);
        }}
      />

      {tab === 'falta' ? (
        <>
          <NameSearch
            value={draft}
            onChangeText={(t) => {
              setDraft(t);
              setMsg(null);
            }}
            onPick={add}
            placeholder="Busca o escribe algo que falta…"
            tagFor={(name) => {
              const it = index.get(norm(name));
              if (!it) return null;
              return it.have ? { text: 'En casa', tone: 'ok' } : { text: 'Ya en la lista', tone: 'warn' };
            }}
          />
          {msg ? (
            <Row style={{ backgroundColor: msgColors[msg.tone].bg, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12 }}>
              <Txt size={14} w="medium" color={msgColors[msg.tone].fg} style={{ flex: 1 }}>
                {msg.text}
              </Txt>
              {msg.rebuyItem ? (
                <Button
                  size="sm"
                  title="Volver a pedir"
                  onPress={async () => {
                    if (!familyId || !me || !msg.rebuyItem) return;
                    await rebuy(familyId, me.id, msg.rebuyItem);
                    setDraft('');
                    setMsg({ text: `«${msg.rebuyItem.name}» vuelve a «Falta comprar».`, tone: 'ok' });
                  }}
                />
              ) : null}
            </Row>
          ) : null}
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
            <Muted style={{ marginHorizontal: 4 }}>Lo que hay en casa. Papelera cuando se acabe; "Pedir" para volver a comprarlo.</Muted>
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
