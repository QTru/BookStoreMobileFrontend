import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '@/styles/colors';

export type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'danger';

interface ButtonProps {
  children: ReactNode;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: 'md' | 'sm';
  /** Shows a spinner and ignores presses. */
  loading?: boolean;
  disabled?: boolean;
  /** Icon element shown before the label, e.g. `<Pencil size={14} color={colors.charcoal} />`. */
  icon?: ReactNode;
  /** Stretch to the full width of the parent. */
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const VARIANTS: Record<ButtonVariant, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.accent, fg: colors.white, border: colors.accent },
  danger: { bg: colors.red600, fg: colors.white, border: colors.red600 },
  outline: { bg: 'transparent', fg: colors.charcoal, border: colors.charcoal20 },
  ghost: { bg: 'transparent', fg: colors.charcoal70, border: 'transparent' },
};

export default function Button({
  children,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  fullWidth = false,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const v = VARIANTS[variant];
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: v.border,
          backgroundColor: v.bg,
          paddingVertical: size === 'sm' ? 8 : 12,
          paddingHorizontal: size === 'sm' ? 12 : 16,
          opacity: inactive ? 0.5 : pressed ? 0.85 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={v.fg} /> : icon}
      {typeof children === 'string' ? (
        <Text style={{ color: v.fg, fontWeight: '600', fontSize: size === 'sm' ? 13 : 15 }}>{children}</Text>
      ) : (
        children
      )}
    </Pressable>
  );
}
