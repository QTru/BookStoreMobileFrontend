import { Text, View, XStack, YStack } from 'tamagui';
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
      <YStack gap={8} role={'radiogroup' as never}>
        {OPTIONS.map(({ value: method, icon: Icon, detail }) => {
          const enabled = allowed.includes(method);
          return (
            <RadioCard key={method} selected={value === method} disabled={!enabled} onPress={() => onChange(method)}>
              <XStack items="center" gap={8}>
                <Icon size={18} color={colors.forest} />
                <Text fontSize={14} fontWeight="600" color="charcoal">
                  {PAYMENT_METHOD[method]}
                </Text>
                {method !== 'COD' && (
                  <View rounded={4} bg={'#fef3c7' as never} px={6} py={1}>
                    <Text fontSize={11} fontWeight="600" color="amber700">
                      Demo
                    </Text>
                  </View>
                )}
              </XStack>
              <Text mt={2} fontSize={13} color="charcoal60" text="left">
                {enabled ? detail : 'Not available for orders with only e-books or audiobooks.'}
              </Text>
            </RadioCard>
          );
        })}
      </YStack>
      {value && value !== 'COD' && (
        <Text mt={12} fontSize={12} color="charcoal50" text="left">
          Online payments are simulated in this demo: no money is taken. You will confirm the payment on the next screen.
        </Text>
      )}
      {value === 'COD' && hasDigital && (
        <Text mt={12} rounded={6} bg="amber50" p={12} fontSize={12} color="amber700" text="left">
          The e-books in this order unlock in your library once you have paid on delivery. Pay online to read them right away.
        </Text>
      )}
    </CheckoutSection>
  );
}
