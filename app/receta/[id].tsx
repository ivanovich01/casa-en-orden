import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useFamily } from '../../src/context/family';
import { fdb, useFamilyCollection } from '../../src/lib/data';
import { norm, recipeIngredients, recipeStatus, shopIndex, tidy, type IngredientState } from '../../src/lib/names';
import { addManyToShopping } from '../../src/lib/shopping';
import { colors } from '../../src/theme';
import type { Recipe, ShopItem } from '../../src/types';
import { NameSearch } from '../../src/components/NameSearch';
import {
  ActionRow,
  Button,
  Card,
  ErrorText,
  Field,
  ListRow,
  Loading,
  Muted,
  NavBar,
  Screen,
  Section,
  Txt,
  Wrap,
} from '../../src/components/ui';

const LOOK: Record<IngredientState, { tag: string; fg: string; bg: string; icon: React.ComponentProps<typeof Ionicons>['name'] }> = {
  home: { tag: 'En casa', fg: colors.success, bg: colors.successSoft, icon: 'checkmark' },
  list: { tag: 'En la lista', fg: colors.accentDark, bg: colors.accentSoft, icon: 'cart-outline' },
  missing: { tag: 'Falta', fg: colors.danger, bg: colors.dangerSoft, icon: 'close' },
};

export default function RecetaScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const isNew = params.id === 'nueva';
  const { familyId, me, memberById } = useFamily();
  const { items: recipes, loading } = useFamilyCollection<Recipe>('recipes');
  const { items: shop } = useFamilyCollection<ShopItem>('shopping');
  const recipe = isNew ? undefined : recipes.find((r) => r.id === params.id);
  const [editing, setEditing] = useState(isNew);

  if (!isNew && !recipe) {
    if (loading) return <Loading />;
    return (
      <Screen top={<NavBar title="Receta" leftLabel="Recetas" />}>
        <Muted size={15}>Esta receta ya no existe.</Muted>
      </Screen>
    );
  }

  if (editing) {
    return (
      <Editor
        recipe={recipe}
        onDone={(newId) => {
          if (isNew && newId) router.replace({ pathname: '/receta/[id]', params: { id: newId } });
          else if (isNew) router.back();
          else setEditing(false);
        }}
        familyId={familyId}
        meId={me?.id ?? null}
      />
    );
  }

  return <Viewer recipe={recipe!} shop={shop} familyId={familyId} meId={me?.id ?? null} author={memberById(recipe!.memberId)?.name} onEdit={() => setEditing(true)} />;
}

// ---------- Ver receta ----------

function Viewer({
  recipe,
  shop,
  familyId,
  meId,
  author,
  onEdit,
}: {
  recipe: Recipe;
  shop: ShopItem[];
  familyId: string | null;
  meId: string | null;
  author?: string;
  onEdit: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const status = useMemo(() => recipeStatus(recipe, shopIndex(shop)), [recipe, shop]);
  const info = [recipe.minutes ? `${recipe.minutes} min` : null, recipe.servings ? `${recipe.servings} raciones` : null, author ? `de ${author}` : null]
    .filter(Boolean)
    .join(' · ');

  const order = async () => {
    if (!familyId || !meId || !status.missing.length) return;
    setBusy(true);
    try {
      const n = await addManyToShopping(familyId, meId, shop, status.missing);
      Alert.alert('Añadido a la compra', n === 1 ? 'Se ha añadido 1 cosa a «Falta comprar».' : `Se han añadido ${n} cosas a «Falta comprar».`);
    } finally {
      setBusy(false);
    }
  };

  const noIngredients = status.ingredients.length === 0;
  const pending = status.notHome.length;

  return (
    <Screen
      top={<NavBar title="" leftLabel="Recetas" rightLabel="Editar" onRight={onEdit} />}
      footer={
        noIngredients ? undefined : status.missing.length ? (
          <Button icon="cart-outline" title={`Pedir lo que falta (${status.missing.length})`} onPress={order} loading={busy} />
        ) : (
          <Button variant="soft" title={status.canMake ? 'Tienes todo ✓' : 'Todo pedido ✓'} disabled />
        )
      }
    >
      <View style={{ gap: 4 }}>
        <Txt size={26} w="bold" accessibilityRole="header" style={{ lineHeight: 32, letterSpacing: -0.4 }}>
          {recipe.name}
        </Txt>
        {info ? <Muted size={14}>{info}</Muted> : null}
      </View>

      {noIngredients ? (
        <Card style={{ padding: 14 }}>
          <Txt size={14} color={colors.ink2}>
            Esta receta no tiene ingredientes apuntados. Toca «Editar» para añadirlos y saber si tenéis todo.
          </Txt>
        </Card>
      ) : (
        <View
          style={{
            padding: 12,
            borderRadius: 12,
            borderLeftWidth: 4,
            backgroundColor: status.canMake ? colors.successSoft : colors.dangerSoft,
            borderLeftColor: status.canMake ? '#1F8F4E' : colors.danger,
            gap: 2,
          }}
        >
          <Txt size={15} w="bold" color={status.canMake ? colors.success : colors.danger}>
            {status.canMake ? 'Tienes todo para hacerla' : `Te faltan ${pending} ingrediente${pending === 1 ? '' : 's'}`}
          </Txt>
          <Txt size={13} color={status.canMake ? colors.success : colors.danger}>
            {status.canMake
              ? 'Saldrá como opción al planificar las comidas.'
              : status.missing.length
              ? 'Pide lo que falta y se añadirá a la compra (sin repetir lo que ya está).'
              : 'Ya está todo en la lista de la compra. Cuando lo compréis, se pondrá en verde.'}
          </Txt>
        </View>
      )}

      {!noIngredients ? (
        <Section title="Ingredientes">
          {status.ingredients.map((ing, i) => {
            const l = LOOK[ing.state];
            return (
              <ListRow key={`${ing.name}-${i}`} last={i === status.ingredients.length - 1}>
                <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: l.bg, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={l.icon} size={15} color={l.fg} />
                </View>
                <Txt size={15} w="medium" style={{ flex: 1 }}>
                  {ing.name}
                </Txt>
                <View style={{ backgroundColor: l.bg, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}>
                  <Txt size={12} w="semibold" color={l.fg}>
                    {l.tag}
                  </Txt>
                </View>
              </ListRow>
            );
          })}
        </Section>
      ) : null}

      {recipe.steps ? (
        <Section title="Cómo se hace">
          <View style={{ padding: 14 }}>
            <Txt size={15} color={colors.ink2} style={{ lineHeight: 22 }}>
              {recipe.steps}
            </Txt>
          </View>
        </Section>
      ) : null}
    </Screen>
  );
}

// ---------- Crear / editar receta ----------

function Editor({
  recipe,
  onDone,
  familyId,
  meId,
}: {
  recipe?: Recipe;
  onDone: (newId?: string) => void;
  familyId: string | null;
  meId: string | null;
}) {
  const [name, setName] = useState('');
  const [ings, setIngs] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [minutes, setMinutes] = useState('');
  const [servings, setServings] = useState('4');
  const [steps, setSteps] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!recipe) return;
    setName(recipe.name);
    setIngs(recipeIngredients(recipe));
    setMinutes(recipe.minutes ? String(recipe.minutes) : '');
    setServings(recipe.servings ? String(recipe.servings) : '');
    setSteps(recipe.steps);
  }, [recipe?.id]);

  const inRecipe = useMemo(() => new Set(ings.map(norm)), [ings]);

  const addIng = (raw: string) => {
    const n = tidy(raw);
    if (!n) return;
    if (inRecipe.has(norm(n))) {
      setNotice(`«${n}» ya está en la receta.`);
      return;
    }
    setIngs([...ings, n]);
    setQuery('');
    setNotice(null);
  };

  const save = async () => {
    setError(null);
    if (!familyId || !meId) return;
    if (!name.trim()) return setError('Escribe el nombre del plato.');
    const data = {
      name: tidy(name),
      minutes: parseInt(minutes, 10) || null,
      servings: parseInt(servings, 10) || null,
      ingredientList: ings,
      ingredients: ings.join('\n'),
      steps: steps.trim(),
      memberId: recipe?.memberId ?? meId,
    };
    setBusy(true);
    try {
      if (recipe) {
        await fdb.update(familyId, 'recipes', recipe.id, data);
        onDone();
      } else {
        const ref = await fdb.add(familyId, 'recipes', data);
        onDone(ref.id);
      }
    } catch {
      setError('No se ha podido guardar. Revisa la conexión.');
    } finally {
      setBusy(false);
    }
  };

  const remove = () => {
    if (!familyId || !recipe) return;
    Alert.alert('¿Borrar esta receta?', `"${recipe.name}" desaparecerá para toda la familia.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: async () => {
          await fdb.remove(familyId, 'recipes', recipe.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <Screen
      top={
        <NavBar
          left="cancel"
          onLeft={() => (recipe ? onDone() : router.back())}
          title={recipe ? 'Editar receta' : 'Nueva receta'}
          rightLabel="Guardar"
          onRight={save}
          rightBusy={busy}
        />
      }
    >
      <ErrorText>{error}</ErrorText>
      <Field label="Nombre del plato" value={name} onChangeText={setName} placeholder="Ej. Lentejas de la abuela" />

      <Section title={`Ingredientes · ${ings.length}`}>
        <View style={{ padding: 12, gap: 10 }}>
          {ings.length ? (
            <Wrap>
              {ings.map((i) => (
                <View
                  key={i}
                  style={{ height: 34, paddingLeft: 12, paddingRight: 2, borderRadius: 17, backgroundColor: colors.segmentInner, flexDirection: 'row', alignItems: 'center', gap: 2 }}
                >
                  <Txt size={14} w="semibold">
                    {i}
                  </Txt>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Quitar ${i}`}
                    onPress={() => setIngs(ings.filter((x) => x !== i))}
                    hitSlop={6}
                    style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Ionicons name="close" size={16} color={colors.muted} />
                  </Pressable>
                </View>
              ))}
            </Wrap>
          ) : (
            <Muted size={14}>Aún no hay ingredientes.</Muted>
          )}
          <NameSearch
            value={query}
            onChangeText={(t) => {
              setQuery(t);
              setNotice(null);
            }}
            onPick={addIng}
            placeholder="Busca un ingrediente…"
            hide={inRecipe}
          />
          {notice ? (
            <Txt size={14} w="medium" color={colors.danger}>
              {notice}
            </Txt>
          ) : null}
        </View>
      </Section>
      <Muted style={{ marginTop: -12, marginHorizontal: 4 }}>
        Usa los mismos nombres que en la compra para que la app sepa si lo tenéis en casa.
      </Muted>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="Minutos" value={minutes} onChangeText={setMinutes} keyboardType="number-pad" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Raciones" value={servings} onChangeText={setServings} keyboardType="number-pad" />
        </View>
      </View>
      <Field label="Cómo se hace" value={steps} onChangeText={setSteps} multiline textAlignVertical="top" style={{ minHeight: 140, paddingTop: 12 }} />

      {recipe ? (
        <Card>
          <ActionRow title="Borrar receta" icon="trash-outline" danger onPress={remove} last />
        </Card>
      ) : null}
    </Screen>
  );
}
