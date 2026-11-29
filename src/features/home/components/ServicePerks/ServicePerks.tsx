import { Banknote, RotateCcw, ShieldCheck, Truck, type LucideIcon } from 'lucide-react-native';
import { Text, View, XStack } from 'tamagui';
import { colors } from '@/styles/colors';

const PERKS: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Truck, title: 'Fast delivery', text: 'Shipped within 24 hours' },
  { icon: RotateCcw, title: 'Easy returns', text: '7 days for damaged copies' },
  { icon: Banknote, title: 'Cash on delivery', text: 'Pay when your books arrive' },
  { icon: ShieldCheck, title: 'Secure payment', text: 'Cards, transfer and e-wallets' },
];

export default function ServicePerks() {
  return (
    <XStack flexWrap="wrap" gap={12}>
      {PERKS.map(({ icon: Icon, title, text }) => (
        <XStack
          key={title}
          w={'47%' as never}
          grow={1}
          items="center"
          gap={10}
          rounded={8}
          borderWidth={1}
          borderColor="charcoal10"
          bg="white"
          p={12}
        >
          <View rounded={999} bg={'rgba(217,119,54,0.1)' as never} p={8}>
            <Icon size={20} color={colors.accent} />
          </View>
          <View flex={1}>
            <Text fontSize={14} fontWeight="600" color="charcoal" text="left">
              {title}
            </Text>
            <Text fontSize={12} color="charcoal60" text="left">
              {text}
            </Text>
          </View>
        </XStack>
      ))}
    </XStack>
  );
}
