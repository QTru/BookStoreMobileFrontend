import { useState } from 'react';
import { Text, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Clock, CreditCard, FlaskConical, Landmark, PackageX, ShieldCheck, Wallet, XCircle, type LucideIcon } from 'lucide-react-native';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { selectUser } from '@/features/auth/authSlice';
import { formatCurrency } from '@/utils/formatCurrency';
import { toQueryError, type QueryError } from '@/services/axiosBaseQuery';
import { useGetMyOrderQuery } from '@/features/orders/services/orderApi';
import { PAYMENT_METHOD } from '@/features/orders/orderLabels';
import { useSimulatePaymentMutation } from '@/features/checkout/services/checkoutApi';
import { formatClock, formatRemaining, usePaymentCountdown } from '@/features/checkout/hooks/usePaymentCountdown';
import CancelUnpaidOrderButton from '@/features/checkout/components/CancelUnpaidOrderButton/CancelUnpaidOrderButton';
import Screen from '@/components/common/Screen/Screen';
import Button from '@/components/common/Button/Button';
import EmptyState from '@/components/common/EmptyState/EmptyState';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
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
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text style={{ fontSize: 14, color: colors.charcoal60 }}>{label}</Text>
      <Text style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>{children}</Text>
    </View>
  );
}

/**
 * Demo payment screen for an order paid online (behind Protected): stands in for the payment
 * provider's page. Paying adds the e-books to the library; a failure leaves the order waiting for
 * payment, to try again here or later from the order screen, until the payment deadline: then the
 * order is cancelled automatically. The customer can also cancel it here.
 */
export default function CheckoutPay() {
  const { code = '' } = useLocalSearchParams<{ code: string }>();
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectUser)!;
  const { data: order, isLoading, error, refetch } = useGetMyOrderQuery({ accountId: user.id, code });
  const remaining = usePaymentCountdown(order?.paymentDueAt);
  const expired = remaining === 0;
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
            <View style={{ gap: 8 }}>
              {error && <Button onPress={() => void refetch()}>Try again</Button>}
              <Button variant="outline" onPress={() => router.replace('/orders' as never)}>
                My orders
              </Button>
            </View>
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
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 6, backgroundColor: '#fef3c7', paddingHorizontal: 12, paddingVertical: 8 }}>
        <FlaskConical size={14} color="#92400e" />
        <Text style={{ fontSize: 12, fontWeight: '600', color: '#92400e' }}>Demo payment page: no real payment is made</Text>
      </View>

      <View style={{ overflow: 'hidden', borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.charcoal10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.forest, paddingHorizontal: 20, paddingVertical: 16 }}>
          <Icon size={24} color={colors.white} />
          <View>
            <Text accessibilityRole="header" style={{ fontSize: 16, fontWeight: '600', color: colors.white }}>BookStore Pay</Text>
            <Text style={{ fontSize: 12, color: colors.paper70 }}>{PAYMENT_METHOD[payment.method]} · simulated</Text>
          </View>
        </View>

        <View style={{ gap: 8, paddingHorizontal: 20, paddingVertical: 16 }}>
          <Line label="Order">{order.orderCode}</Line>
          <Line label="Items">{order.totalQuantity}</Line>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.charcoal10, paddingTop: 12 }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>Amount</Text>
            <Text style={{ fontSize: 24, fontWeight: '700', color: colors.accent }}>{formatCurrency(order.total)}</Text>
          </View>
          {order.paymentDueAt && remaining !== null && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                borderRadius: 6,
                paddingHorizontal: 12,
                paddingVertical: 8,
                backgroundColor: urgent ? colors.red50 : colors.forest05,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Clock size={14} color={urgent ? colors.red700 : colors.forest} />
                <Text style={{ fontSize: 14, color: urgent ? colors.red700 : colors.forest }}>Pay by {formatClock(order.paymentDueAt)}</Text>
              </View>
              <Text style={{ fontSize: 14, fontWeight: '600', color: urgent ? colors.red700 : colors.forest }}>
                {expired ? 'Time is up' : `${formatRemaining(remaining)} left`}
              </Text>
            </View>
          )}
        </View>

        <View style={{ gap: 8, paddingHorizontal: 20, paddingBottom: 20 }}>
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
        </View>
      </View>

      {!expired && (
        <Text style={{ textAlign: 'center', fontSize: 12, color: colors.charcoal50 }}>
          {order.shippingAddress
            ? 'Your order is saved and the books are held for you until then. E-books in it unlock once it is paid.'
            : 'Your order is saved until then. The e-books unlock in your library once it is paid.'}
        </Text>
      )}
    </Screen>
  );
}
