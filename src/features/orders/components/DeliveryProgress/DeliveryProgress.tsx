import { Text, View, XStack } from 'tamagui';
import type { OrderStatus } from '@/types/order.types';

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
      <Text fontSize={12} color="charcoal70" text="left">
        {all ? (
          <Text fontWeight="600" color="forest">
            {itemCount === 1 ? 'Item delivered' : `All ${itemCount} items delivered`}
          </Text>
        ) : (
          <>
            Delivered{' '}
            <Text fontWeight="600" color="charcoal">
              {deliveredCount}/{itemCount}
            </Text>{' '}
            {noun}
          </>
        )}
      </Text>
      <XStack
        gap={4}
        mt={4}
        role="progressbar"
        aria-label="Items delivered"
        aria-valuemin={0}
        aria-valuemax={itemCount}
        aria-valuenow={deliveredCount}
      >
        {Array.from({ length: itemCount }, (_, i) => (
          <View key={i} flex={1} h={6} rounded={3} bg={i < deliveredCount ? 'forest' : 'charcoal10'} />
        ))}
      </XStack>
    </View>
  );
}
