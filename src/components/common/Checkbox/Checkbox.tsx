import { useEffect, type ReactNode } from 'react';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';
import { Check, Minus } from 'lucide-react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Text, View, XStack } from 'tamagui';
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

  // The tick pops in when the box becomes filled.
  const pop = useSharedValue(filled ? 1 : 0);
  useEffect(() => {
    pop.set(withSpring(filled ? 1 : 0, { damping: 14, stiffness: 260 }));
  }, [filled, pop]);
  const markStyle = useAnimatedStyle(() => ({ opacity: pop.value, transform: [{ scale: 0.4 + 0.6 * pop.value }] }));

  return (
    <Pressable
      onPress={() => onChange(!checked)}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: partial ? 'mixed' : checked, disabled }}
      style={[{ opacity: disabled ? 0.6 : 1 }, style]}
    >
      <XStack items="center" gap={10} py={6}>
        <View
          w={20}
          h={20}
          rounded={4}
          borderWidth={1.5}
          borderColor={(filled ? 'accent' : 'charcoal50') as never}
          bg={(filled ? 'accent' : 'white') as never}
          items="center"
          justify="center"
        >
          <Animated.View style={markStyle}>
            {partial ? (
              <Minus size={14} color={colors.white} strokeWidth={3} />
            ) : (
              <Check size={14} color={colors.white} strokeWidth={3} />
            )}
          </Animated.View>
        </View>
        <View flex={1}>
          {typeof children === 'string' ? (
            <Text fontSize={14} color="charcoal">
              {children}
            </Text>
          ) : (
            children
          )}
        </View>
      </XStack>
    </Pressable>
  );
}
