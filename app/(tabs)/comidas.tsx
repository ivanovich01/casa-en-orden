import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFamily } from '../../src/context/family';
import { fdb, useFamilyCollection, where } from '../../src/lib/data';
import { DAY_NAMES, MONTHS, addDays, dateKey, fromKey, sameDay, startOfWeek, weekdayIndex } from '../../src/lib/dates';
import { recipeStatus, shopIndex } from '../../src/lib/names';
import { colors } from '../../src/theme';
import type { Meal, Recipe, ShopItem } from '../../src/types';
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

function DotTitle({ color, text }: { color: string; text: string }) {
  return (
    <Row gap={8} style={{ marginHorizontal: 4, marginBottom: 6 }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
      <Txt size={13} w="semibold" color={color} style={{ textTransform: 'uppercase', letterSpacing: 0.4, flex: 1 }}>
        {text}
      </Txt>
    </Row>
  );
}

export default function Comidas() {
  const { familyId } = useFamily();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<'menu' | 'recetas'>('menu');
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date()));
  const [sheet, setSheet] = useState<{ date: string; slot: Slot } | null>(null);
  const [custom, setCustom] = useState('');

  const from = dateKey(weekStart);
  const to = dateKey(addDays(weekStart, 6));
  const { items: meals } = useFamilyCollection<Meal>('meals', [where('date', '>=', from), where('date', '<=', to)], from);
  const { items: recipes } = useFamilyCollection<Recipe>('recipes');
  const { items: shop } = useFamilyCollection<ShopItem>('shopping');
  const today = new Date();

  // Cada receta con su estado según lo que hay "En casa"
  const rated = useMemo(() => {
    const index = shopIndex(shop);
    return recipes
      .map((r) => ({ recipe: r, status: recipeStatus(r, index) }))
      .sort((a, b) => a.recipe.name.localeCompare(b.recipe.name, 'es'));
  }, [recipes, shop]);
  const canMake = rated.filter((x) => x.status.canMake);
  const cannot = rated.filter((x) => !x.status.canMake).sort((a, b) => a.status.notHome.length - b.status.notHome.length);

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
  const openRecipe = (id: string) => router.push({ pathname: '/receta/[id]', params: { id } });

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
          <>
            <Section>
              <ActionRow title="Añadir una receta nuestra" icon="add" onPress={() => openRecipe('nueva')} last />
            </Section>
            {recipes.length === 0 ? <Empty>Aún no hay recetas.</Empty> : null}

            {canMake.length ? (
              <View>
                <DotTitle color={colors.success} text={`Puedes hacerlas · ${canMake.length}`} />
                <View style={{ backgroundColor: colors.white, borderRadius: 14, overflow: 'hidden', borderLeftWidth: 4, borderLeftColor: '#1F8F4E' }}>
                  {canMake.map(({ recipe, status }, i) => (
                    <ListRow key={recipe.id} last={i === canMake.length - 1} onPress={() => openRecipe(recipe.id)}>
                      <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center' }}>
                        <Ionicons name="checkmark" size={16} color={colors.success} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Txt size={15} w="semibold">
                          {recipe.name}
                        </Txt>
                        <Txt size={13} color={colors.success}>
                          {status.ingredients.length ? `Tienes todo · ${status.ingredients.length} ingredientes` : 'Sin ingredientes apuntados'}
                        </Txt>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={colors.faint} />
                    </ListRow>
                  ))}
                </View>
              </View>
            ) : null}

            {cannot.length ? (
              <View>
                <DotTitle color={colors.danger} text={`Te falta algo · ${cannot.length}`} />
                <View style={{ backgroundColor: colors.white, borderRadius: 14, overflow: 'hidden', borderLeftWidth: 4, borderLeftColor: colors.danger }}>
                  {cannot.map(({ recipe, status }, i) => (
                    <ListRow key={recipe.id} last={i === cannot.length - 1} onPress={() => openRecipe(recipe.id)}>
                      <View
                        style={{
                          minWidth: 28,
                          height: 28,
                          borderRadius: 14,
                          paddingHorizontal: 6,
                          backgroundColor: colors.dangerSoft,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Txt size={13} w="bold" color={colors.danger}>
                          {status.notHome.length}
                        </Txt>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Txt size={15} w="semibold">
                          {recipe.name}
                        </Txt>
                        <Txt size={13} color={colors.danger} numberOfLines={1}>
                          Falta: {status.notHome.join(', ').toLowerCase()}
                        </Txt>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={colors.faint} />
                    </ListRow>
                  ))}
                </View>
              </View>
            ) : null}
            {recipes.length ? <Muted style={{ marginHorizontal: 4 }}>Se compara por nombre con lo que está en «En casa» de la compra.</Muted> : null}
          </>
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

            {canMake.length ? (
              <ScrollView style={{ maxHeight: 260 }} keyboardShouldPersistTaps="handled">
                <DotTitle color={colors.success} text="Puedes hacer con lo que hay en casa" />
                <View style={{ backgroundColor: colors.white, borderRadius: 14, overflow: 'hidden', borderLeftWidth: 4, borderLeftColor: '#1F8F4E' }}>
                  {canMake.map(({ recipe, status }, i) => (
                    <ListRow key={recipe.id} last={i === canMake.length - 1} onPress={() => setDish(recipe.name)}>
                      <View style={{ flex: 1 }}>
                        <Txt size={15} w="semibold">
                          {recipe.name}
                        </Txt>
                        <Muted>
                          {[recipe.minutes ? `${recipe.minutes} min` : null, status.ingredients.length ? `${status.ingredients.length} ingredientes, todos en casa` : null]
                            .filter(Boolean)
                            .join(' · ')}
                        </Muted>
                      </View>
                      <Ionicons name="checkmark" size={20} color="#1F8F4E" />
                    </ListRow>
                  ))}
                </View>
              </ScrollView>
            ) : (
              <Muted size={14}>Ahora mismo no hay ninguna receta con todos los ingredientes en casa.</Muted>
            )}
            {cannot.length ? (
              <Pressable
                accessibilityRole="link"
                onPress={() => {
                  setSheet(null);
                  setTab('recetas');
                }}
              >
                <Txt size={13} color={colors.muted}>
                  {cannot.length === 1 ? '1 receta no sale' : `${cannot.length} recetas no salen`} porque falta algo ·{' '}
                  <Txt size={13} w="semibold" color={colors.accent}>
                    Ver recetas
                  </Txt>
                </Txt>
              </Pressable>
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
