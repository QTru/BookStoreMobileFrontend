import { router } from 'expo-router';
import { Text, View, XStack, YStack } from 'tamagui';
import { formatCurrency } from '@/utils/formatCurrency';
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS, formatDateTime } from '@/features/orders/orderLabels';
import type { AdminOrderRow } from '@/types/admin.types';
import { AdminCard } from '@/features/admin/components/AdminUi/AdminUi';

const PAYMENT_COLOR: Record<string, string> = {
  PAID: 'forest',
  FAILED: 'red600',
  CANCELLED: 'charcoal50',
  PENDING: '#b45309',
};

/**
 * One order as a tappable card (opens the order page). Used by the orders list, the dashboard and the account page.
 * `index` (position in a list) staggers the entrance of the first few cards.
 */
export function AdminOrderCard({ order, hideCustomer = false, index = 0 }: { order: AdminOrderRow; hideCustomer?: boolean; index?: number }) {
  const status = ORDER_STATUS[order.status];
  return (
    <AdminCard index={index} onPress={() => router.push(`/admin/orders/${order.orderCode}` as never)}>
      <XStack items="center" justify="space-between" gap={8}>
        <Text shrink={1} text="left" fontSize={15} fontWeight="700" color="forest" numberOfLines={1}>
          {order.orderCode}
        </Text>
        <View rounded={999} px={10} py={2} bg={status.bg as never}>
          <Text fontSize={12} fontWeight="600" color={status.fg as never}>
            {status.label}
          </Text>
        </View>
      </XStack>
      <Text text="left" fontSize={12} color="charcoal60">
        {formatDateTime(order.createdAt)}
      </Text>
      {!hideCustomer && (
        <Text text="left" fontSize={13} color="charcoal" numberOfLines={1}>
          {order.customerName}
          <Text fontSize={12} color="charcoal50">
            {' '}
            · {order.customerEmail}
          </Text>
        </Text>
      )}
      <XStack items="center" justify="space-between" gap={8}>
        <Text shrink={1} text="left" fontSize={12} color="charcoal60" numberOfLines={1}>
          {order.totalQuantity} {order.totalQuantity === 1 ? 'book' : 'books'}
          {order.paymentMethod ? ` · ${PAYMENT_METHOD[order.paymentMethod]}` : ''}
          {order.paymentStatus ? (
            <Text color={(PAYMENT_COLOR[order.paymentStatus] ?? 'charcoal60') as never}>
              {' '}
              · {PAYMENT_STATUS[order.paymentStatus]}
            </Text>
          ) : null}
        </Text>
        <Text fontSize={15} fontWeight="700" color="charcoal">
          {formatCurrency(order.total)}
        </Text>
      </XStack>
    </AdminCard>
  );
}

/** A short, non-scrolling list of order cards (dashboard "Latest orders", account page). Read only. */
export default function AdminOrdersTable({
  orders,
  hideCustomer = false,
  empty = 'No order matches these filters.',
}: {
  orders: AdminOrderRow[] | undefined;
  hideCustomer?: boolean;
  empty?: string;
}) {
  if (!orders || orders.length === 0) {
    return (
      <Text fontSize={14} color="charcoal60">
        {empty}
      </Text>
    );
  }
  return (
    <YStack gap={10}>
      {orders.map((o, i) => (
        <AdminOrderCard key={o.orderCode} order={o} hideCustomer={hideCustomer} index={i} />
      ))}
    </YStack>
  );
}
