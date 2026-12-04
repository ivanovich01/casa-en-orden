import React, { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useFamily } from '../../src/context/family';
import { fdb, useFamilyCollection } from '../../src/lib/data';
import type { Recipe } from '../../src/types';
import { ActionRow, Card, ErrorText, Field, NavBar, Screen } from '../../src/components/ui';

export default function EditarReceta() {
  const params = useLocalSearchParams<{ id: string }>();
  const isNew = params.id === 'nueva';
  const { familyId, me } = useFamily();
  const { items: recipes } = useFamilyCollection<Recipe>('recipes');
  const existing = isNew ? undefined : recipes.find((r) => r.id === params.id);

  const [name, setName] = useState('');
  const [minutes, setMinutes] = useState('');
  const [servings, setServings] = useState('4');
  const [ingredients, setIngredients] = useState('');
  const [steps, setSteps] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!existing) return;
    setName(existing.name);
    setMinutes(existing.minutes ? String(existing.minutes) : '');
    setServings(existing.servings ? String(existing.servings) : '');
    setIngredients(existing.ingredients);
    setSteps(existing.steps);
  }, [existing?.id]);

  const save = async () => {
    setError(null);
    if (!familyId || !me) return;
    if (!name.trim()) return setError('Escribe el nombre del plato.');
    const data = {
      name: name.trim(),
      minutes: parseInt(minutes, 10) || null,
      servings: parseInt(servings, 10) || null,
      ingredients: ingredients.trim(),
      steps: steps.trim(),
      memberId: existing?.memberId ?? me.id,
    };
    setBusy(true);
    try {
      if (existing) await fdb.update(familyId, 'recipes', existing.id, data);
      else await fdb.add(familyId, 'recipes', data);
      router.back();
    } catch {
      setError('No se ha podido guardar. Revisa la conexión.');
    } finally {
      setBusy(false);
    }
  };

  const toShopping = async () => {
    if (!familyId || !me) return;
    const lines = ingredients
      .split(/\n|,/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return;
    await Promise.all(lines.map((n) => fdb.add(familyId, 'shopping', { name: n, have: false, byMemberId: me.id, updatedAt: Date.now() })));
    Alert.alert('Hecho', `${lines.length} cosas añadidas a "Falta comprar".`);
  };

  const remove = () => {
    if (!familyId || !existing) return;
    Alert.alert('¿Borrar esta receta?', `"${existing.name}" desaparecerá para toda la familia.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: async () => {
          await fdb.remove(familyId, 'recipes', existing.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <Screen top={<NavBar left="cancel" title={isNew ? 'Nueva receta' : 'Receta'} rightLabel="Guardar" onRight={save} rightBusy={busy} />}>
      <ErrorText>{error}</ErrorText>
      <Field label="Nombre del plato" value={name} onChangeText={setName} placeholder="Ej. Lentejas de la abuela" />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="Minutos" value={minutes} onChangeText={setMinutes} keyboardType="number-pad" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Raciones" value={servings} onChangeText={setServings} keyboardType="number-pad" />
        </View>
      </View>
      <Field
        label="Ingredientes (uno por línea)"
        value={ingredients}
        onChangeText={setIngredients}
        multiline
        textAlignVertical="top"
        style={{ minHeight: 120, paddingTop: 12 }}
      />
      <Field label="Cómo se hace" value={steps} onChangeText={setSteps} multiline textAlignVertical="top" style={{ minHeight: 140, paddingTop: 12 }} />
      {ingredients.trim() || existing ? (
        <Card>
          {ingredients.trim() ? <ActionRow title="Añadir ingredientes a la compra" icon="cart-outline" onPress={toShopping} last={!existing} /> : null}
          {existing ? <ActionRow title="Borrar receta" icon="trash-outline" danger onPress={remove} last /> : null}
        </Card>
      ) : null}
    </Screen>
  );
}
