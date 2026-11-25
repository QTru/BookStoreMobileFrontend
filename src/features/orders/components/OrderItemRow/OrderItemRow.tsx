import { Pressable } from 'react-native';
import { router } from 'expo-router';
import { Text, View, XStack } from 'tamagui';
import BookCover from '@/components/common/BookCover/BookCover';
import { FORMAT_LABELS } from '@/features/catalogue/catalogueLabels';
import { formatCurrency } from '@/utils/formatCurrency';
import type { OrderLine } from '@/types/order.types';
import { DELIVERY_STATE, formatDate } from '../../orderLabels';

/** One order line: cover, title (opens the book), format, quantity × price and its delivery state. */
export default function OrderItemRow({ item }: { item: OrderLine }) {
  const state = DELIVERY_STATE[item.deliveryState];
  const open = () => router.push(`/books/${item.slug}` as never);
  return (
    <XStack gap={12} py={12}>
      <Pressable onPress={open} accessibilityRole="link" accessibilityLabel={item.productTitle}>
        <BookCover src={item.coverImageUrl} title={item.productTitle} iconSize={18} style={{ width: 56, borderRadius: 4 }} />
      </Pressable>
      <View flex={1}>
        <Pressable onPress={open} accessibilityRole="link">
          <Text numberOfLines={2} fontSize={15} fontWeight="600" color="charcoal" text="left">
            {item.productTitle}
          </Text>
        </Pressable>
        <Text fontSize={12} color="charcoal60" text="left">
          {FORMAT_LABELS[item.formatType]} · {item.quantity} × {formatCurrency(item.unitPrice)}
        </Text>
        <Text mt={4} fontSize={12} fontWeight="600" color={state.color as never} text="left">
          {state.label}
          {item.deliveredAt && (
            <Text fontWeight="400" color="charcoal60">
              {' '}
              · {formatDate(item.deliveredAt)}
            </Text>
          )}
        </Text>
      </View>
      <Text fontSize={14} fontWeight="600" color="charcoal">
        {formatCurrency(item.amount)}
      </Text>
    </XStack>
  );
}
