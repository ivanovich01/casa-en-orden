import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useFamily } from '../../src/context/family';
import { fdb, useFamilyCollection } from '../../src/lib/data';
import type { Recipe } from '../../src/types';
import { BackLink, Button, ErrorText, Field, H1, Row, Screen } from '../../src/components/ui';

export default function EditarReceta() {
  const params = useLocalSearchParams<{ id: string; name?: string; ingredients?: string; steps?: string; minutes?: string }>();
  const isNew = params.id === 'nueva';
  const { familyId, me } = useFamily();
  const { items: recipes } = useFamilyCollection<Recipe>('recipes');
  const existing = isNew ? undefined : recipes.find((r) => r.id === params.id);

  const [name, setName] = useState(params.name ?? '');
  const [minutes, setMinutes] = useState(params.minutes ?? '');
  const [servings, setServings] = useState('4');
  const [ingredients, setIngredients] = useState(params.ingredients ?? '');
  const [steps, setSteps] = useState(params.steps ?? '');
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
    await Promise.all(
      lines.map((n) => fdb.add(familyId, 'shopping', { name: n, have: false, byMemberId: me.id, updatedAt: Date.now() }))
    );
    Alert.alert('Hecho', `${lines.length} cosas añadidas a la lista de la compra.`);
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
    <Screen footer={<Button icon="checkmark" title="Guardar receta" onPress={save} loading={busy} />}>
      <BackLink />
      <H1>{isNew ? 'Nueva receta' : name || 'Receta'}</H1>
      <Field label="Nombre del plato" value={name} onChangeText={setName} placeholder="Ej. Lentejas de la abuela" />
      <Row style={{ alignItems: 'flex-start' }}>
        <Field label="Minutos" value={minutes} onChangeText={setMinutes} keyboardType="number-pad" style={{ minWidth: 140 }} />
        <Field label="Raciones" value={servings} onChangeText={setServings} keyboardType="number-pad" style={{ minWidth: 140 }} />
      </Row>
      <Field
        label="Ingredientes (uno por línea)"
        value={ingredients}
        onChangeText={setIngredients}
        multiline
        textAlignVertical="top"
        style={{ minHeight: 140, paddingTop: 14 }}
      />
      <Field
        label="Cómo se hace"
        value={steps}
        onChangeText={setSteps}
        multiline
        textAlignVertical="top"
        style={{ minHeight: 160, paddingTop: 14 }}
      />
      <ErrorText>{error}</ErrorText>
      {ingredients.trim() ? (
        <Button variant="soft" icon="cart-outline" title="Añadir ingredientes a la compra" onPress={toShopping} />
      ) : null}
      {existing ? <Button variant="danger" icon="trash-outline" title="Borrar receta" onPress={remove} /> : null}
    </Screen>
  );
}
