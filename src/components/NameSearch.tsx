import React from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, radius } from '../theme';
import { useSettings } from '../context/settings';
import { searchNames, useCatalog, useHistory } from '../lib/catalog';
import { norm } from '../lib/names';
import { Txt } from './ui';

export type Tag = { text: string; tone: 'ok' | 'warn' | 'info' | 'muted' };

const toneColors = {
  ok: { fg: colors.success, bg: colors.successSoft },
  warn: { fg: colors.danger, bg: colors.dangerSoft },
  info: { fg: colors.accentDark, bg: colors.accentSoft },
  muted: { fg: colors.muted, bg: colors.segmentInner },
};

/**
 * Buscador con sugerencias (lo que soléis comprar + catálogo de Mercadona)
 * y la opción "Añadir «…» a mano" si no aparece.
 */
export function NameSearch({
  value,
  onChangeText,
  onPick,
  placeholder,
  tagFor,
  hide,
}: {
  value: string;
  onChangeText: (t: string) => void;
  onPick: (name: string) => void;
  placeholder: string;
  /** etiqueta a la derecha de cada sugerencia (por ejemplo "Ya en la lista") */
  tagFor?: (name: string) => Tag | null;
  /** nombres normalizados que no se deben sugerir */
  hide?: Set<string>;
}) {
  const { scale } = useSettings();
  const { names, status } = useCatalog();
  const history = useHistory();
  const q = norm(value);
  const results =
    q.length >= 2
      ? searchNames(value, [
          { names: history, source: 'historial' },
          { names, source: 'catalogo' },
        ], 6).filter((r) => !hide?.has(norm(r.name)))
      : [];
  const exact = results.some((r) => norm(r.name) === q);

  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View
          style={{
            flex: 1,
            minHeight: 48,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: q ? colors.accent : colors.lineStrong,
            backgroundColor: colors.white,
            paddingLeft: 12,
          }}
        >
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput
            accessibilityLabel={placeholder}
            placeholder={placeholder}
            placeholderTextColor={colors.faint}
            maxFontSizeMultiplier={1.3}
            value={value}
            onChangeText={onChangeText}
            onSubmitEditing={() => value.trim() && onPick(value)}
            returnKeyType="done"
            blurOnSubmit={false}
            autoCorrect={false}
            style={{ flex: 1, minHeight: 46, paddingRight: 12, fontSize: 16 * scale, color: colors.ink, fontFamily: fonts.regular }}
          />
          {value ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Borrar búsqueda" onPress={() => onChangeText('')} hitSlop={8} style={{ paddingHorizontal: 10 }}>
              <Ionicons name="close-circle" size={18} color={colors.faint} />
            </Pressable>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Añadir"
          onPress={() => value.trim() && onPick(value)}
          style={{ width: 48, height: 48, borderRadius: radius.md, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="add" size={26} color={colors.white} />
        </Pressable>
      </View>

      {q.length >= 2 ? (
        <View style={{ backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' }}>
          {results.map((r) => {
            const tag = tagFor?.(r.name) ?? (r.source === 'historial' ? { text: 'Soléis comprar', tone: 'muted' as const } : { text: 'Mercadona', tone: 'muted' as const });
            const c = toneColors[tag.tone];
            return (
              <Pressable
                key={r.name}
                accessibilityRole="button"
                onPress={() => onPick(r.name)}
                style={({ pressed }) => ({
                  minHeight: 46,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  paddingHorizontal: 12,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.line,
                  backgroundColor: pressed ? '#F7F7F5' : colors.white,
                })}
              >
                <Txt size={15} style={{ flex: 1 }} numberOfLines={2}>
                  {r.name}
                </Txt>
                <View style={{ backgroundColor: c.bg, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}>
                  <Txt size={12} w="semibold" color={c.fg}>
                    {tag.text}
                  </Txt>
                </View>
              </Pressable>
            );
          })}
          {!exact ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => onPick(value)}
              style={{ minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, backgroundColor: '#F7F7F5' }}
            >
              <Ionicons name="add" size={18} color={colors.accent} />
              <Txt size={15} w="semibold" color={colors.accent} style={{ flex: 1 }} numberOfLines={1}>
                Añadir «{value.trim()}» a mano
              </Txt>
            </Pressable>
          ) : null}
          {status === 'loading' ? (
            <Txt size={12} color={colors.muted} style={{ padding: 8, textAlign: 'center' }}>
              Descargando el catálogo de Mercadona… (solo la primera vez)
            </Txt>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
