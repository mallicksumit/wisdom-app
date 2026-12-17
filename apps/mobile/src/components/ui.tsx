/** Small design-system primitives. Screens compose these rather than styling ad hoc. */
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type TextProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Fonts, MaxContentWidth, Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Variant = 'display' | 'title' | 'heading' | 'body' | 'reading' | 'label' | 'caption' | 'original';

export function T({ variant = 'body', color, style, ...rest }: TextProps & { variant?: Variant; color?: ThemeColor }) {
  const theme = useTheme();
  const defaultColor: ThemeColor = variant === 'caption' || variant === 'label' ? 'textSecondary' : 'text';
  return <Text maxFontSizeMultiplier={1.8} style={[{ color: theme[color ?? defaultColor] }, text[variant], style]} {...rest} />;
}

const text = StyleSheet.create({
  display: { fontFamily: Fonts.serif, fontSize: 30, lineHeight: 38, fontWeight: '600' },
  title: { fontFamily: Fonts.serif, fontSize: 24, lineHeight: 32, fontWeight: '600' },
  heading: { fontSize: 18, lineHeight: 26, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 24 },
  reading: { fontFamily: Fonts.serif, fontSize: 18, lineHeight: 30 },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  caption: { fontSize: 13, lineHeight: 18 },
  original: { fontSize: 20, lineHeight: 34, textAlign: 'center' },
});

export function Screen({ children, scroll = true, edges }: { children: ReactNode; scroll?: boolean; edges?: ('top' | 'bottom')[] }) {
  const theme = useTheme();
  // On web the tab bar floats over the top of tab screens.
  const webTabInset = Platform.OS === 'web' && (edges ?? ['top']).includes('top') ? 64 : 0;
  const inner = <View style={[styles.content, { paddingTop: Spacing.md + webTabInset }]}>{children}</View>;
  return (
    <SafeAreaView edges={edges ?? ['top']} style={{ flex: 1, backgroundColor: theme.background }}>
      {scroll ? <ScrollView contentContainerStyle={styles.scroll}>{inner}</ScrollView> : inner}
    </SafeAreaView>
  );
}

export function Card({ children, style, onPress, accessibilityLabel }: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: PressableProps['onPress'];
  accessibilityLabel?: string;
}) {
  const theme = useTheme();
  const base = [styles.card, { backgroundColor: theme.surface, borderColor: theme.border }, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [base, pressed && { opacity: 0.85 }]}>
      {children}
    </Pressable>
  );
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ gap: Spacing.sm, marginTop: Spacing.lg }}>
      <View style={styles.row}>
        <T variant="label" style={{ flex: 1 }} accessibilityRole="header">
          {title}
        </T>
        {action}
      </View>
      {children}
    </View>
  );
}

export function Pill({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={[styles.pill, { backgroundColor: active ? theme.accent : theme.accentSoft }]}>
      <T variant="caption" style={{ fontWeight: '600', color: active ? theme.onAccent : theme.text }}>
        {label}
      </T>
    </Pressable>
  );
}

export function Button({ label, onPress, kind = 'primary', icon, disabled }: {
  label: string;
  onPress?: () => void;
  kind?: 'primary' | 'secondary';
  icon?: string;
  disabled?: boolean;
}) {
  const theme = useTheme();
  const primary = kind === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: primary ? theme.accent : 'transparent', borderColor: theme.accent, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
      ]}>
      <T style={{ color: primary ? theme.onAccent : theme.accent, fontWeight: '700' }}>
        {icon ? `${icon}  ` : ''}
        {label}
      </T>
    </Pressable>
  );
}

export function Divider() {
  const theme = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.border, marginVertical: Spacing.md }} />;
}

export function Loading() {
  const theme = useTheme();
  return (
    <View style={styles.center}>
      <ActivityIndicator color={theme.accent} />
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={[styles.center, { gap: Spacing.md }]}>
      <T variant="heading">Something went wrong</T>
      <T variant="caption" style={{ textAlign: 'center' }}>{message}</T>
      {onRetry && <Button label="Try again" kind="secondary" onPress={onRetry} />}
    </View>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <View style={[styles.center, { gap: Spacing.sm }]}>
      <T variant="heading">{title}</T>
      <T variant="caption" style={{ textAlign: 'center' }}>{body}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: Spacing.xxl * 2 },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: Spacing.md, paddingTop: Spacing.md },
  card: { borderRadius: Radius.md, borderWidth: StyleSheet.hairlineWidth, padding: Spacing.md, gap: Spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center' },
  pill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.pill },
  button: { paddingHorizontal: Spacing.lg, paddingVertical: 14, borderRadius: Radius.pill, borderWidth: 1.5, alignItems: 'center' },
  center: { padding: Spacing.xl, alignItems: 'center', justifyContent: 'center' },
});
