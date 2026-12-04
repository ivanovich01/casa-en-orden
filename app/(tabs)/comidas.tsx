import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFamily } from '../../src/context/family';
import { fdb, useFamilyCollection, where } from '../../src/lib/data';
import { DAY_NAMES, MONTHS, addDays, dateKey, fromKey, sameDay, startOfWeek, weekdayIndex } from '../../src/lib/dates';
import { colors } from '../../src/theme';
import type { Meal, Recipe } from '../../src/types';
import {
  ActionRow,
  Button,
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

type Slot = 'comida' | 'cena';
const SHORT = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];

export default function Comidas() {
  const { familyId, memberById } = useFamily();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<'menu' | 'recetas'>('menu');
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date()));
  const [sheet, setSheet] = useState<{ date: string; slot: Slot } | null>(null);
  const [custom, setCustom] = useState('');

  const from = dateKey(weekStart);
  const to = dateKey(addDays(weekStart, 6));
  const { items: meals } = useFamilyCollection<Meal>('meals', [where('date', '>=', from), where('date', '<=', to)], from);
  const { items: recipes } = useFamilyCollection<Recipe>('recipes');
  const today = new Date();

  const setDish = async (dish: string | null) => {
    if (!familyId || !sheet) return;
    const id = `${sheet.date}_${sheet.slot}`;
    if (dish) await fdb.set(familyId, 'meals', id, { date: sheet.date, slot: sheet.slot, dish });
    else await fdb.remove(familyId, 'meals', id);
    setSheet(null);
    setCustom('');
  };

  const dishAt = (date: string, slot: Slot) => meals.find((m) => m.date === date && m.slot === slot)?.dish;
  const sm = (d: Date) => MONTHS[d.getMonth()].slice(0, 3);
  const sorted = recipes.slice().sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <Screen tab>
        <Header title="Comidas" right={<Button size="sm" variant="soft" icon="sparkles-outline" title="Ideas con IA" onPress={() => router.push('/chef')} />} />
        <Segmented
          options={[
            { value: 'menu', label: 'Menú de la semana' },
            { value: 'recetas', label: 'Recetas' },
          ]}
          value={tab}
          onChange={setTab}
        />

        {tab === 'menu' ? (
          <View style={{ gap: 6 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <IconButton icon="chevron-back" label="Semana anterior" color={colors.ink} onPress={() => setWeekStart(addDays(weekStart, -7))} />
              <Txt size={15} w="semibold">
                {weekStart.getDate()} {sm(weekStart)} – {addDays(weekStart, 6).getDate()} {sm(addDays(weekStart, 6))}
              </Txt>
              <IconButton icon="chevron-forward" label="Semana siguiente" color={colors.ink} onPress={() => setWeekStart(addDays(weekStart, 7))} />
            </Row>
            <Section>
              {Array.from({ length: 7 }, (_, i) => {
                const d = addDays(weekStart, i);
                const key = dateKey(d);
                const isToday = sameDay(d, today);
                return (
                  <ListRow key={key} last={i === 6} style={[{ paddingLeft: 6, alignItems: 'stretch' }, isToday ? { backgroundColor: '#F5F8FE' } : null]}>
                    <View style={{ width: 46, alignItems: 'center', justifyContent: 'center' }}>
                      <Txt size={11} w="bold" color={isToday ? colors.accent : colors.muted}>
                        {SHORT[i]}
                      </Txt>
                      <Txt size={18} w="bold">
                        {d.getDate()}
                      </Txt>
                    </View>
                    <View style={{ flex: 1, justifyContent: 'center' }}>
                      {(['comida', 'cena'] as Slot[]).map((slot) => {
                        const dish = dishAt(key, slot);
                        return (
                          <Pressable
                            key={slot}
                            accessibilityRole="button"
                            accessibilityLabel={`${slot} del ${DAY_NAMES[i]}: ${dish ?? 'sin decidir'}. Tocar para cambiar`}
                            onPress={() => setSheet({ date: key, slot })}
                            style={{ flexDirection: 'row', alignItems: 'center', minHeight: 36, gap: 6 }}
                          >
                            <Txt size={12} w="semibold" color={colors.muted} style={{ width: 54 }}>
                              {slot === 'comida' ? 'Comida' : 'Cena'}
                            </Txt>
                            <Txt size={15} w={dish ? 'medium' : 'semibold'} color={dish ? colors.ink : colors.accent} style={{ flex: 1 }} numberOfLines={2}>
                              {dish ?? '+ Añadir'}
                            </Txt>
                          </Pressable>
                        );
                      })}
                    </View>
                  </ListRow>
                );
              })}
            </Section>
          </View>
        ) : (
          <Section>
            <ActionRow
              title="Añadir una receta nuestra"
              icon="add"
              onPress={() => router.push({ pathname: '/receta/[id]', params: { id: 'nueva' } })}
              last={sorted.length === 0}
            />
            {sorted.length === 0 ? <Empty>Aún no hay recetas.</Empty> : null}
            {sorted.map((r, i) => {
              const m = memberById(r.memberId);
              const info = [r.minutes ? `${r.minutes} min` : null, m ? `de ${m.name}` : null].filter(Boolean).join(' · ');
              return (
                <ListRow key={r.id} last={i === sorted.length - 1} onPress={() => router.push({ pathname: '/receta/[id]', params: { id: r.id } })}>
                  <View style={{ flex: 1 }}>
                    <Txt size={15} w="semibold">
                      {r.name}
                    </Txt>
                    {info ? <Muted>{info}</Muted> : null}
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.faint} />
                </ListRow>
              );
            })}
          </Section>
        )}
      </Screen>

      <Modal visible={!!sheet} transparent animationType="slide" onRequestClose={() => setSheet(null)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <Pressable style={{ flex: 1, backgroundColor: 'rgba(24,24,27,.4)' }} onPress={() => setSheet(null)} accessibilityLabel="Cerrar" />
          <View
            style={{
              backgroundColor: colors.bg,
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              padding: 16,
              paddingBottom: 16 + insets.bottom,
              gap: 12,
              maxHeight: '85%',
            }}
          >
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt size={17} w="bold" style={{ flex: 1 }}>
                {sheet ? `${sheet.slot === 'comida' ? 'Comida' : 'Cena'} · ${DAY_NAMES[weekdayIndex(fromKey(sheet.date))]} ${fromKey(sheet.date).getDate()}` : ''}
              </Txt>
              <IconButton icon="close" label="Cerrar" onPress={() => setSheet(null)} />
            </Row>
            <InlineAdd placeholder="Escribe un plato" value={custom} onChangeText={setCustom} onAdd={() => custom.trim() && setDish(custom.trim())} />
            {recipes.length ? (
              <ScrollView style={{ maxHeight: 240 }} keyboardShouldPersistTaps="handled">
                <Section title="Nuestras recetas">
                  {sorted.map((r, i) => (
                    <ListRow key={r.id} last={i === sorted.length - 1} onPress={() => setDish(r.name)}>
                      <Txt size={15} w="medium" style={{ flex: 1 }}>
                        {r.name}
                      </Txt>
                    </ListRow>
                  ))}
                </Section>
              </ScrollView>
            ) : null}
            <Button
              variant="soft"
              icon="sparkles-outline"
              title="Pedir una idea a la IA"
              onPress={() => {
                const s = sheet;
                setSheet(null);
                if (s) router.push({ pathname: '/chef', params: { date: s.date, slot: s.slot } });
              }}
            />
            {sheet && dishAt(sheet.date, sheet.slot) ? <Button variant="danger" icon="trash-outline" title="Quitar el plato" onPress={() => setDish(null)} /> : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
