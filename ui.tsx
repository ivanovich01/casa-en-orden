import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors, colorOf, fonts, radius } from '../theme';
import { useSettings } from '../context/settings';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];
type Weight = 'regular' | 'medium' | 'semibold' | 'bold';

// ---------- Texto ----------

export function Txt({
  size = 15,
  w = 'regular',
  color = colors.ink,
  style,
  children,
  ...rest
}: {
  size?: number;
  w?: Weight;
  color?: string;
  style?: StyleProp<TextStyle>;
  children?: React.ReactNode;
} & React.ComponentProps<typeof Text>) {
  const { scale } = useSettings();
  return (
    <Text
      maxFontSizeMultiplier={1.3}
      style={[{ fontSize: size * scale, lineHeight: Math.round(size * scale * 1.35), color, fontFamily: fonts[w] }, style]}
      {...rest}
    >
      {children}
    </Text>
  );
}

export const Muted = (p: { children: React.ReactNode; size?: number; style?: StyleProp<TextStyle> }) => (
  <Txt size={p.size ?? 13} color={colors.muted} style={p.style}>
    {p.children}
  </Txt>
);

// ---------- Pantallas ----------

/**
 * Pantalla con scroll que se aparta del teclado.
 * `top` va fijo arriba (por ejemplo, una barra con Cancelar/Guardar) y `footer` fijo abajo.
 */
export function Screen({
  children,
  top,
  footer,
  scroll = true,
  tab = false,
}: {
  children: React.ReactNode;
  top?: React.ReactNode;
  footer?: React.ReactNode;
  scroll?: boolean;
  /** true en las pantallas con barra de pestañas (no hace falta margen inferior) */
  tab?: boolean;
}) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={tab ? ['top'] : ['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {top}
        {scroll ? (
          <ScrollView
            contentContainerStyle={s.screen}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[s.screen, { flex: 1 }]}>{children}</View>
        )}
        {footer ? <View style={s.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Título grande de pestaña con una acción a la derecha. */
export function Header({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
      <View style={{ flex: 1 }}>
        {subtitle ? (
          <Txt size={14} w="medium" color={colors.muted}>
            {subtitle}
          </Txt>
        ) : null}
        <Txt size={28} w="bold" accessibilityRole="header" style={{ letterSpacing: -0.4, lineHeight: 34 }} numberOfLines={1} adjustsFontSizeToFit>
          {title}
        </Txt>
      </View>
      {right}
    </View>
  );
}

/** Barra superior de las pantallas secundarias: Atrás/Cancelar · Título · Guardar */
export function NavBar({
  title,
  left = 'back',
  leftLabel,
  onLeft,
  rightLabel,
  onRight,
  rightBusy,
}: {
  title: string;
  left?: 'back' | 'cancel';
  leftLabel?: string;
  onLeft?: () => void;
  rightLabel?: string;
  onRight?: () => void;
  rightBusy?: boolean;
}) {
  const goBack = onLeft ?? (() => (router.canGoBack() ? router.back() : router.replace('/')));
  return (
    <View style={s.navbar}>
      <Pressable accessibilityRole="button" onPress={goBack} style={s.navSide} hitSlop={6}>
        {left === 'back' ? <Ionicons name="chevron-back" size={22} color={colors.accent} /> : null}
        <Txt size={16} color={colors.accent} numberOfLines={1}>
          {leftLabel ?? (left === 'back' ? 'Atrás' : 'Cancelar')}
        </Txt>
      </Pressable>
      <Txt size={16} w="semibold" numberOfLines={1} style={{ flex: 1, textAlign: 'center' }} accessibilityRole="header">
        {title}
      </Txt>
      <View style={[s.navSide, { justifyContent: 'flex-end' }]}>
        {rightLabel ? (
          <Pressable accessibilityRole="button" onPress={onRight} disabled={rightBusy} hitSlop={6}>
            {rightBusy ? (
              <ActivityIndicator color={colors.accent} />
            ) : (
              <Txt size={16} w="bold" color={colors.accent}>
                {rightLabel}
              </Txt>
            )}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/** Bloque con etiqueta en mayúsculas y una tarjeta blanca debajo. */
export function Section({
  title,
  right,
  children,
  plain,
}: {
  title?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  /** sin tarjeta blanca (para chips sueltos, por ejemplo) */
  plain?: boolean;
}) {
  return (
    <View>
      {title || right ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 4, marginBottom: 6 }}>
          {title ? (
            <Txt size={13} w="semibold" color={colors.muted} style={{ textTransform: 'uppercase', letterSpacing: 0.4, flex: 1 }}>
              {title}
            </Txt>
          ) : (
            <View />
          )}
          {right}
        </View>
      ) : null}
      {plain ? children : <View style={s.card}>{children}</View>}
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

/** Fila de lista (dentro de una Section). */
export function ListRow({
  children,
  onPress,
  onLongPress,
  last,
  style,
  label,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  last?: boolean;
  style?: StyleProp<ViewStyle>;
  label?: string;
}) {
  const st = [s.row, last ? null : s.rowBorder, style];
  if (!onPress && !onLongPress) return <View style={st}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [...st, pressed ? { backgroundColor: '#F7F7F5' } : null]}
    >
      {children}
    </Pressable>
  );
}

/** Fila con texto de acción (Añadir persona, Cerrar sesión…). */
export function ActionRow({
  title,
  icon,
  onPress,
  danger,
  last,
}: {
  title: string;
  icon?: IconName;
  onPress: () => void;
  danger?: boolean;
  last?: boolean;
}) {
  const c = danger ? colors.danger : colors.accent;
  return (
    <ListRow onPress={onPress} last={last}>
      {icon ? <Ionicons name={icon} size={20} color={c} /> : null}
      <Txt size={15} w="semibold" color={c} style={{ flex: 1 }}>
        {title}
      </Txt>
    </ListRow>
  );
}

// ---------- Botones ----------

type BtnVariant = 'primary' | 'soft' | 'outline' | 'ghost' | 'danger' | 'whatsapp';

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  loading,
  disabled,
  style,
}: {
  title: string;
  onPress?: () => void;
  variant?: BtnVariant;
  size?: 'md' | 'sm';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const v = {
    primary: { bg: colors.accent, fg: colors.white, border: colors.accent },
    soft: { bg: colors.accentSoft, fg: colors.accentDark, border: colors.accentSoft },
    outline: { bg: colors.white, fg: colors.ink, border: colors.lineStrong },
    ghost: { bg: 'transparent', fg: colors.accent, border: 'transparent' },
    danger: { bg: colors.white, fg: colors.danger, border: '#E7C3BF' },
    whatsapp: { bg: colors.whatsapp, fg: colors.white, border: colors.whatsapp },
  }[variant];
  const h = size === 'md' ? 48 : 38;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled || !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: h,
          borderRadius: size === 'md' ? radius.md : h / 2,
          borderWidth: 1,
          backgroundColor: v.bg,
          borderColor: v.border,
          paddingHorizontal: size === 'md' ? 16 : 12,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
          {icon ? <Ionicons name={icon} size={size === 'md' ? 19 : 16} color={v.fg} /> : null}
          <Txt size={size === 'md' ? 16 : 14} w="semibold" color={v.fg} numberOfLines={1} style={{ flexShrink: 1 }}>
            {title}
          </Txt>
        </View>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  color = colors.muted,
  size = 20,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  size?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({
        width: 40,
        height: 40,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? '#EFEDE8' : 'transparent',
      })}
    >
      <Ionicons name={icon} size={size} color={color} />
    </Pressable>
  );
}

// ---------- Selección ----------

export function Chip({
  label,
  selected,
  onPress,
  dot,
  strong = colors.ink,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  /** color de la persona */
  dot?: string;
  strong?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={{
        height: 36,
        paddingHorizontal: 12,
        borderRadius: 18,
        borderWidth: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: selected ? strong : colors.white,
        borderColor: selected ? strong : colors.segment,
      }}
    >
      {dot ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: selected ? colors.white : dot }} /> : null}
      <Txt size={14} w="semibold" color={selected ? colors.white : colors.ink} numberOfLines={1}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  inner,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  /** estilo para usar dentro de una tarjeta blanca */
  inner?: boolean;
}) {
  return (
    <View style={[s.segment, inner ? { backgroundColor: colors.segmentInner } : null]} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={[s.segmentItem, on ? s.segmentOn : null]}
          >
            <Txt size={14} w="semibold" color={on ? colors.ink : colors.muted} numberOfLines={1} adjustsFontSizeToFit>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Switch({ value }: { value: boolean }) {
  return (
    <View style={[s.track, { backgroundColor: value ? colors.accent : colors.switchOff }]}>
      <View style={[s.knob, { left: value ? 22 : 2 }]} />
    </View>
  );
}

export function ToggleRow({
  title,
  subtitle,
  value,
  onChange,
  left,
  onLongPress,
  last,
}: {
  title: string;
  subtitle?: string;
  value: boolean;
  onChange: (v: boolean) => void;
  left?: React.ReactNode;
  onLongPress?: () => void;
  last?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      onLongPress={onLongPress}
      style={[s.row, last ? null : s.rowBorder]}
    >
      {left}
      <View style={{ flex: 1 }}>
        <Txt size={15} w="semibold">
          {title}
        </Txt>
        {subtitle ? <Muted>{subtitle}</Muted> : null}
      </View>
      <Switch value={value} />
    </Pressable>
  );
}

export function Check({ done, square, onPress, label }: { done: boolean; square?: boolean; onPress: () => void; label: string }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={10}
      style={{
        width: 26,
        height: 26,
        borderRadius: square ? 7 : 13,
        borderWidth: 2,
        borderColor: done ? colors.accent : colors.faint,
        backgroundColor: done ? colors.accent : colors.white,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {done ? <Ionicons name="checkmark" size={16} color={colors.white} /> : null}
    </Pressable>
  );
}

// ---------- Campos ----------

/**
 * Campo de texto con su etiqueta.
 * Si es una contraseña (secureTextEntry), lleva un botón "Ver" para comprobar lo escrito.
 */
export function Field({ label, style, secureTextEntry, ...props }: { label?: string } & TextInputProps) {
  const { scale } = useSettings();
  const [show, setShow] = useState(false);
  const isPassword = !!secureTextEntry;
  return (
    <View style={{ gap: 6 }}>
      {label ? (
        <Txt size={14} w="semibold">
          {label}
        </Txt>
      ) : null}
      <View style={[s.inputBox, props.multiline ? { alignItems: 'flex-start' } : null]}>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.faint}
          maxFontSizeMultiplier={1.3}
          secureTextEntry={isPassword && !show}
          {...props}
          style={[s.input, { fontSize: 16 * scale }, style]}
        />
        {isPassword ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            onPress={() => setShow(!show)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, height: 46 }}
          >
            <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.accent} />
            <Txt size={14} w="semibold" color={colors.accent}>
              {show ? 'Ocultar' : 'Ver'}
            </Txt>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export function InlineAdd({
  placeholder,
  value,
  onChangeText,
  onAdd,
}: {
  placeholder: string;
  value: string;
  onChangeText: (t: string) => void;
  onAdd: () => void;
}) {
  const { scale } = useSettings();
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <View style={[s.inputBox, { flex: 1 }]}>
        <TextInput
          accessibilityLabel={placeholder}
          placeholder={placeholder}
          placeholderTextColor={colors.faint}
          maxFontSizeMultiplier={1.3}
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={onAdd}
          returnKeyType="done"
          blurOnSubmit={false}
          style={[s.input, { fontSize: 16 * scale }]}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Añadir"
        onPress={onAdd}
        style={{ width: 48, height: 48, borderRadius: radius.md, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}
      >
        <Ionicons name="add" size={26} color={colors.white} />
      </Pressable>
    </View>
  );
}

export function Stepper({ label, value, onMinus, onPlus }: { label: string; value: string; onMinus: () => void; onPlus: () => void }) {
  const btn = {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.white,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Txt size={15} color={colors.ink2} style={{ flex: 1 }}>
        {label}
      </Txt>
      <Pressable accessibilityRole="button" accessibilityLabel="Menos" onPress={onMinus} style={btn}>
        <Ionicons name="remove" size={20} color={colors.ink} />
      </Pressable>
      <Txt size={17} w="bold" style={{ minWidth: 64, textAlign: 'center' }}>
        {value}
      </Txt>
      <Pressable accessibilityRole="button" accessibilityLabel="Más" onPress={onPlus} style={btn}>
        <Ionicons name="add" size={20} color={colors.ink} />
      </Pressable>
    </View>
  );
}

// ---------- Personas ----------

export function Avatar({ name, color, size = 36 }: { name: string; color?: string; size?: number }) {
  const c = colorOf(color);
  return (
    <View
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}
    >
      <Txt w="bold" size={Math.round(size * 0.4)} color={c.strong}>
        {name.charAt(0).toUpperCase()}
      </Txt>
    </View>
  );
}

export function PersonLabel({ name, color }: { name: string; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colorOf(color).strong }} />
      <Txt size={13} color={colors.muted}>
        {name}
      </Txt>
    </View>
  );
}

// ---------- Varios ----------

export function Row({ children, gap = 10, style }: { children: React.ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Wrap({ children, gap = 6 }: { children: React.ReactNode; gap?: number }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>{children}</View>;
}

export function Loading() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
      <ActivityIndicator size="large" color={colors.accent} />
    </View>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <Txt size={15} color={colors.muted} style={{ textAlign: 'center', padding: 20 }}>
      {children}
    </Txt>
  );
}

export function ErrorText({ children }: { children?: string | null }) {
  if (!children) return null;
  return (
    <View style={{ backgroundColor: colors.dangerSoft, borderRadius: radius.md, padding: 12 }}>
      <Txt size={14} w="medium" color={colors.danger}>
        {children}
      </Txt>
    </View>
  );
}

export const s = StyleSheet.create({
  screen: { padding: 16, paddingTop: 12, paddingBottom: 32, gap: 18 },
  footer: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.segment,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
  },
  navbar: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.segment,
    gap: 6,
  },
  navSide: { width: 96, height: 44, flexDirection: 'row', alignItems: 'center' },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, overflow: 'hidden' },
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
    paddingLeft: 14,
    paddingRight: 8,
    backgroundColor: colors.card,
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.line },
  segment: { flexDirection: 'row', backgroundColor: colors.segment, padding: 3, borderRadius: radius.sm, gap: 4 },
  segmentItem: { flex: 1, height: 34, borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  segmentOn: {
    backgroundColor: colors.white,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  track: { width: 51, height: 31, borderRadius: 16 },
  knob: {
    position: 'absolute',
    top: 2,
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: colors.white,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  inputBox: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.white,
  },
  input: {
    flex: 1,
    minHeight: 46,
    paddingHorizontal: 14,
    color: colors.ink,
    fontFamily: fonts.regular,
  },
});
