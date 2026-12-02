import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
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
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Text style={{ fontSize: 14, color: accent ? colors.accent : colors.charcoal70 }}>{label}</Text>
      <Text style={{ flexShrink: 1, textAlign: 'right', fontSize: 14, color: accent ? colors.accent : muted ? colors.charcoal60 : colors.charcoal }}>
        {value}
      </Text>
    </View>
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
    <View accessibilityLabel="Order summary" style={{ gap: 14, borderRadius: 12, backgroundColor: colors.white, padding: 16, borderWidth: 1, borderColor: colors.charcoal10 }}>
      <Text accessibilityRole="header" style={{ fontFamily: serifFont, fontSize: 20, fontWeight: '700', color: colors.charcoal }}>
        Order summary
      </Text>
      {voucherSlot}
      <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: colors.charcoal10, paddingTop: 14 }}>
        <Row label={`Items (${itemCount})`} value={formatCurrency(subtotal + savings)} />
        {savings > 0 && <Row accent label="Book discounts" value={`−${formatCurrency(savings)}`} />}
        <Row label="Subtotal" value={formatCurrency(subtotal)} />
        {voucherDiscount > 0 && <Row accent label={`Voucher (${voucherCode})`} value={`−${formatCurrency(voucherDiscount)}`} />}
        <Row muted label="Shipping" value={`At checkout · free from ${formatCurrency(FREE_SHIPPING_FROM)}`} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.charcoal10, paddingTop: 12 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.charcoal }}>Total</Text>
          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.charcoal }}>{formatCurrency(subtotal - voucherDiscount)}</Text>
        </View>
      </View>
      {voucherDiscount > 0 && <Text style={{ fontSize: 12, color: colors.charcoal50 }}>The voucher is confirmed again at checkout.</Text>}
      {pending && (
        <Text style={{ fontSize: 12, color: colors.charcoal50 }}>Some items are still loading or unavailable and are not counted.</Text>
      )}
      {soldOutCount > 0 && (
        <Text style={{ borderRadius: 6, backgroundColor: colors.red50, padding: 12, fontSize: 12, color: colors.red700 }}>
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
    </View>
  );
}
