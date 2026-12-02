import { Pressable, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { CheckCheck, Mail, PackageCheck, Phone, UserRound } from 'lucide-react-native';
import { formatCurrency } from '@/utils/formatCurrency';
import { PAYMENT_METHOD, PAYMENT_STATUS, formatDate, formatDateTime } from '@/features/orders/orderLabels';
import OrderStatusBadge from '@/features/orders/components/OrderStatusBadge/OrderStatusBadge';
import OrderTimeline from '@/features/orders/components/OrderTimeline/OrderTimeline';
import OrderItems from '@/features/orders/components/OrderItems/OrderItems';
import Button from '@/components/common/Button/Button';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import { useConfirmOrderMutation, useGetAdminOrderQuery } from '@/features/admin/services/adminApi';
import { adminError } from '@/features/admin/adminErrors';
import { ACCOUNT_STATUS, SHIPMENT_BADGE } from '@/features/admin/adminLabels';
import { AdminPageHeader, AdminScreen, Panel, StatusBadge } from '@/features/admin/components/AdminUi/AdminUi';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { colors } from '@/styles/colors';

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
        ...(strong ? { borderTopWidth: 1, borderTopColor: colors.charcoal10, paddingTop: 8 } : null),
      }}
    >
      <Text style={{ fontSize: strong ? 16 : 14, fontWeight: strong ? '700' : '400', color: strong ? colors.charcoal : colors.charcoal60 }}>
        {label}
      </Text>
      <Text style={{ fontSize: strong ? 16 : 14, fontWeight: strong ? '700' : '400', color: strong ? colors.accent : colors.charcoal }}>
        {value}
      </Text>
    </View>
  );
}

/** One order as the customer sees it, plus who placed it. The back office can confirm it (opening its package). */
export default function AdminOrderDetail() {
  const { code = '' } = useLocalSearchParams<{ code: string }>();
  const { data, isLoading, error, refetch } = useGetAdminOrderQuery(code);
  const dispatch = useAppDispatch();
  const [confirmOrder, { isLoading: confirming }] = useConfirmOrderMutation();

  if (isLoading) {
    return (
      <AdminScreen>
        <Skeleton height={32} width={220} />
        <Skeleton height={320} radius={12} />
      </AdminScreen>
    );
  }
  if (error || !data) {
    const notFound = error && 'status' in error && error.status === 404;
    return (
      <AdminScreen>
        <ErrorBanner message={notFound ? `There is no order ${code}.` : 'Could not load it.'} onRetry={notFound ? undefined : () => void refetch()} />
      </AdminScreen>
    );
  }

  const { order, customer } = data;
  const address = order.shippingAddress;
  // An order paid online can only be confirmed once it is paid; cash on delivery is paid at the door.
  const awaitingPayment = order.payment !== null && order.payment.method !== 'COD' && order.payment.status !== 'PAID';

  const confirm = async () => {
    try {
      const result = await confirmOrder(order.orderCode).unwrap();
      const made = result.order.shipments.length - order.shipments.length;
      dispatch(
        showToast({
          message:
            made > 0
              ? `Order ${order.orderCode} confirmed. A shipment was opened: choose its carrier on the Shipments page.`
              : `Order ${order.orderCode} confirmed.`,
        }),
      );
    } catch (caught) {
      dispatch(showToast({ tone: 'warning', message: adminError(caught).message }));
    }
  };

  return (
    <AdminScreen>
      <Stack.Screen options={{ title: `Order ${order.orderCode}` }} />
      <AdminPageHeader
        title={`Order ${order.orderCode}`}
        description={`Placed ${formatDateTime(order.createdAt)}`}
        actions={
          <View style={{ gap: 10, alignSelf: 'stretch' }}>
            <OrderStatusBadge status={order.status} itemCount={order.itemCount} deliveredCount={order.deliveredCount} />
            {order.status === 'PENDING' && (
              <Button
                onPress={() => void confirm()}
                loading={confirming}
                disabled={confirming || awaitingPayment}
                icon={<CheckCheck size={16} color={colors.white} />}
              >
                Confirm order
              </Button>
            )}
          </View>
        }
      />
      {order.status === 'PENDING' && awaitingPayment && (
        <View accessibilityRole="alert" style={{ borderRadius: 8, backgroundColor: '#fffbeb', padding: 12 }}>
          <Text style={{ fontSize: 14, color: '#92400e' }}>
            Waiting for the customer to pay online: it can be confirmed once it is paid.
          </Text>
        </View>
      )}

      <OrderTimeline order={order} />
      <View style={{ gap: 12 }}>
        <OrderItems order={order} />
      </View>

      <Panel title="Customer">
        <View style={{ gap: 6 }}>
          <Pressable
            onPress={() => router.push(`/admin/accounts/${customer.id}` as never)}
            accessibilityRole="link"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}
          >
            <UserRound size={16} color={colors.forest} />
            <Text style={{ fontSize: 15, fontWeight: '600', color: colors.forest }}>{customer.fullName}</Text>
            {customer.status !== 'ACTIVE' && <StatusBadge {...ACCOUNT_STATUS[customer.status]} />}
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Mail size={14} color={colors.charcoal70} />
            <Text selectable style={{ fontSize: 14, color: colors.charcoal70 }}>
              {customer.email}
            </Text>
          </View>
          {customer.phone && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Phone size={14} color={colors.charcoal70} />
              <Text selectable style={{ fontSize: 14, color: colors.charcoal70 }}>
                {customer.phone}
              </Text>
            </View>
          )}
        </View>
      </Panel>

      {order.shipments.length > 0 && (
        <Panel title="Shipments">
          <View style={{ gap: 10 }}>
            {order.shipments.map((s) => (
              <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <Pressable
                  onPress={() => router.push(`/admin/shipments?q=${encodeURIComponent(order.orderCode)}` as never)}
                  accessibilityRole="link"
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
                >
                  <PackageCheck size={14} color={colors.forest} />
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.forest }}>#{s.id}</Text>
                </Pressable>
                <Text numberOfLines={1} style={{ flex: 1, fontSize: 12, color: colors.charcoal60 }}>
                  {s.carrier ?? 'No carrier yet'}
                </Text>
                <StatusBadge {...SHIPMENT_BADGE[s.status]} />
              </View>
            ))}
          </View>
        </Panel>
      )}

      <Panel title="Amounts">
        <View style={{ gap: 6 }}>
          <Row label={`Subtotal (${order.totalQuantity} books)`} value={formatCurrency(order.subtotal)} />
          {order.voucherDiscount > 0 && <Row label="Voucher" value={`−${formatCurrency(order.voucherDiscount)}`} />}
          {address && <Row label="Shipping" value={order.shippingFee > 0 ? formatCurrency(order.shippingFee) : 'Free'} />}
          <Row label="Total" value={formatCurrency(order.total)} strong />
        </View>
      </Panel>

      {order.payment && (
        <Panel title="Payment">
          <Text style={{ fontSize: 14, color: colors.charcoal }}>
            {PAYMENT_METHOD[order.payment.method]}
            {order.payment.provider ? <Text style={{ color: colors.charcoal60 }}> · {order.payment.provider}</Text> : null}
          </Text>
          <Text style={{ fontSize: 14, fontWeight: '600', color: order.payment.status === 'PAID' ? colors.forest : colors.charcoal60 }}>
            {PAYMENT_STATUS[order.payment.status]}
            {order.payment.paidAt ? (
              <Text style={{ fontWeight: '400', color: colors.charcoal60 }}> · {formatDate(order.payment.paidAt)}</Text>
            ) : null}
          </Text>
        </Panel>
      )}

      {address && (
        <Panel title="Delivery address">
          <View style={{ gap: 2 }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>{address.name}</Text>
            <Text style={{ fontSize: 14, color: colors.charcoal70 }}>{address.phone}</Text>
            <Text style={{ marginTop: 4, fontSize: 14, color: colors.charcoal70 }}>{address.addressLine}</Text>
            <Text style={{ fontSize: 14, color: colors.charcoal70 }}>
              {[address.ward, address.district, address.province].filter(Boolean).join(', ')}
            </Text>
          </View>
        </Panel>
      )}

      {order.note && (
        <Panel title="Customer note">
          <Text selectable style={{ fontSize: 14, color: colors.charcoal70 }}>
            {order.note}
          </Text>
        </Panel>
      )}
      {order.cancelReason && (
        <Panel title="Cancellation">
          <Text style={{ fontSize: 14, color: colors.charcoal70 }}>{order.cancelReason}</Text>
        </Panel>
      )}
    </AdminScreen>
  );
}
