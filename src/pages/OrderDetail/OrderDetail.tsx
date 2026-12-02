import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, CircleCheck, PackageX, X } from 'lucide-react-native';
import { useAppSelector } from '@/store/hooks';
import { selectUser } from '@/features/auth/authSlice';
import { formatCurrency } from '@/utils/formatCurrency';
import { useGetMyOrderQuery } from '@/features/orders/services/orderApi';
import { PAYMENT_METHOD, PAYMENT_STATUS, formatDate, formatDateTime } from '@/features/orders/orderLabels';
import OrderStatusBadge from '@/features/orders/components/OrderStatusBadge/OrderStatusBadge';
import DeliveryProgress from '@/features/orders/components/DeliveryProgress/DeliveryProgress';
import OrderTimeline from '@/features/orders/components/OrderTimeline/OrderTimeline';
import OrderItems from '@/features/orders/components/OrderItems/OrderItems';
import OrderActions from '@/features/orders/components/OrderActions/OrderActions';
import Screen from '@/components/common/Screen/Screen';
import Button from '@/components/common/Button/Button';
import EmptyState from '@/components/common/EmptyState/EmptyState';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import type { OrderDetail as Order } from '@/types/order.types';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.charcoal10, padding: 14 }}>
      <Text accessibilityRole="header" style={{ marginBottom: 8, fontSize: 15, fontWeight: '600', color: colors.charcoal }}>
        {title}
      </Text>
      {children}
    </View>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View
      style={[
        { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
        strong && { borderTopWidth: 1, borderTopColor: colors.charcoal10, paddingTop: 8, marginTop: 4 },
      ]}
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

/** Shown once after checkout (?status=placed) or the demo payment (?status=paid). */
function JustPlacedBanner({ status, order, onClose }: { status: 'placed' | 'paid'; order: Order; onClose: () => void }) {
  const digitalOnly = order.shippingAddress === null;
  const message =
    status === 'paid'
      ? digitalOnly
        ? 'Payment received. Your e-books are in your library.'
        : 'Payment received. We will confirm your order and prepare it for delivery.'
      : 'Thank you! Your order has been placed. We will confirm it shortly.';
  return (
    <View
      accessibilityRole="alert"
      style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, borderRadius: 10, backgroundColor: colors.forest10, padding: 14 }}
    >
      <CircleCheck size={20} color={colors.forest} style={{ marginTop: 1 }} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.forest }}>
          {status === 'paid' ? 'Payment successful' : 'Order placed'}
        </Text>
        <Text style={{ fontSize: 14, color: colors.forest }}>{message}</Text>
      </View>
      <Pressable onPress={onClose} accessibilityLabel="Dismiss" accessibilityRole="button" hitSlop={8}>
        <X size={16} color={colors.forest} />
      </Pressable>
    </View>
  );
}

function BackLink() {
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/orders' as never))}
      accessibilityRole="link"
      hitSlop={8}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}
    >
      <ArrowLeft size={16} color={colors.charcoal60} />
      <Text style={{ fontSize: 14, color: colors.charcoal60 }}>My orders</Text>
    </Pressable>
  );
}

/** One order (behind Protected): timeline, packages, amounts, payment and address. */
export default function OrderDetail() {
  const { code = '', status } = useLocalSearchParams<{ code: string; status?: string }>();
  // Read once, then dropped from the route params so coming back to the screen does not show it again.
  const [justPlaced, setJustPlaced] = useState<'placed' | 'paid' | null>(() =>
    status === 'placed' || status === 'paid' ? status : null,
  );
  useEffect(() => {
    if (status) router.setParams({ status: undefined } as never);
  }, [status]);
  const user = useAppSelector(selectUser)!;
  const { data: order, isLoading, isFetching, error, refetch } = useGetMyOrderQuery({ accountId: user.id, code });

  if (isLoading) {
    return (
      <Screen gap={12}>
        <BackLink />
        <Skeleton height={90} radius={12} />
        <Skeleton height={220} radius={12} />
        <Skeleton height={160} radius={12} />
      </Screen>
    );
  }
  if (error || !order) {
    const notFound = !!error && 'status' in error && error.status === 404;
    return (
      <Screen gap={12}>
        <BackLink />
        <EmptyState
          icon={PackageX}
          title={notFound ? 'Order not found' : (error?.message ?? 'Something went wrong')}
          text={notFound ? `There is no order ${code} on your account.` : undefined}
          action={notFound ? undefined : <Button onPress={() => void refetch()}>Try again</Button>}
        />
      </Screen>
    );
  }

  const address = order.shippingAddress;
  return (
    <Screen gap={16} onRefresh={() => void refetch()} refreshing={isFetching}>
      <BackLink />
      <View style={{ gap: 4 }}>
        <Text accessibilityRole="header" style={{ fontFamily: serifFont, fontSize: 24, fontWeight: '700', color: colors.charcoal }}>
          Order {order.orderCode}
        </Text>
        <Text style={{ fontSize: 14, color: colors.charcoal60 }}>Placed {formatDateTime(order.createdAt)}</Text>
        <View style={{ marginTop: 4, gap: 10 }}>
          <View style={{ alignSelf: 'flex-start' }}>
            <OrderStatusBadge status={order.status} itemCount={order.itemCount} deliveredCount={order.deliveredCount} />
          </View>
          <DeliveryProgress status={order.status} itemCount={order.itemCount} deliveredCount={order.deliveredCount} />
        </View>
      </View>
      {justPlaced && <JustPlacedBanner status={justPlaced} order={order} onClose={() => setJustPlaced(null)} />}

      <OrderActions code={order.orderCode} status={order.status} paymentDueAt={order.paymentDueAt} />
      <OrderTimeline order={order} />
      <OrderItems order={order} />

      <Panel title="Order summary">
        <View style={{ gap: 6 }}>
          <Row
            label={`Subtotal (${order.totalQuantity} ${order.totalQuantity === 1 ? 'book' : 'books'})`}
            value={formatCurrency(order.subtotal)}
          />
          {order.voucherDiscount > 0 && <Row label="Voucher" value={`−${formatCurrency(order.voucherDiscount)}`} />}
          {address && <Row label="Shipping" value={order.shippingFee > 0 ? formatCurrency(order.shippingFee) : 'Free'} />}
          <Row label="Total" value={formatCurrency(order.total)} strong />
        </View>
      </Panel>

      {order.payment && (
        <Panel title="Payment">
          <Text style={{ fontSize: 14, color: colors.charcoal }}>
            {PAYMENT_METHOD[order.payment.method]}
            {order.payment.provider && <Text style={{ color: colors.charcoal60 }}> · {order.payment.provider}</Text>}
          </Text>
          <Text style={{ fontSize: 14, fontWeight: '600', color: order.payment.status === 'PAID' ? colors.forest : colors.charcoal60 }}>
            {PAYMENT_STATUS[order.payment.status]}
            {order.payment.paidAt && (
              <Text style={{ fontWeight: '400', color: colors.charcoal60 }}> · {formatDate(order.payment.paidAt)}</Text>
            )}
          </Text>
        </Panel>
      )}

      {address && (
        <Panel title="Delivery address">
          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>{address.name}</Text>
          <Text style={{ fontSize: 14, color: colors.charcoal70 }}>{address.phone}</Text>
          <Text style={{ marginTop: 4, fontSize: 14, color: colors.charcoal70 }}>
            {address.addressLine}
            {'\n'}
            {[address.ward, address.district, address.province].filter(Boolean).join(', ')}
          </Text>
        </Panel>
      )}

      {order.note && (
        <Panel title="Note">
          <Text style={{ fontSize: 14, color: colors.charcoal70 }}>{order.note}</Text>
        </Panel>
      )}
    </Screen>
  );
}
