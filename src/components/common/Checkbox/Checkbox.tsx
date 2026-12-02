import type { ReactNode } from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Check, Minus } from 'lucide-react-native';
import { colors } from '@/styles/colors';

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Partially selected (some children of a parent are checked). */
  indeterminate?: boolean;
  disabled?: boolean;
  /** Label: a string or any element. */
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export default function Checkbox({ checked, onChange, indeterminate = false, disabled = false, children, style }: CheckboxProps) {
  const partial = indeterminate && !checked;
  const filled = checked || partial;

  return (
    <Pressable
      onPress={() => onChange(!checked)}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: partial ? 'mixed' : checked, disabled }}
      style={[{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, opacity: disabled ? 0.6 : 1 }, style]}
    >
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 4,
          borderWidth: 1.5,
          borderColor: filled ? colors.accent : colors.charcoal50,
          backgroundColor: filled ? colors.accent : colors.white,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {checked ? <Check size={14} color={colors.white} strokeWidth={3} /> : partial ? <Minus size={14} color={colors.white} strokeWidth={3} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        {typeof children === 'string' ? <Text style={{ fontSize: 14, color: colors.charcoal }}>{children}</Text> : children}
      </View>
    </Pressable>
  );
}
