import { Text, View } from 'react-native';
import type { OrderStatus } from '@/types/order.types';
import { colors } from '@/styles/colors';
import { ORDER_STATUS } from '../../orderLabels';

interface OrderStatusBadgeProps {
  status: OrderStatus;
  itemCount: number;
  deliveredCount: number;
}

const pill = { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 } as const;

/** Order status pill, plus "Partially delivered" while some packages of a shipping order have arrived. */
export default function OrderStatusBadge({ status, itemCount, deliveredCount }: OrderStatusBadgeProps) {
  const { label, bg, fg } = ORDER_STATUS[status];
  const partial = status === 'SHIPPING' && deliveredCount > 0 && deliveredCount < itemCount;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
      <View style={[pill, { backgroundColor: bg }]}>
        <Text style={{ fontSize: 12, fontWeight: '600', color: fg }}>{label}</Text>
      </View>
      {partial && (
        <View style={[pill, { backgroundColor: colors.forest10 }]}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.forest }}>Partially delivered</Text>
        </View>
      )}
    </View>
  );
}
