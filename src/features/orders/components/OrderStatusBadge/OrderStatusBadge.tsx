import { Text, View, XStack } from 'tamagui';
import type { OrderStatus } from '@/types/order.types';
import { ORDER_STATUS } from '../../orderLabels';

interface OrderStatusBadgeProps {
  status: OrderStatus;
  itemCount: number;
  deliveredCount: number;
}

/** Order status pill, plus "Partially delivered" while some packages of a shipping order have arrived. */
export default function OrderStatusBadge({ status, itemCount, deliveredCount }: OrderStatusBadgeProps) {
  const { label, bg, fg } = ORDER_STATUS[status];
  const partial = status === 'SHIPPING' && deliveredCount > 0 && deliveredCount < itemCount;
  return (
    <XStack flexWrap="wrap" items="center" gap={6}>
      <View rounded={999} bg={bg as never} px={10} py={2}>
        <Text fontSize={12} fontWeight="600" color={fg as never}>
          {label}
        </Text>
      </View>
      {partial && (
        <View rounded={999} bg="forest10" px={10} py={2}>
          <Text fontSize={12} fontWeight="600" color="forest">
            Partially delivered
          </Text>
        </View>
      )}
    </XStack>
  );
}
