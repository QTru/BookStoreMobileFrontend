import { Text, View } from 'react-native';
import { Banknote, RotateCcw, ShieldCheck, Truck, type LucideIcon } from 'lucide-react-native';
import { colors } from '@/styles/colors';

const PERKS: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Truck, title: 'Fast delivery', text: 'Shipped within 24 hours' },
  { icon: RotateCcw, title: 'Easy returns', text: '7 days for damaged copies' },
  { icon: Banknote, title: 'Cash on delivery', text: 'Pay when your books arrive' },
  { icon: ShieldCheck, title: 'Secure payment', text: 'Cards, transfer and e-wallets' },
];

export default function ServicePerks() {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {PERKS.map(({ icon: Icon, title, text }) => (
        <View
          key={title}
          style={{
            flexBasis: '47%',
            flexGrow: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: colors.charcoal10,
            backgroundColor: colors.white,
            padding: 12,
          }}
        >
          <View style={{ borderRadius: 999, backgroundColor: 'rgba(217,119,54,0.1)', padding: 8 }}>
            <Icon size={20} color={colors.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>{title}</Text>
            <Text style={{ fontSize: 12, color: colors.charcoal60 }}>{text}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}
