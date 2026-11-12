import { useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from './theme';

export function Screen({ children, footer, scroll = true, scrollEnabled = true }: { children: ReactNode; footer?: ReactNode; scroll?: boolean; scrollEnabled?: boolean }) {
  return (
    <SafeAreaView style={s.screen} edges={['left', 'right', 'bottom']}>
      {scroll
        ? <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" scrollEnabled={scrollEnabled}>{children}</ScrollView>
        : <View style={[s.content, { flex: 1 }]}>{children}</View>}
      {footer && <View style={s.footer}>{footer}</View>}
    </SafeAreaView>
  );
}

type Variant = 'default' | 'primary' | 'danger' | 'ghost';
export function Button({ title, onPress, variant = 'default', disabled, busy, small, style, testID }:
  { title: string; onPress?: () => void; variant?: Variant; disabled?: boolean; busy?: boolean; small?: boolean; style?: StyleProp<ViewStyle>; testID?: string }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} onPress={onPress} disabled={disabled || busy}
      style={({ pressed }) => [s.btn, small && s.btnSmall, s[`btn_${variant}`], (disabled || busy) && { opacity: 0.5 }, pressed && { opacity: 0.8 }, style]}>
      {busy ? <ActivityIndicator color={variant === 'primary' ? '#fff' : colors.navy} />
        : <Text style={[s.btnText, small && { fontSize: 14 }, variant === 'primary' && { color: '#fff' }, variant === 'danger' && { color: colors.ko }, variant === 'ghost' && { color: colors.muted }]}>{title}</Text>}
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Label({ children, required }: { children: ReactNode; required?: boolean }) {
  return <Text style={s.label}>{children}{required && <Text style={{ color: colors.ko }}> *</Text>}</Text>;
}

export function Field({ label, required, style, ...props }: TextInputProps & { label: string; required?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ marginBottom: 12 }, style]}>
      <Label required={required}>{label}</Label>
      <TextInput placeholderTextColor="#94a3b8" style={[s.input, props.multiline && { minHeight: 90, textAlignVertical: 'top' }]} {...props} />
    </View>
  );
}

/** Champ texte avec suggestions issues du référentiel (équivalent natif d'une datalist). */
export function SuggestField({ label, value, onChangeText, options, required, autoCapitalize }:
  { label: string; value: string; onChangeText: (v: string) => void; options: string[]; required?: boolean; autoCapitalize?: TextInputProps['autoCapitalize'] }) {
  const [focused, setFocused] = useState(false);
  const matches = useMemo(() => {
    const q = value.trim().toLowerCase();
    return options.filter((o) => o.toLowerCase().includes(q) && o !== value).slice(0, 6);
  }, [value, options]);
  return (
    <View style={{ marginBottom: 12 }}>
      <Label required={required}>{label}</Label>
      <TextInput value={value} onChangeText={onChangeText} onFocus={() => setFocused(true)} onBlur={() => setTimeout(() => setFocused(false), 150)}
        autoCapitalize={autoCapitalize} style={s.input} accessibilityLabel={label} />
      {focused && matches.length > 0 && (
        <View style={s.suggest}>
          {matches.map((m) => (
            <Pressable key={m} onPress={() => { onChangeText(m); setFocused(false); }} style={s.suggestRow}><Text>{m}</Text></Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

export function Chip({ text, color, bg }: { text: string; color?: string; bg?: string }) {
  return <View style={[s.chip, bg ? { backgroundColor: bg } : null]}><Text style={[s.chipText, color ? { color } : null]}>{text}</Text></View>;
}

export function Badge({ text, color }: { text: string; color: string }) {
  return <View style={[s.badge, { backgroundColor: color }]}><Text style={s.badgeText}>{text}</Text></View>;
}

export const T = {
  h2: { fontSize: 17, fontWeight: '700', color: colors.text, marginVertical: 10 } as const,
  h3: { fontSize: 15, fontWeight: '700', color: colors.navy, marginBottom: 8 } as const,
  muted: { color: colors.muted } as const,
  small: { fontSize: 13 } as const,
  error: { color: colors.ko } as const,
  warn: { color: colors.warn } as const,
  ok: { color: colors.ok } as const
};

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  footer: { flexDirection: 'row', gap: 8, padding: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: colors.line },
  card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 14, marginBottom: 12 },
  btn: { minHeight: 50, paddingHorizontal: 16, borderRadius: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  btnSmall: { minHeight: 38, paddingHorizontal: 12 },
  btn_default: {}, btn_primary: { backgroundColor: colors.navy, borderColor: colors.navy },
  btn_danger: { borderColor: '#fecaca' }, btn_ghost: { borderColor: 'transparent', backgroundColor: 'transparent' },
  btnText: { fontSize: 16, fontWeight: '600', color: colors.text },
  label: { fontSize: 14, fontWeight: '600', color: '#334155', marginBottom: 4 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, backgroundColor: '#fff', color: colors.text },
  suggest: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, backgroundColor: '#fff', marginTop: 4 },
  suggestRow: { paddingHorizontal: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  chip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: colors.line, alignSelf: 'flex-start' },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.text },
  badge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 }
});
