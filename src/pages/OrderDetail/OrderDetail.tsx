import { useEffect, useState, type ReactNode } from 'react';
import { Pressable } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, CircleCheck, PackageX, X } from 'lucide-react-native';
import { Text, View, XStack, YStack } from 'tamagui';
import { useAppSelector } from '@/store/hooks';
import { selectUser } from '@/features/auth/authSlice';
import { formatCurrency } from '@/utils/formatCurrency';
import { useGetMyOrderQuery } from '@/features/orders/services/orderApi';
import { PAYMENT_METHOD, PAYMENT_STATUS, formatDate, formatDateTime, isFinalOrderStatus } from '@/features/orders/orderLabels';
import OrderStatusBadge from '@/features/orders/components/OrderStatusBadge/OrderStatusBadge';
import DeliveryProgress from '@/features/orders/components/DeliveryProgress/DeliveryProgress';
import OrderTimeline from '@/features/orders/components/OrderTimeline/OrderTimeline';
import OrderItems from '@/features/orders/components/OrderItems/OrderItems';
import OrderActions from '@/features/orders/components/OrderActions/OrderActions';
import Screen from '@/components/common/Screen/Screen';
import Button from '@/components/common/Button/Button';
import EmptyState from '@/components/common/EmptyState/EmptyState';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import StaleBanner from '@/components/common/StaleBanner/StaleBanner';
import { usePolling } from '@/hooks/usePolling';
import { ORDERS_POLL_MS } from '@/config/env';
import type { OrderDetail as Order } from '@/types/order.types';
import { colors } from '@/styles/colors';
import { serifFont } from '@/styles/fonts';

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <YStack rounded={12} bg="white" borderWidth={1} borderColor="charcoal10" p={14}>
      <Text role="heading" mb={8} fontSize={15} fontWeight="600" color="charcoal" text="left">
        {title}
      </Text>
      {children}
    </YStack>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <XStack
      justify="space-between"
      gap={12}
      borderTopWidth={strong ? 1 : 0}
      borderColor="charcoal10"
      pt={strong ? 8 : 0}
      mt={strong ? 4 : 0}
    >
      <Text fontSize={strong ? 16 : 14} fontWeight={strong ? '700' : '400'} color={strong ? 'charcoal' : 'charcoal60'}>
        {label}
      </Text>
      <Text fontSize={strong ? 16 : 14} fontWeight={strong ? '700' : '400'} color={strong ? 'accent' : 'charcoal'}>
        {value}
      </Text>
    </XStack>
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
    <Animated.View entering={FadeIn.duration(250)}>
      <XStack role="alert" items="flex-start" gap={12} rounded={10} bg="forest10" p={14}>
        <View mt={1}>
          <CircleCheck size={20} color={colors.forest} />
        </View>
        <View flex={1}>
          <Text fontSize={14} fontWeight="600" color="forest" text="left">
            {status === 'paid' ? 'Payment successful' : 'Order placed'}
          </Text>
          <Text fontSize={14} color="forest" text="left">
            {message}
          </Text>
        </View>
        <Pressable onPress={onClose} accessibilityLabel="Dismiss" accessibilityRole="button" hitSlop={8}>
          <X size={16} color={colors.forest} />
        </Pressable>
      </XStack>
    </Animated.View>
  );
}

function BackLink() {
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/orders' as never))}
      accessibilityRole="link"
      hitSlop={8}
      style={{ alignSelf: 'flex-start' }}
    >
      <XStack items="center" gap={4}>
        <ArrowLeft size={16} color={colors.charcoal60} />
        <Text fontSize={14} color="charcoal60">
          My orders
        </Text>
      </XStack>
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

  // Poll while the order can still change; stop once it is completed or cancelled.
  const [settled, setSettled] = useState(false);
  const { data: order, isLoading, isFetching, isError, error, refetch } = useGetMyOrderQuery(
    { accountId: user.id, code },
    usePolling(settled ? 0 : ORDERS_POLL_MS),
  );
  const isSettled = !!order && isFinalOrderStatus(order.status);
  if (isSettled !== settled) setSettled(isSettled);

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
  if (!order) {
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
      <StaleBanner show={isError} onRetry={() => void refetch()} />
      <YStack gap={4}>
        <Text role="heading" fontSize={24} fontWeight="700" color="charcoal" text="left" style={{ fontFamily: serifFont }}>
          Order {order.orderCode}
        </Text>
        <Text fontSize={14} color="charcoal60" text="left">
          Placed {formatDateTime(order.createdAt)}
        </Text>
        <YStack mt={4} gap={10}>
          <View self="flex-start">
            <OrderStatusBadge status={order.status} itemCount={order.itemCount} deliveredCount={order.deliveredCount} />
          </View>
          <DeliveryProgress status={order.status} itemCount={order.itemCount} deliveredCount={order.deliveredCount} />
        </YStack>
      </YStack>
      {justPlaced && <JustPlacedBanner status={justPlaced} order={order} onClose={() => setJustPlaced(null)} />}

      <OrderActions code={order.orderCode} status={order.status} paymentDueAt={order.paymentDueAt} />
      <OrderTimeline order={order} />
      <OrderItems order={order} />

      <Panel title="Order summary">
        <YStack gap={6}>
          <Row
            label={`Subtotal (${order.totalQuantity} ${order.totalQuantity === 1 ? 'book' : 'books'})`}
            value={formatCurrency(order.subtotal)}
          />
          {order.voucherDiscount > 0 && <Row label="Voucher" value={`−${formatCurrency(order.voucherDiscount)}`} />}
          {address && <Row label="Shipping" value={order.shippingFee > 0 ? formatCurrency(order.shippingFee) : 'Free'} />}
          <Row label="Total" value={formatCurrency(order.total)} strong />
        </YStack>
      </Panel>

      {order.payment && (
        <Panel title="Payment">
          <Text fontSize={14} color="charcoal" text="left">
            {PAYMENT_METHOD[order.payment.method]}
            {order.payment.provider && (
              <Text color="charcoal60"> · {order.payment.provider}</Text>
            )}
          </Text>
          <Text fontSize={14} fontWeight="600" color={order.payment.status === 'PAID' ? 'forest' : 'charcoal60'} text="left">
            {PAYMENT_STATUS[order.payment.status]}
            {order.payment.paidAt && (
              <Text fontWeight="400" color="charcoal60"> · {formatDate(order.payment.paidAt)}</Text>
            )}
          </Text>
        </Panel>
      )}

      {address && (
        <Panel title="Delivery address">
          <Text fontSize={14} fontWeight="600" color="charcoal" text="left">
            {address.name}
          </Text>
          <Text fontSize={14} color="charcoal70" text="left">
            {address.phone}
          </Text>
          <Text mt={4} fontSize={14} color="charcoal70" text="left">
            {address.addressLine}
            {'\n'}
            {[address.ward, address.district, address.province].filter(Boolean).join(', ')}
          </Text>
        </Panel>
      )}

      {order.note && (
        <Panel title="Note">
          <Text fontSize={14} color="charcoal70" text="left">
            {order.note}
          </Text>
        </Panel>
      )}
    </Screen>
  );
}
