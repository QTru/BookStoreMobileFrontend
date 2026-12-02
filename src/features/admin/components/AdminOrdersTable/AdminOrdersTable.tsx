import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { formatCurrency } from '@/utils/formatCurrency';
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS, formatDateTime } from '@/features/orders/orderLabels';
import type { AdminOrderRow } from '@/types/admin.types';
import { AdminCard } from '@/features/admin/components/AdminUi/AdminUi';
import { colors } from '@/styles/colors';

const PAYMENT_COLOR: Record<string, string> = {
  PAID: colors.forest,
  FAILED: colors.red600,
  CANCELLED: colors.charcoal50,
  PENDING: '#b45309',
};

/** One order as a tappable card (opens the order page). Used by the orders list, the dashboard and the account page. */
export function AdminOrderCard({ order, hideCustomer = false }: { order: AdminOrderRow; hideCustomer?: boolean }) {
  const status = ORDER_STATUS[order.status];
  return (
    <AdminCard onPress={() => router.push(`/admin/orders/${order.orderCode}` as never)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Text style={{ flexShrink: 1, fontSize: 15, fontWeight: '700', color: colors.forest }} numberOfLines={1}>
          {order.orderCode}
        </Text>
        <View style={{ borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2, backgroundColor: status.bg }}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: status.fg }}>{status.label}</Text>
        </View>
      </View>
      <Text style={{ fontSize: 12, color: colors.charcoal60 }}>{formatDateTime(order.createdAt)}</Text>
      {!hideCustomer && (
        <Text style={{ fontSize: 13, color: colors.charcoal }} numberOfLines={1}>
          {order.customerName}
          <Text style={{ fontSize: 12, color: colors.charcoal50 }}> · {order.customerEmail}</Text>
        </Text>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Text style={{ flexShrink: 1, fontSize: 12, color: colors.charcoal60 }} numberOfLines={1}>
          {order.totalQuantity} {order.totalQuantity === 1 ? 'book' : 'books'}
          {order.paymentMethod ? ` · ${PAYMENT_METHOD[order.paymentMethod]}` : ''}
          {order.paymentStatus ? (
            <Text style={{ color: PAYMENT_COLOR[order.paymentStatus] ?? colors.charcoal60 }}>
              {' '}
              · {PAYMENT_STATUS[order.paymentStatus]}
            </Text>
          ) : null}
        </Text>
        <Text style={{ fontSize: 15, fontWeight: '700', color: colors.charcoal }}>{formatCurrency(order.total)}</Text>
      </View>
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
    return <Text style={{ fontSize: 14, color: colors.charcoal60 }}>{empty}</Text>;
  }
  return (
    <View style={{ gap: 10 }}>
      {orders.map((o) => (
        <AdminOrderCard key={o.orderCode} order={o} hideCustomer={hideCustomer} />
      ))}
    </View>
  );
}
