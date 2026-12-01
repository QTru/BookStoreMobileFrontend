import { useState } from 'react';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Text, View, XStack, YStack } from 'tamagui';
import { Clock, CreditCard, FlaskConical, Landmark, PackageX, ShieldCheck, Wallet, XCircle, type LucideIcon } from 'lucide-react-native';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { selectUser } from '@/features/auth/authSlice';
import { formatCurrency } from '@/utils/formatCurrency';
import { toQueryError, type QueryError } from '@/services/axiosBaseQuery';
import { orderApi, useGetMyOrderQuery } from '@/features/orders/services/orderApi';
import { PAYMENT_METHOD } from '@/features/orders/orderLabels';
import { PAYMENT_POLL_MS } from '@/config/env';
import { usePolling } from '@/hooks/usePolling';
import { useSimulatePaymentMutation } from '@/features/checkout/services/checkoutApi';
import { formatClock, formatRemaining, usePaymentCountdown } from '@/features/checkout/hooks/usePaymentCountdown';
import CancelUnpaidOrderButton from '@/features/checkout/components/CancelUnpaidOrderButton/CancelUnpaidOrderButton';
import Screen from '@/components/common/Screen/Screen';
import Button from '@/components/common/Button/Button';
import EmptyState from '@/components/common/EmptyState/EmptyState';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import StaleBanner from '@/components/common/StaleBanner/StaleBanner';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import type { PaymentMethod } from '@/types/order.types';
import type { PaymentOutcome } from '@/types/checkout.types';
import { colors } from '@/styles/colors';

const ICONS: Partial<Record<PaymentMethod, LucideIcon>> = {
  BANK_TRANSFER: Landmark,
  E_WALLET: Wallet,
  CARD: CreditCard,
};

function Line({ label, children }: { label: string; children: string | number }) {
  return (
    <XStack justify="space-between">
      <Text fontSize={14} color="charcoal60">
        {label}
      </Text>
      <Text fontSize={14} fontWeight="600" color="charcoal">
        {children}
      </Text>
    </XStack>
  );
}

/**
 * Demo payment screen for an order paid online (behind Protected): stands in for the payment
 * provider's page. Paying adds the e-books to the library; a failure leaves the order waiting for
 * payment, to try again here or later from the order screen, until the payment deadline: then the
 * order is cancelled automatically. The customer can also cancel it here.
 * While the order waits for payment it is polled every PAYMENT_POLL_MS (a payment confirmed elsewhere shows up).
 */
export default function CheckoutPay() {
  const { code = '' } = useLocalSearchParams<{ code: string }>();
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectUser)!;
  const args = { accountId: user.id, code };
  // What is already cached decides whether polling goes on (the query hook below needs the answer before it runs).
  const cached = orderApi.endpoints.getMyOrder.useQueryState(args).data;
  const remaining = usePaymentCountdown(cached?.paymentDueAt);
  const expired = remaining === 0;
  // Poll while the order waits for payment; stop once it is paid, cancelled, paid on delivery or past its deadline.
  const isFinal =
    !!cached &&
    (!cached.payment ||
      cached.payment.status === 'PAID' ||
      cached.payment.method === 'COD' ||
      cached.status === 'CANCELLED' ||
      expired);
  const { data: order, isLoading, isError, error, refetch } = useGetMyOrderQuery(args, usePolling(isFinal ? 0 : PAYMENT_POLL_MS));
  const [simulate, { isLoading: paying, originalArgs }] = useSimulatePaymentMutation();
  const [failure, setFailure] = useState<string | null>(null);

  const pay = async (outcome: PaymentOutcome) => {
    setFailure(null);
    try {
      const result = await simulate({ code, outcome }).unwrap();
      if (result.payment?.status === 'PAID') {
        router.replace(`/orders/${code}?status=paid` as never);
      } else if (result.status === 'CANCELLED') {
        dispatch(showToast({ tone: 'warning', message: `The time to pay order ${code} ran out: it was cancelled.` }));
        router.replace(`/orders/${code}` as never);
      } else {
        setFailure('The payment did not go through. No money was taken: try again, or pay later from your order.');
      }
    } catch (caught) {
      setFailure((toQueryError(caught as QueryError) ?? { message: 'Something went wrong' }).message);
    }
  };

  if (isLoading) {
    return (
      <Screen gap={12}>
        <Skeleton height={40} radius={8} />
        <Skeleton height={360} radius={12} />
      </Screen>
    );
  }
  if (error || !order) {
    return (
      <Screen>
        <EmptyState
          icon={PackageX}
          title="Order not found"
          text={error && 'message' in error ? error.message : undefined}
          action={
            <YStack gap={8}>
              {error && <Button onPress={() => void refetch()}>Try again</Button>}
              <Button variant="outline" onPress={() => router.replace('/orders' as never)}>
                My orders
              </Button>
            </YStack>
          }
        />
      </Screen>
    );
  }

  const payment = order.payment;
  // Nothing to pay here: already paid, paid on delivery, or cancelled.
  if (!payment || payment.status === 'PAID' || payment.method === 'COD' || order.status === 'CANCELLED') {
    return <Redirect href={`/orders/${code}` as never} />;
  }

  const Icon = ICONS[payment.method] ?? CreditCard;
  const busy = (outcome: PaymentOutcome) => paying && originalArgs?.outcome === outcome;
  const urgent = remaining !== null && remaining < 5 * 60_000;
  return (
    <Screen gap={12}>
      <StaleBanner show={isError && order !== undefined} onRetry={() => void refetch()} />
      <XStack items="center" justify="center" gap={8} rounded={6} bg={'#fef3c7' as never} px={12} py={8}>
        <FlaskConical size={14} color={colors.amber700} />
        <Text fontSize={12} fontWeight="600" color="amber700">
          Demo payment page: no real payment is made
        </Text>
      </XStack>

      <Animated.View entering={FadeIn.duration(220)}>
        <YStack overflow="hidden" rounded={12} bg="white" borderWidth={1} borderColor="charcoal10">
          <XStack items="center" gap={12} bg="forest" px={20} py={16}>
            <Icon size={24} color={colors.white} />
            <View>
              <Text role="heading" fontSize={16} fontWeight="600" color="white" text="left">
                BookStore Pay
              </Text>
              <Text fontSize={12} color="paper70" text="left">
                {PAYMENT_METHOD[payment.method]} · simulated
              </Text>
            </View>
          </XStack>

          <YStack gap={8} px={20} py={16}>
            <Line label="Order">{order.orderCode}</Line>
            <Line label="Items">{order.totalQuantity}</Line>
            <XStack items="baseline" justify="space-between" borderTopWidth={1} borderTopColor="charcoal10" pt={12}>
              <Text fontSize={14} fontWeight="600" color="charcoal">
                Amount
              </Text>
              <Text fontSize={24} fontWeight="700" color="accent">
                {formatCurrency(order.total)}
              </Text>
            </XStack>
            {order.paymentDueAt && remaining !== null && (
              <XStack items="center" justify="space-between" gap={12} rounded={6} px={12} py={8} bg={urgent ? 'red50' : 'forest05'}>
                <XStack items="center" gap={6}>
                  <Clock size={14} color={urgent ? colors.red700 : colors.forest} />
                  <Text fontSize={14} color={urgent ? 'red700' : 'forest'}>
                    Pay by {formatClock(order.paymentDueAt)}
                  </Text>
                </XStack>
                <Text fontSize={14} fontWeight="600" color={urgent ? 'red700' : 'forest'}>
                  {expired ? 'Time is up' : `${formatRemaining(remaining)} left`}
                </Text>
              </XStack>
            )}
          </YStack>

          <YStack gap={8} px={20} pb={20}>
            {expired && <ErrorBanner message="The time to pay has run out, so this order is being cancelled and the books released." />}
            {!expired && (failure || payment.status === 'FAILED') && (
              <ErrorBanner message={failure ?? 'The last payment attempt failed. You can try again.'} />
            )}
            <Button
              fullWidth
              loading={busy('SUCCESS')}
              disabled={paying || expired}
              onPress={() => void pay('SUCCESS')}
              icon={<ShieldCheck size={18} color={colors.white} />}
            >
              {`Pay ${formatCurrency(order.total)}`}
            </Button>
            <Button
              fullWidth
              variant="outline"
              loading={busy('FAILURE')}
              disabled={paying || expired}
              onPress={() => void pay('FAILURE')}
              icon={<XCircle size={16} color={colors.charcoal} />}
            >
              Simulate a failed payment
            </Button>
            {!expired && <CancelUnpaidOrderButton code={code} onCancelled={() => router.replace(`/orders/${code}` as never)} />}
            <Button variant="ghost" fullWidth onPress={() => router.replace(`/orders/${code}` as never)}>
              {expired ? 'View order' : 'Pay later'}
            </Button>
          </YStack>
        </YStack>
      </Animated.View>

      {!expired && (
        <Text text="center" fontSize={12} color="charcoal50">
          {order.shippingAddress
            ? 'Your order is saved and the books are held for you until then. E-books in it unlock once it is paid.'
            : 'Your order is saved until then. The e-books unlock in your library once it is paid.'}
        </Text>
      )}
    </Screen>
  );
}
