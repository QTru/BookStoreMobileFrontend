import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AlertTriangle, ArrowLeft, Lock, Truck } from 'lucide-react-native';
import BookCover from '@/components/common/BookCover/BookCover';
import Button from '@/components/common/Button/Button';
import { FORMAT_LABELS } from '@/features/catalogue/catalogueLabels';
import { formatCurrency } from '@/utils/formatCurrency';
import type { CheckoutQuote } from '@/types/checkout.types';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

interface CheckoutSummaryProps {
  quote: CheckoutQuote;
  /** The order is being placed. */
  placing: boolean;
  /** The quote is being fetched again (after a change was reported): the button waits. */
  refreshing: boolean;
  onPlaceOrder: () => void;
}

function Row({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Text style={{ flex: 1, fontSize: 14, color: color ?? colors.charcoal70 }}>{label}</Text>
      <Text style={{ fontSize: 14, color: color ?? colors.charcoal }}>{value}</Text>
    </View>
  );
}

/** The lines and amounts as the server priced them, and the "Place order" button. */
export default function CheckoutSummary({ quote, placing, refreshing, onPlaceOrder }: CheckoutSummaryProps) {
  const copies = quote.lines.reduce((sum, l) => sum + l.quantity, 0);
  return (
    <View style={{ gap: 14, borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.charcoal10, padding: 16 }}>
      <Text accessibilityRole="header" style={{ fontFamily: serifFont, fontSize: 20, fontWeight: '700', color: colors.charcoal }}>
        Order summary
      </Text>

      <View style={{ gap: 12 }}>
        {quote.lines.map((line) => (
          <View key={line.variantId} style={{ flexDirection: 'row', gap: 12 }}>
            <Pressable onPress={() => router.push(`/books/${line.slug}` as never)} accessibilityRole="link" accessibilityLabel={line.title}>
              <BookCover src={line.coverUrl} title={line.title} iconSize={16} style={{ width: 48, borderRadius: 4 }} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={2} style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>
                {line.title}
              </Text>
              <Text style={{ fontSize: 12, color: colors.charcoal60 }}>
                {FORMAT_LABELS[line.formatType]} · {line.quantity} × {formatCurrency(line.unitPrice)}
              </Text>
            </View>
            <Text style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>{formatCurrency(line.amount)}</Text>
          </View>
        ))}
      </View>

      <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: colors.charcoal10, paddingTop: 14 }}>
        <Row label={`Subtotal (${copies} ${copies === 1 ? 'item' : 'items'})`} value={formatCurrency(quote.subtotal)} />
        {quote.voucherDiscount > 0 && (
          <Row label={`Voucher (${quote.voucherCode})`} value={`−${formatCurrency(quote.voucherDiscount)}`} color={colors.accent} />
        )}
        <Row
          label="Shipping"
          value={!quote.requiresAddress ? 'No shipping' : quote.shippingFee > 0 ? formatCurrency(quote.shippingFee) : 'Free'}
        />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.charcoal10, paddingTop: 12 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.charcoal }}>Total</Text>
          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.accent }}>{formatCurrency(quote.total)}</Text>
        </View>
      </View>

      {quote.voucherReason && (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 6, backgroundColor: '#fffbeb', padding: 12 }}>
          <AlertTriangle size={14} color="#92400e" style={{ marginTop: 2 }} />
          <Text style={{ flex: 1, fontSize: 12, color: '#92400e' }}>
            {quote.voucherReason}.{' '}
            <Text onPress={() => router.push('/cart' as never)} accessibilityRole="link" style={{ fontWeight: '600', textDecorationLine: 'underline' }}>
              Change it in your cart
            </Text>
          </Text>
        </View>
      )}
      {quote.freeShippingRemaining > 0 && (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 6, backgroundColor: colors.forest05, padding: 12 }}>
          <Truck size={14} color={colors.forest} style={{ marginTop: 2 }} />
          <Text style={{ flex: 1, fontSize: 12, color: colors.forest }}>
            Add {formatCurrency(quote.freeShippingRemaining)} more for free shipping (orders from {formatCurrency(quote.freeShippingFrom)}).
          </Text>
        </View>
      )}
      {quote.soldOutCount > 0 && (
        <Text style={{ fontSize: 12, color: colors.charcoal60 }}>
          {quote.soldOutCount === 1
            ? '1 out-of-stock item stays in your cart and is not part of this order.'
            : `${quote.soldOutCount} out-of-stock items stay in your cart and are not part of this order.`}
        </Text>
      )}

      <Button
        fullWidth
        loading={placing}
        disabled={refreshing}
        onPress={onPlaceOrder}
        icon={placing ? undefined : <Lock size={16} color={colors.white} />}
      >
        {placing ? 'Placing order…' : `Place order · ${formatCurrency(quote.total)}`}
      </Button>
      <Pressable
        onPress={() => router.push('/cart' as never)}
        accessibilityRole="link"
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}
      >
        <ArrowLeft size={14} color={colors.charcoal60} />
        <Text style={{ fontSize: 14, color: colors.charcoal60 }}>Back to cart</Text>
      </Pressable>
    </View>
  );
}
