import { Pressable } from 'react-native';
import { router } from 'expo-router';
import { Text, XStack, YStack } from 'tamagui';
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

function Row({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <XStack justify="space-between" gap={12}>
      <Text flex={1} fontSize={14} color={accent ? 'accent' : 'charcoal70'} text="left">
        {label}
      </Text>
      <Text fontSize={14} color={accent ? 'accent' : 'charcoal'}>
        {value}
      </Text>
    </XStack>
  );
}

/** The lines and amounts as the server priced them, and the "Place order" button. */
export default function CheckoutSummary({ quote, placing, refreshing, onPlaceOrder }: CheckoutSummaryProps) {
  const copies = quote.lines.reduce((sum, l) => sum + l.quantity, 0);
  return (
    <YStack gap={14} rounded={12} bg="white" borderWidth={1} borderColor="charcoal10" p={16}>
      <Text role="heading" style={{ fontFamily: serifFont }} fontSize={20} fontWeight="700" color="charcoal" text="left">
        Order summary
      </Text>

      <YStack gap={12}>
        {quote.lines.map((line) => (
          <XStack key={line.variantId} gap={12}>
            <Pressable onPress={() => router.push(`/books/${line.slug}` as never)} accessibilityRole="link" accessibilityLabel={line.title}>
              <BookCover src={line.coverUrl} title={line.title} iconSize={16} style={{ width: 48, borderRadius: 4 }} />
            </Pressable>
            <YStack flex={1}>
              <Text numberOfLines={2} fontSize={14} fontWeight="600" color="charcoal" text="left">
                {line.title}
              </Text>
              <Text fontSize={12} color="charcoal60" text="left">
                {FORMAT_LABELS[line.formatType]} · {line.quantity} × {formatCurrency(line.unitPrice)}
              </Text>
            </YStack>
            <Text fontSize={14} fontWeight="600" color="charcoal">
              {formatCurrency(line.amount)}
            </Text>
          </XStack>
        ))}
      </YStack>

      <YStack gap={8} borderTopWidth={1} borderTopColor="charcoal10" pt={14}>
        <Row label={`Subtotal (${copies} ${copies === 1 ? 'item' : 'items'})`} value={formatCurrency(quote.subtotal)} />
        {quote.voucherDiscount > 0 && (
          <Row label={`Voucher (${quote.voucherCode})`} value={`−${formatCurrency(quote.voucherDiscount)}`} accent />
        )}
        <Row
          label="Shipping"
          value={!quote.requiresAddress ? 'No shipping' : quote.shippingFee > 0 ? formatCurrency(quote.shippingFee) : 'Free'}
        />
        <XStack justify="space-between" borderTopWidth={1} borderTopColor="charcoal10" pt={12}>
          <Text fontSize={16} fontWeight="700" color="charcoal">
            Total
          </Text>
          <Text fontSize={16} fontWeight="700" color="accent">
            {formatCurrency(quote.total)}
          </Text>
        </XStack>
      </YStack>

      {quote.voucherReason && (
        <XStack items="flex-start" gap={8} rounded={6} bg="amber50" p={12}>
          <AlertTriangle size={14} color={colors.amber700} style={{ marginTop: 2 }} />
          <Text flex={1} fontSize={12} color="amber700" text="left">
            {quote.voucherReason}.{' '}
            <Text onPress={() => router.push('/cart' as never)} role="link" fontSize={12} fontWeight="600" color="amber700" textDecorationLine="underline">
              Change it in your cart
            </Text>
          </Text>
        </XStack>
      )}
      {quote.freeShippingRemaining > 0 && (
        <XStack items="flex-start" gap={8} rounded={6} bg="forest05" p={12}>
          <Truck size={14} color={colors.forest} style={{ marginTop: 2 }} />
          <Text flex={1} fontSize={12} color="forest" text="left">
            Add {formatCurrency(quote.freeShippingRemaining)} more for free shipping (orders from {formatCurrency(quote.freeShippingFrom)}).
          </Text>
        </XStack>
      )}
      {quote.soldOutCount > 0 && (
        <Text fontSize={12} color="charcoal60" text="left">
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
      <Pressable onPress={() => router.push('/cart' as never)} accessibilityRole="link">
        <XStack items="center" justify="center" gap={4}>
          <ArrowLeft size={14} color={colors.charcoal60} />
          <Text fontSize={14} color="charcoal60">
            Back to cart
          </Text>
        </XStack>
      </Pressable>
    </YStack>
  );
}
