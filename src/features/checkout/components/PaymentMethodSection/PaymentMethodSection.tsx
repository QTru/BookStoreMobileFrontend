import { Text, View } from 'react-native';
import { Banknote, CreditCard, Landmark, Wallet, type LucideIcon } from 'lucide-react-native';
import { PAYMENT_METHOD } from '@/features/orders/orderLabels';
import type { PaymentMethod } from '@/types/order.types';
import { colors } from '@/styles/colors';
import CheckoutSection, { RadioCard } from '../CheckoutSection/CheckoutSection';

const OPTIONS: { value: PaymentMethod; icon: LucideIcon; detail: string }[] = [
  { value: 'COD', icon: Banknote, detail: 'Pay the courier when your books arrive.' },
  { value: 'BANK_TRANSFER', icon: Landmark, detail: 'Transfer from your bank app (VietQR).' },
  { value: 'E_WALLET', icon: Wallet, detail: 'MoMo, ZaloPay or VNPay.' },
  { value: 'CARD', icon: CreditCard, detail: 'Visa, Mastercard or JCB.' },
];

interface PaymentMethodSectionProps {
  step: number;
  /** What the server allows for this order (no cash on delivery for e-books only). */
  allowed: PaymentMethod[];
  value: PaymentMethod | null;
  onChange: (method: PaymentMethod) => void;
  /** The order has e-books / audiobooks (they unlock once paid). */
  hasDigital: boolean;
}

export default function PaymentMethodSection({ step, allowed, value, onChange, hasDigital }: PaymentMethodSectionProps) {
  return (
    <CheckoutSection step={step} icon={CreditCard} title="Payment method">
      <View style={{ gap: 8 }} accessibilityRole="radiogroup">
        {OPTIONS.map(({ value: method, icon: Icon, detail }) => {
          const enabled = allowed.includes(method);
          return (
            <RadioCard key={method} selected={value === method} disabled={!enabled} onPress={() => onChange(method)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Icon size={18} color={colors.forest} />
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>{PAYMENT_METHOD[method]}</Text>
                {method !== 'COD' && (
                  <View style={{ borderRadius: 4, backgroundColor: '#fef3c7', paddingHorizontal: 6, paddingVertical: 1 }}>
                    <Text style={{ fontSize: 11, fontWeight: '600', color: '#92400e' }}>Demo</Text>
                  </View>
                )}
              </View>
              <Text style={{ marginTop: 2, fontSize: 13, color: colors.charcoal60 }}>
                {enabled ? detail : 'Not available for orders with only e-books or audiobooks.'}
              </Text>
            </RadioCard>
          );
        })}
      </View>
      {value && value !== 'COD' && (
        <Text style={{ marginTop: 12, fontSize: 12, color: colors.charcoal50 }}>
          Online payments are simulated in this demo: no money is taken. You will confirm the payment on the next screen.
        </Text>
      )}
      {value === 'COD' && hasDigital && (
        <Text style={{ marginTop: 12, borderRadius: 6, backgroundColor: '#fffbeb', padding: 12, fontSize: 12, color: '#92400e' }}>
          The e-books in this order unlock in your library once you have paid on delivery. Pay online to read them right away.
        </Text>
      )}
    </CheckoutSection>
  );
}
