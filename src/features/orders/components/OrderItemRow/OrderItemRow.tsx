import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import BookCover from '@/components/common/BookCover/BookCover';
import { FORMAT_LABELS } from '@/features/catalogue/catalogueLabels';
import { formatCurrency } from '@/utils/formatCurrency';
import type { OrderLine } from '@/types/order.types';
import { colors } from '@/styles/colors';
import { DELIVERY_STATE, formatDate } from '../../orderLabels';

/** One order line: cover, title (opens the book), format, quantity × price and its delivery state. */
export default function OrderItemRow({ item }: { item: OrderLine }) {
  const state = DELIVERY_STATE[item.deliveryState];
  const open = () => router.push(`/books/${item.slug}` as never);
  return (
    <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 12 }}>
      <Pressable onPress={open} accessibilityRole="link" accessibilityLabel={item.productTitle}>
        <BookCover src={item.coverImageUrl} title={item.productTitle} iconSize={18} style={{ width: 56, borderRadius: 4 }} />
      </Pressable>
      <View style={{ flex: 1 }}>
        <Pressable onPress={open} accessibilityRole="link">
          <Text numberOfLines={2} style={{ fontSize: 15, fontWeight: '600', color: colors.charcoal }}>
            {item.productTitle}
          </Text>
        </Pressable>
        <Text style={{ fontSize: 12, color: colors.charcoal60 }}>
          {FORMAT_LABELS[item.formatType]} · {item.quantity} × {formatCurrency(item.unitPrice)}
        </Text>
        <Text style={{ marginTop: 4, fontSize: 12, fontWeight: '600', color: state.color }}>
          {state.label}
          {item.deliveredAt && (
            <Text style={{ fontWeight: '400', color: colors.charcoal60 }}> · {formatDate(item.deliveredAt)}</Text>
          )}
        </Text>
      </View>
      <Text style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>{formatCurrency(item.amount)}</Text>
    </View>
  );
}
