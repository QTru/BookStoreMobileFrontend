import type { ReactNode } from 'react';
import { Text, XStack, YStack } from 'tamagui';
import { router } from 'expo-router';
import { Lock, LogIn } from 'lucide-react-native';
import { formatCurrency } from '@/utils/formatCurrency';
import { useAppSelector } from '@/store/hooks';
import { selectIsLoggedIn } from '@/features/auth/authSlice';
import { useRequireAuth } from '@/features/auth/hooks/useRequireAuth';
import Button from '@/components/common/Button/Button';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

/** Same as app.shipping.free-from on the backend (the checkout page shows the server's figure). */
const FREE_SHIPPING_FROM = 300_000;

interface CartSummaryProps {
  itemCount: number;
  /** Sale prices × quantities: the order subtotal vouchers are checked against. */
  subtotal: number;
  /** Cover price minus sale price, over all copies. */
  savings: number;
  /** Voucher taken off the subtotal (0 when none applies). */
  voucherDiscount: number;
  voucherCode: string | null;
  /** The voucher field, shown above the totals. */
  voucherSlot: ReactNode;
  /** Lines still loading or not available are not in the totals. */
  pending: boolean;
  /** Lines whose edition sold out: kept in the cart but not in the totals. */
  soldOutCount: number;
}

function Row({ label, value, accent = false, muted = false }: { label: string; value: string; accent?: boolean; muted?: boolean }) {
  return (
    <XStack justify="space-between" gap={12}>
      <Text fontSize={14} color={accent ? 'accent' : 'charcoal70'}>
        {label}
      </Text>
      <Text shrink={1} text="right" fontSize={14} color={accent ? 'accent' : muted ? 'charcoal60' : 'charcoal'}>
        {value}
      </Text>
    </XStack>
  );
}

export default function CartSummary({
  itemCount,
  subtotal,
  savings,
  voucherDiscount,
  voucherCode,
  voucherSlot,
  pending,
  soldOutCount,
}: CartSummaryProps) {
  const isLoggedIn = useAppSelector(selectIsLoggedIn);
  const requireAuth = useRequireAuth();

  // Checkout needs an account; the cart is kept and the user comes back here after logging in.
  const checkout = () => {
    if (requireAuth('/cart')) router.push('/checkout');
  };

  return (
    <YStack aria-label="Order summary" gap={14} rounded={12} bg="white" p={16} borderWidth={1} borderColor="charcoal10">
      <Text role="heading" style={{ fontFamily: serifFont }} fontSize={20} fontWeight="700" color="charcoal" text="left">
        Order summary
      </Text>
      {voucherSlot}
      <YStack gap={8} borderTopWidth={1} borderTopColor="charcoal10" pt={14}>
        <Row label={`Items (${itemCount})`} value={formatCurrency(subtotal + savings)} />
        {savings > 0 && <Row accent label="Book discounts" value={`−${formatCurrency(savings)}`} />}
        <Row label="Subtotal" value={formatCurrency(subtotal)} />
        {voucherDiscount > 0 && <Row accent label={`Voucher (${voucherCode})`} value={`−${formatCurrency(voucherDiscount)}`} />}
        <Row muted label="Shipping" value={`At checkout · free from ${formatCurrency(FREE_SHIPPING_FROM)}`} />
        <XStack justify="space-between" borderTopWidth={1} borderTopColor="charcoal10" pt={12}>
          <Text fontSize={16} fontWeight="700" color="charcoal">
            Total
          </Text>
          <Text fontSize={16} fontWeight="700" color="charcoal">
            {formatCurrency(subtotal - voucherDiscount)}
          </Text>
        </XStack>
      </YStack>
      {voucherDiscount > 0 && (
        <Text fontSize={12} color="charcoal50" text="left">
          The voucher is confirmed again at checkout.
        </Text>
      )}
      {pending && (
        <Text fontSize={12} color="charcoal50" text="left">
          Some items are still loading or unavailable and are not counted.
        </Text>
      )}
      {soldOutCount > 0 && (
        <Text rounded={6} bg="red50" p={12} fontSize={12} color="red700" text="left">
          {soldOutCount === 1 ? '1 item is' : `${soldOutCount} items are`} out of stock and not included. Remove{' '}
          {soldOutCount === 1 ? 'it' : 'them'} or switch to another format.
        </Text>
      )}
      <Button
        fullWidth
        disabled={isLoggedIn && itemCount === 0}
        onPress={checkout}
        icon={isLoggedIn ? <Lock size={16} color={colors.white} /> : <LogIn size={18} color={colors.white} />}
      >
        {isLoggedIn ? 'Checkout' : 'Log in to checkout'}
      </Button>
    </YStack>
  );
}
