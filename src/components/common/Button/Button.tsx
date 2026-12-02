import type { ReactNode } from 'react';
import { ActivityIndicator, type StyleProp, type ViewStyle } from 'react-native';
import { Text, XStack } from 'tamagui';
import PressableScale from '@/components/common/PressableScale/PressableScale';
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

/** Rounded button; a press shrinks it slightly (see PressableScale). */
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
    <PressableScale
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={[{ alignSelf: fullWidth ? 'stretch' : 'flex-start', opacity: inactive ? 0.5 : 1 }, style]}
    >
      <XStack
        items="center"
        justify="center"
        gap={8}
        rounded={8}
        borderWidth={1}
        borderColor={v.border as never}
        bg={v.bg as never}
        py={size === 'sm' ? 8 : 12}
        px={size === 'sm' ? 12 : 16}
      >
        {loading ? <ActivityIndicator size="small" color={v.fg} /> : icon}
        {typeof children === 'string' ? (
          <Text color={v.fg as never} fontWeight="600" fontSize={size === 'sm' ? 13 : 15}>
            {children}
          </Text>
        ) : (
          children
        )}
      </XStack>
    </PressableScale>
  );
}
