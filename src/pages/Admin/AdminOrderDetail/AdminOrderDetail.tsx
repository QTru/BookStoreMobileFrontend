import { Pressable } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Text, View, XStack, YStack } from 'tamagui';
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

/** RN Text prop that Tamagui's types omit; it is passed through to the native text. */
const SELECTABLE = { selectable: true } as object;

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <XStack justify="space-between" gap={12} {...(strong ? { borderTopWidth: 1, borderTopColor: 'charcoal10', pt: 8 } : null)}>
      <Text fontSize={strong ? 16 : 14} fontWeight={strong ? '700' : '400'} color={strong ? 'charcoal' : 'charcoal60'}>
        {label}
      </Text>
      <Text fontSize={strong ? 16 : 14} fontWeight={strong ? '700' : '400'} color={strong ? 'accent' : 'charcoal'}>
        {value}
      </Text>
    </XStack>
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
      <Animated.View entering={FadeInDown.duration(220)}>
        <AdminPageHeader
          title={`Order ${order.orderCode}`}
          description={`Placed ${formatDateTime(order.createdAt)}`}
          actions={
            <YStack gap={10} self="stretch">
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
            </YStack>
          }
        />
      </Animated.View>
      {order.status === 'PENDING' && awaitingPayment && (
        <View role="alert" rounded={8} bg="amber50" p={12}>
          <Text fontSize={14} color="amber700">
            Waiting for the customer to pay online: it can be confirmed once it is paid.
          </Text>
        </View>
      )}

      <OrderTimeline order={order} />
      <YStack gap={12}>
        <OrderItems order={order} />
      </YStack>

      <Panel title="Customer">
        <YStack gap={6}>
          <Pressable
            onPress={() => router.push(`/admin/accounts/${customer.id}` as never)}
            accessibilityRole="link"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}
          >
            <UserRound size={16} color={colors.forest} />
            <Text fontSize={15} fontWeight="600" color="forest">
              {customer.fullName}
            </Text>
            {customer.status !== 'ACTIVE' && <StatusBadge {...ACCOUNT_STATUS[customer.status]} />}
          </Pressable>
          <XStack items="center" gap={8}>
            <Mail size={14} color={colors.charcoal70} />
            <Text {...SELECTABLE} fontSize={14} color="charcoal70">
              {customer.email}
            </Text>
          </XStack>
          {customer.phone && (
            <XStack items="center" gap={8}>
              <Phone size={14} color={colors.charcoal70} />
              <Text {...SELECTABLE} fontSize={14} color="charcoal70">
                {customer.phone}
              </Text>
            </XStack>
          )}
        </YStack>
      </Panel>

      {order.shipments.length > 0 && (
        <Panel title="Shipments">
          <YStack gap={10}>
            {order.shipments.map((s) => (
              <XStack key={s.id} items="center" justify="space-between" gap={8}>
                <Pressable
                  onPress={() => router.push(`/admin/shipments?q=${encodeURIComponent(order.orderCode)}` as never)}
                  accessibilityRole="link"
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
                >
                  <PackageCheck size={14} color={colors.forest} />
                  <Text fontSize={14} fontWeight="600" color="forest">
                    #{s.id}
                  </Text>
                </Pressable>
                <Text numberOfLines={1} flex={1} text="left" fontSize={12} color="charcoal60">
                  {s.carrier ?? 'No carrier yet'}
                </Text>
                <StatusBadge {...SHIPMENT_BADGE[s.status]} />
              </XStack>
            ))}
          </YStack>
        </Panel>
      )}

      <Panel title="Amounts">
        <YStack gap={6}>
          <Row label={`Subtotal (${order.totalQuantity} books)`} value={formatCurrency(order.subtotal)} />
          {order.voucherDiscount > 0 && <Row label="Voucher" value={`−${formatCurrency(order.voucherDiscount)}`} />}
          {address && <Row label="Shipping" value={order.shippingFee > 0 ? formatCurrency(order.shippingFee) : 'Free'} />}
          <Row label="Total" value={formatCurrency(order.total)} strong />
        </YStack>
      </Panel>

      {order.payment && (
        <Panel title="Payment">
          <Text fontSize={14} color="charcoal">
            {PAYMENT_METHOD[order.payment.method]}
            {order.payment.provider ? (
              <Text color="charcoal60"> · {order.payment.provider}</Text>
            ) : null}
          </Text>
          <Text fontSize={14} fontWeight="600" color={order.payment.status === 'PAID' ? 'forest' : 'charcoal60'}>
            {PAYMENT_STATUS[order.payment.status]}
            {order.payment.paidAt ? (
              <Text fontWeight="400" color="charcoal60">
                {' '}
                · {formatDate(order.payment.paidAt)}
              </Text>
            ) : null}
          </Text>
        </Panel>
      )}

      {address && (
        <Panel title="Delivery address">
          <YStack gap={2}>
            <Text text="left" fontSize={14} fontWeight="600" color="charcoal">
              {address.name}
            </Text>
            <Text text="left" fontSize={14} color="charcoal70">
              {address.phone}
            </Text>
            <Text text="left" mt={4} fontSize={14} color="charcoal70">
              {address.addressLine}
            </Text>
            <Text text="left" fontSize={14} color="charcoal70">
              {[address.ward, address.district, address.province].filter(Boolean).join(', ')}
            </Text>
          </YStack>
        </Panel>
      )}

      {order.note && (
        <Panel title="Customer note">
          <Text {...SELECTABLE} text="left" fontSize={14} color="charcoal70">
            {order.note}
          </Text>
        </Panel>
      )}
      {order.cancelReason && (
        <Panel title="Cancellation">
          <Text text="left" fontSize={14} color="charcoal70">
            {order.cancelReason}
          </Text>
        </Panel>
      )}
    </AdminScreen>
  );
}
