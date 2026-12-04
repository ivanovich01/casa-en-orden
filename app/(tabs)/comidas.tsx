import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useFamily } from '../../src/context/family';
import { fdb, useFamilyCollection, where } from '../../src/lib/data';
import { DAY_NAMES, MONTHS, addDays, dateKey, fromKey, sameDay, startOfWeek, weekdayIndex } from '../../src/lib/dates';
import { colors } from '../../src/theme';
import type { Meal, Recipe } from '../../src/types';
import {
  Button,
  Card,
  Empty,
  H1,
  H2,
  InlineAdd,
  Muted,
  PersonTag,
  Row,
  Screen,
  Segmented,
  Txt,
} from '../../src/components/ui';

type Slot = 'comida' | 'cena';

export default function Comidas() {
  const { familyId, memberById } = useFamily();
  const [tab, setTab] = useState<'menu' | 'recetas'>('menu');
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date()));
  const [sheet, setSheet] = useState<{ date: string; slot: Slot } | null>(null);
  const [custom, setCustom] = useState('');

  const from = dateKey(weekStart);
  const to = dateKey(addDays(weekStart, 6));
  const { items: meals } = useFamilyCollection<Meal>(
    'meals',
    [where('date', '>=', from), where('date', '<=', to)],
    from
  );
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

  return (
    <>
      <Screen>
        <H1>Comidas</H1>
        <Segmented
          options={[
            { value: 'menu', label: 'Menú semanal' },
            { value: 'recetas', label: 'Nuestras recetas' },
          ]}
          value={tab}
          onChange={setTab}
        />

        {tab === 'menu' ? (
          <>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/chef')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.accent, borderRadius: 20, padding: 16 }}
            >
              <Ionicons name="sparkles" size={32} color={colors.white} />
              <View style={{ flex: 1 }}>
                <Txt bold size={19} color={colors.white}>
                  Pedir ideas a la IA
                </Txt>
                <Txt size={15} color={colors.accentOnDark}>
                  Con lo que tenemos en casa
                </Txt>
              </View>
            </Pressable>

            <Row style={{ justifyContent: 'space-between' }}>
              <Button variant="outline" title="‹ Anterior" style={{ minHeight: 48, paddingHorizontal: 14 }} onPress={() => setWeekStart(addDays(weekStart, -7))} />
              <Txt bold size={16}>
                {weekStart.getDate()} {MONTHS[weekStart.getMonth()].slice(0, 3)} – {addDays(weekStart, 6).getDate()}{' '}
                {MONTHS[addDays(weekStart, 6).getMonth()].slice(0, 3)}
              </Txt>
              <Button variant="outline" title="Siguiente ›" style={{ minHeight: 48, paddingHorizontal: 14 }} onPress={() => setWeekStart(addDays(weekStart, 7))} />
            </Row>

            {Array.from({ length: 7 }, (_, i) => {
              const d = addDays(weekStart, i);
              const key = dateKey(d);
              const isToday = sameDay(d, today);
              return (
                <Card key={key} highlight={isToday} style={{ gap: 8 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Txt bold size={20}>
                      {DAY_NAMES[i]} {d.getDate()}
                    </Txt>
                    {isToday ? (
                      <Txt bold size={15} color={colors.accent}>
                        HOY
                      </Txt>
                    ) : null}
                  </Row>
                  {(['comida', 'cena'] as Slot[]).map((slot) => {
                    const dish = dishAt(key, slot);
                    return (
                      <Pressable
                        key={slot}
                        accessibilityRole="button"
                        accessibilityLabel={`${slot} del ${DAY_NAMES[i]}: ${dish ?? 'sin decidir'}. Tocar para cambiar`}
                        onPress={() => setSheet({ date: key, slot })}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 12,
                          minHeight: 50,
                          borderRadius: 14,
                          paddingHorizontal: dish ? 0 : 12,
                          borderWidth: dish ? 0 : 2,
                          borderStyle: 'dashed',
                          borderColor: '#A9A39A',
                        }}
                      >
                        <Txt bold size={14} color={colors.muted} style={{ width: 64 }}>
                          {slot.toUpperCase()}
                        </Txt>
                        <Txt bold={!dish} size={dish ? 18 : 17} color={dish ? colors.ink : colors.accent} style={{ flex: 1 }}>
                          {dish ?? '+ Añadir plato'}
                        </Txt>
                      </Pressable>
                    );
                  })}
                </Card>
              );
            })}
          </>
        ) : (
          <>
            <Button icon="add" title="Añadir nuestra receta" onPress={() => router.push({ pathname: '/receta/[id]', params: { id: 'nueva' } })} />
            {recipes.length === 0 ? <Empty>Aún no hay recetas. ¡Añade la primera!</Empty> : null}
            {recipes
              .slice()
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((r) => {
                const m = memberById(r.memberId);
                return (
                  <Pressable
                    key={r.id}
                    accessibilityRole="button"
                    onPress={() => router.push({ pathname: '/receta/[id]', params: { id: r.id } })}
                  >
                    <Card>
                      <Row gap={14}>
                        <View style={{ flex: 1, gap: 4 }}>
                          <Txt bold size={19}>
                            {r.name}
                          </Txt>
                          <Muted size={15}>
                            {[r.minutes ? `${r.minutes} min` : null, r.servings ? `${r.servings} raciones` : null]
                              .filter(Boolean)
                              .join(' · ') || 'Receta de la familia'}
                          </Muted>
                        </View>
                        {m ? <PersonTag name={m.name} color={m.color} /> : null}
                      </Row>
                    </Card>
                  </Pressable>
                );
              })}
          </>
        )}
      </Screen>

      <Modal visible={!!sheet} transparent animationType="slide" onRequestClose={() => setSheet(null)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(29,33,37,.45)' }} onPress={() => setSheet(null)} accessibilityLabel="Cerrar" />
        <View style={{ backgroundColor: colors.white, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingBottom: 36, gap: 12, maxHeight: '80%' }}>
          <H2>
            {sheet?.slot === 'comida' ? 'Comida' : 'Cena'} del{' '}
            {sheet ? `${DAY_NAMES[weekdayIndex(fromKey(sheet.date))].toLowerCase()} ${fromKey(sheet.date).getDate()}` : ''}
          </H2>
          <InlineAdd placeholder="Escribe un plato" value={custom} onChangeText={setCustom} onAdd={() => custom.trim() && setDish(custom.trim())} button="Poner" />
          {recipes.length ? <Muted>O toca una de vuestras recetas:</Muted> : null}
          <ScrollView style={{ maxHeight: 260 }} contentContainerStyle={{ gap: 8 }}>
            {recipes.map((r) => (
              <Pressable
                key={r.id}
                accessibilityRole="button"
                onPress={() => setDish(r.name)}
                style={{ minHeight: 56, borderRadius: 16, borderWidth: 2, borderColor: colors.line, backgroundColor: colors.bg, justifyContent: 'center', paddingHorizontal: 16 }}
              >
                <Txt bold size={18}>
                  {r.name}
                </Txt>
              </Pressable>
            ))}
          </ScrollView>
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
          {sheet && dishAt(sheet.date, sheet.slot) ? (
            <Button variant="danger" title="Quitar el plato" onPress={() => setDish(null)} />
          ) : null}
          <Button variant="ghost" title="Cancelar" onPress={() => setSheet(null)} />
        </View>
      </Modal>
    </>
  );
}
