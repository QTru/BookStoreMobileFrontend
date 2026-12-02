import type { ReactNode } from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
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
    <View style={{ borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.charcoal10, padding: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 }}>
        <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.forest }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.white }}>{step}</Text>
        </View>
        <Icon size={18} color={colors.forest} />
        <Text accessibilityRole="header" style={{ fontFamily: serifFont, fontSize: 18, fontWeight: '700', color: colors.charcoal }}>
          {title}
        </Text>
      </View>
      {children}
    </View>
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
      style={[
        {
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: 12,
          borderRadius: 10,
          borderWidth: 2,
          padding: 12,
          opacity: disabled ? 0.6 : 1,
          borderColor: selected ? colors.forest : colors.charcoal10,
          backgroundColor: selected ? colors.forest05 : colors.white,
        },
        style,
      ]}
    >
      <View
        style={{
          marginTop: 2,
          width: 18,
          height: 18,
          borderRadius: 9,
          borderWidth: 2,
          borderColor: selected ? colors.forest : colors.charcoal20,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {selected && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.forest }} />}
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </Pressable>
  );
}
