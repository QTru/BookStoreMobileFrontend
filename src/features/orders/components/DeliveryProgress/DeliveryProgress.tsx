import { Text, View } from 'react-native';
import type { OrderStatus } from '@/types/order.types';
import { colors } from '@/styles/colors';

interface DeliveryProgressProps {
  status: OrderStatus;
  itemCount: number;
  deliveredCount: number;
}

/**
 * "Delivered 2/3 items" with one bar segment per order line. Lines of one order can arrive in
 * separate packages, so the order is only completed once every segment is filled.
 */
export default function DeliveryProgress({ status, itemCount, deliveredCount }: DeliveryProgressProps) {
  if (status === 'CANCELLED' || itemCount === 0) return null;
  const all = deliveredCount === itemCount;
  const noun = itemCount === 1 ? 'item' : 'items';
  return (
    <View>
      <Text style={{ fontSize: 12, color: colors.charcoal70 }}>
        {all ? (
          <Text style={{ fontWeight: '600', color: colors.forest }}>
            {itemCount === 1 ? 'Item delivered' : `All ${itemCount} items delivered`}
          </Text>
        ) : (
          <>
            Delivered{' '}
            <Text style={{ fontWeight: '600', color: colors.charcoal }}>
              {deliveredCount}/{itemCount}
            </Text>{' '}
            {noun}
          </>
        )}
      </Text>
      <View
        style={{ flexDirection: 'row', gap: 4, marginTop: 4 }}
        accessibilityRole="progressbar"
        accessibilityLabel="Items delivered"
        accessibilityValue={{ min: 0, max: itemCount, now: deliveredCount }}
      >
        {Array.from({ length: itemCount }, (_, i) => (
          <View
            key={i}
            style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i < deliveredCount ? colors.forest : colors.charcoal10 }}
          />
        ))}
      </View>
    </View>
  );
}
