import type { ReactNode } from 'react';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';
import { Text, View, XStack, YStack } from 'tamagui';
import type { LucideIcon } from 'lucide-react-native';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

/** A numbered panel of the checkout screen ("1 Delivery address", "2 Payment"...). */
export default function CheckoutSection({
  step,
  icon: Icon,
  title,
  children,
}: {
  step: number;
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    <YStack rounded={12} bg="white" borderWidth={1} borderColor="charcoal10" p={14}>
      <XStack items="center" gap={8} mb={14}>
        <View w={28} h={28} rounded={14} items="center" justify="center" bg="forest">
          <Text fontSize={14} fontWeight="600" color="white">
            {step}
          </Text>
        </View>
        <Icon size={18} color={colors.forest} />
        <Text role="heading" style={{ fontFamily: serifFont }} fontSize={18} fontWeight="700" color="charcoal">
          {title}
        </Text>
      </XStack>
      {children}
    </YStack>
  );
}

/** A selectable card with a radio dot (address and payment choices). */
export function RadioCard({
  selected,
  disabled,
  onPress,
  children,
  style,
}: {
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled: !!disabled }}
      style={style}
    >
      <XStack
        items="flex-start"
        gap={12}
        rounded={10}
        borderWidth={2}
        p={12}
        opacity={disabled ? 0.6 : 1}
        borderColor={selected ? 'forest' : 'charcoal10'}
        bg={selected ? 'forest05' : 'white'}
      >
        <View
          mt={2}
          w={18}
          h={18}
          rounded={9}
          borderWidth={2}
          borderColor={selected ? 'forest' : 'charcoal20'}
          items="center"
          justify="center"
        >
          {selected && <View w={8} h={8} rounded={4} bg="forest" />}
        </View>
        <View flex={1}>{children}</View>
      </XStack>
    </Pressable>
  );
}
