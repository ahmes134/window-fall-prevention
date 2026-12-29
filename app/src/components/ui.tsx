import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
  type StyleProp,
  type TextProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, radius } from '@/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

interface TxtProps extends TextProps {
  size?: number;
  weight?: keyof typeof fonts;
  color?: string;
}

export function Txt({ size = 15, weight = 'regular', color = colors.text, style, ...rest }: TxtProps) {
  return (
    <Text
      {...rest}
      style={[
        { fontFamily: fonts[weight], fontSize: size, lineHeight: Math.round(size * 1.35), color },
        style,
      ]}
    />
  );
}

export function Screen({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingTop: insets.top + 16,
        paddingHorizontal: 20,
        paddingBottom: 32,
        gap: 16,
      }}
      keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionLabel({ children }: { children: string }) {
  return (
    <Txt size={12} weight="semibold" color={colors.muted} style={styles.sectionLabel}>
      {children}
    </Txt>
  );
}

export function Divider() {
  return <View style={styles.divider} />;
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'outline';
  disabled?: boolean;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, onPress, variant = 'primary', disabled, icon, style }: ButtonProps) {
  const outline = variant === 'outline';
  const textColor = outline ? colors.primary : colors.white;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        outline ? styles.outline : { backgroundColor: colors.primary },
        { opacity: disabled ? 0.4 : pressed ? 0.8 : 1 },
        style,
      ]}>
      {icon && <Ionicons name={icon} size={18} color={textColor} />}
      <Txt weight="semibold" color={textColor} numberOfLines={1}>
        {label}
      </Txt>
    </Pressable>
  );
}

const HOLD_MS = 3000;

/** Fires only after being held down for three seconds. */
export function HoldButton({ label, onComplete }: { label: string; onComplete: () => void }) {
  const progress = useRef(new Animated.Value(0)).current;

  const start = () =>
    Animated.timing(progress, {
      toValue: 1,
      duration: HOLD_MS,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (!finished) return;
      progress.setValue(0);
      onComplete();
    });

  const cancel = () => {
    progress.stopAnimation();
    progress.setValue(0);
  };

  useEffect(() => () => progress.stopAnimation(), [progress]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Press and hold for three seconds"
      onPressIn={start}
      onPressOut={cancel}
      style={[styles.button, styles.hold]}>
      <Animated.View
        style={[
          styles.holdFill,
          { width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) },
        ]}
      />
      <Txt weight="semibold" color={colors.white} selectable={false}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function Pill({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.pill, { backgroundColor: `${color}1A` }]}>
      <Txt size={12} weight="semibold" color={color}>
        {label}
      </Txt>
    </View>
  );
}

interface RowProps {
  title: string;
  detail?: string;
  right?: ReactNode;
  icon?: IconName;
  onPress?: () => void;
}

export function Row({ title, detail, right, icon, onPress }: RowProps) {
  const content = (
    <>
      {icon && <Ionicons name={icon} size={20} color={colors.primary} />}
      <View style={{ flex: 1 }}>
        <Txt weight="medium">{title}</Txt>
        {detail ? (
          <Txt size={13} color={colors.muted}>
            {detail}
          </Txt>
        ) : null}
      </View>
      {right}
    </>
  );
  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
      {content}
    </Pressable>
  );
}

interface ToggleProps {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}

export function Toggle({ label, value, onChange, disabled }: ToggleProps) {
  return (
    <Switch
      accessibilityLabel={label}
      value={value}
      onValueChange={onChange}
      disabled={disabled}
      trackColor={{ true: colors.primary, false: '#B9C7D0' }}
      thumbColor={colors.white}
      // Web only: keeps the thumb white when the switch is on.
      {...({ activeThumbColor: colors.white } as object)}
    />
  );
}

export function BackHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={onBack}
        style={styles.iconButton}>
        <Ionicons name="chevron-back" size={24} color={colors.text} />
      </Pressable>
      <Txt size={22} weight="bold" accessibilityRole="header">
        {title}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.card, padding: 16, gap: 12 },
  sectionLabel: { letterSpacing: 0.6, marginBottom: -8, marginTop: 4 },
  divider: { height: 1, backgroundColor: colors.divider },
  button: {
    height: 52,
    borderRadius: radius.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  outline: { borderWidth: 1.5, borderColor: colors.primary, backgroundColor: colors.card },
  hold: { backgroundColor: colors.critical, overflow: 'hidden' },
  holdFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#8E2717' },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: -10 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
