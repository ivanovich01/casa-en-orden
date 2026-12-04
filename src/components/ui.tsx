import React from 'react';
import {
  ActivityIndicator,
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

type IconName = React.ComponentProps<typeof Ionicons>['name'];

// ---------- Texto ----------

export function Txt({
  size = 17,
  bold,
  color = colors.ink,
  style,
  children,
  ...rest
}: {
  size?: number;
  bold?: boolean;
  color?: string;
  style?: StyleProp<TextStyle>;
  children?: React.ReactNode;
} & React.ComponentProps<typeof Text>) {
  const { scale } = useSettings();
  return (
    <Text
      maxFontSizeMultiplier={1.6}
      style={[
        { fontSize: size * scale, lineHeight: size * scale * 1.35, color, fontFamily: bold ? fonts.bold : fonts.regular },
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}

export const H1 = (p: { children: React.ReactNode; style?: StyleProp<TextStyle> }) => (
  <Txt size={30} bold accessibilityRole="header" style={[{ lineHeight: 36 }, p.style]}>
    {p.children}
  </Txt>
);
export const H2 = (p: { children: React.ReactNode; style?: StyleProp<TextStyle> }) => (
  <Txt size={21} bold accessibilityRole="header" style={p.style}>
    {p.children}
  </Txt>
);
export const Muted = (p: { children: React.ReactNode; size?: number; style?: StyleProp<TextStyle> }) => (
  <Txt size={p.size ?? 16} color={colors.muted} style={p.style}>
    {p.children}
  </Txt>
);

// ---------- Pantalla ----------

export function Screen({
  children,
  footer,
  scroll = true,
  edges = ['top'],
}: {
  children: React.ReactNode;
  footer?: React.ReactNode;
  scroll?: boolean;
  edges?: ('top' | 'bottom')[];
}) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={footer ? ['top', 'bottom'] : edges}>
      {scroll ? (
        <ScrollView contentContainerStyle={s.screen} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[s.screen, { flex: 1 }]}>{children}</View>
      )}
      {footer ? <View style={s.footer}>{footer}</View> : null}
    </SafeAreaView>
  );
}

export function BackLink({ label = 'Volver', to }: { label?: string; to?: string }) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => (to ? router.replace(to as never) : router.canGoBack() ? router.back() : router.replace('/'))}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, alignSelf: 'flex-start' }}
    >
      <Ionicons name="chevron-back" size={24} color={colors.accent} />
      <Txt bold size={18} color={colors.accent}>
        {label}
      </Txt>
    </Pressable>
  );
}

// ---------- Botones ----------

type BtnVariant = 'primary' | 'outline' | 'soft' | 'ghost' | 'danger' | 'whatsapp';

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  style,
  subtitle,
}: {
  title: string;
  onPress?: () => void;
  variant?: BtnVariant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  subtitle?: string;
}) {
  const v = {
    primary: { bg: colors.accent, fg: colors.white, border: colors.accent },
    outline: { bg: colors.white, fg: colors.accent, border: colors.accent },
    soft: { bg: colors.accentSoft, fg: colors.accent, border: colors.accentSoft },
    ghost: { bg: 'transparent', fg: colors.muted, border: 'transparent' },
    danger: { bg: colors.white, fg: colors.danger, border: colors.danger },
    whatsapp: { bg: colors.whatsapp, fg: colors.white, border: colors.whatsapp },
  }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled || !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: v.bg, borderColor: v.border, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        subtitle ? { minHeight: 76, alignItems: 'flex-start', paddingHorizontal: 20 } : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : subtitle ? (
        <View style={{ gap: 2 }}>
          <Txt bold size={20} color={v.fg}>
            {title}
          </Txt>
          <Txt size={15} color={variant === 'primary' ? colors.accentOnDark : colors.ink2}>
            {subtitle}
          </Txt>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {icon ? <Ionicons name={icon} size={24} color={v.fg} /> : null}
          <Txt bold size={19} color={v.fg}>
            {title}
          </Txt>
        </View>
      )}
    </Pressable>
  );
}

export function Card({ children, style, highlight }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; highlight?: boolean }) {
  return (
    <View style={[s.card, highlight ? { borderColor: colors.accent, borderWidth: 3 } : null, style]}>{children}</View>
  );
}

// ---------- Selección ----------

export function Chip({
  label,
  selected,
  onPress,
  strong = colors.ink,
  soft = colors.white,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  strong?: string;
  soft?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={[
        s.chip,
        selected
          ? { backgroundColor: strong, borderColor: strong }
          : { backgroundColor: soft, borderColor: soft === colors.white ? colors.lineStrong : soft },
      ]}
    >
      <Txt bold size={16} color={selected ? colors.white : strong}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={s.segment} accessibilityRole="tablist">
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
            <Txt bold size={17} color={on ? colors.accent : colors.muted}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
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
}: {
  title: string;
  subtitle?: string;
  value: boolean;
  onChange: (v: boolean) => void;
  left?: React.ReactNode;
  onLongPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      onLongPress={onLongPress}
      style={[s.card, { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72 }]}
    >
      {left}
      <View style={{ flex: 1 }}>
        <Txt bold size={18}>
          {title}
        </Txt>
        {subtitle ? <Muted size={15}>{subtitle}</Muted> : null}
      </View>
      <View style={[s.track, { backgroundColor: value ? colors.accent : colors.field }]}>
        <View style={[s.knob, { left: value ? 29 : 3 }]} />
      </View>
    </Pressable>
  );
}

export function CheckButton({
  done,
  title,
  subtitle,
  onPress,
  onLongPress,
  square,
  right,
}: {
  done: boolean;
  title: string;
  subtitle?: string;
  onPress: () => void;
  onLongPress?: () => void;
  square?: boolean;
  right?: React.ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={[s.card, { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72 }]}
    >
      <View
        style={[
          s.check,
          { borderRadius: square ? 10 : 18 },
          done ? { backgroundColor: colors.accent, borderColor: colors.accent } : null,
        ]}
      >
        {done ? <Ionicons name="checkmark" size={24} color={colors.white} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Txt
          bold
          size={19}
          color={done ? colors.muted : colors.ink}
          style={done ? { textDecorationLine: 'line-through' } : null}
        >
          {title}
        </Txt>
        {subtitle ? <Muted size={15}>{subtitle}</Muted> : null}
      </View>
      {right}
    </Pressable>
  );
}

// ---------- Campos ----------

export function Field({ label, style, ...props }: { label: string } & TextInputProps) {
  const { scale } = useSettings();
  return (
    <View style={{ gap: 8, flexGrow: 1 }}>
      <Txt bold size={18}>
        {label}
      </Txt>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        {...props}
        style={[s.input, { fontSize: 19 * scale }, style]}
      />
    </View>
  );
}

export function InlineAdd({
  placeholder,
  value,
  onChangeText,
  onAdd,
  button = 'Añadir',
}: {
  placeholder: string;
  value: string;
  onChangeText: (t: string) => void;
  onAdd: () => void;
  button?: string;
}) {
  const { scale } = useSettings();
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <TextInput
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onAdd}
        returnKeyType="done"
        style={[s.input, { flex: 1, fontSize: 19 * scale }]}
      />
      <Button title={button} onPress={onAdd} style={{ paddingHorizontal: 18, minHeight: 58, borderRadius: 16 }} />
    </View>
  );
}

// ---------- Personas ----------

export function Avatar({ name, color, size = 46 }: { name: string; color?: string; size?: number }) {
  const c = colorOf(color);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: c.soft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Txt bold size={size * 0.42} color={c.strong}>
        {name.charAt(0).toUpperCase()}
      </Txt>
    </View>
  );
}

export function PersonTag({ name, color }: { name: string; color?: string }) {
  const c = colorOf(color);
  return (
    <View style={{ backgroundColor: c.soft, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 5 }}>
      <Txt bold size={15} color={c.strong}>
        {name}
      </Txt>
    </View>
  );
}

export function Row({ children, gap = 10, style }: { children: React.ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Wrap({ children, gap = 8 }: { children: React.ReactNode; gap?: number }) {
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
    <Muted size={18} style={{ textAlign: 'center', paddingVertical: 24 }}>
      {children}
    </Muted>
  );
}

export function ErrorText({ children }: { children?: string | null }) {
  if (!children) return null;
  return (
    <View style={{ backgroundColor: colors.dangerSoft, borderRadius: 14, padding: 14 }}>
      <Txt size={16} color={colors.danger} bold>
        {children}
      </Txt>
    </View>
  );
}

export function Stepper({ label, onMinus, onPlus }: { label: string; onMinus: () => void; onPlus: () => void }) {
  const btn = {
    width: 56,
    height: 56,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: colors.white,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };
  return (
    <Row style={{ backgroundColor: colors.white, borderRadius: 18, borderWidth: 2, borderColor: colors.line, padding: 8 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Menos" onPress={onMinus} style={btn}>
        <Txt bold size={28} color={colors.accent}>
          −
        </Txt>
      </Pressable>
      <Txt bold size={18} style={{ flex: 1, textAlign: 'center' }}>
        {label}
      </Txt>
      <Pressable accessibilityRole="button" accessibilityLabel="Más" onPress={onPlus} style={btn}>
        <Txt bold size={28} color={colors.accent}>
          +
        </Txt>
      </Pressable>
    </Row>
  );
}

export const s = StyleSheet.create({
  screen: { padding: 20, paddingBottom: 40, gap: 16 },
  footer: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 8,
  },
  btn: {
    minHeight: 60,
    borderRadius: radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  card: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderWidth: 2,
    borderRadius: radius.lg,
    padding: 16,
  },
  chip: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 23,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segment: { flexDirection: 'row', backgroundColor: colors.segment, padding: 5, borderRadius: 16, gap: 6 },
  segmentItem: { flex: 1, minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  segmentOn: {
    backgroundColor: colors.white,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  track: { width: 60, height: 34, borderRadius: 17 },
  knob: { position: 'absolute', top: 3, width: 28, height: 28, borderRadius: 14, backgroundColor: colors.white },
  check: {
    width: 36,
    height: 36,
    borderWidth: 3,
    borderColor: colors.field,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  input: {
    minHeight: 58,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.field,
    backgroundColor: colors.white,
    paddingHorizontal: 16,
    color: colors.ink,
    fontFamily: fonts.regular,
  },
});
