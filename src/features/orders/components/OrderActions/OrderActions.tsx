import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Clock, CreditCard, RotateCcw, XCircle } from 'lucide-react-native';
import Button from '@/components/common/Button/Button';
import CancelUnpaidOrderButton from '@/features/checkout/components/CancelUnpaidOrderButton/CancelUnpaidOrderButton';
import { formatClock, formatRemaining, usePaymentCountdown } from '@/features/checkout/hooks/usePaymentCountdown';
import type { OrderStatus } from '@/types/order.types';
import { colors } from '@/styles/colors';

interface OrderActionsProps {
  code: string;
  status: OrderStatus;
  /** Paid online and not paid yet: when it is cancelled automatically; null otherwise. */
  paymentDueAt: string | null;
}

/**
 * An unpaid online order: "Pay now" (before its deadline) and "Cancel order". Cancelling other
 * orders (before they are processed) and returns (after completion) are not available yet, so
 * those buttons are shown disabled.
 */
export default function OrderActions({ code, status, paymentDueAt }: OrderActionsProps) {
  const remaining = usePaymentCountdown(paymentDueAt);
  const awaitingPayment = paymentDueAt !== null && remaining !== null;
  const canCancelLater = !awaitingPayment && (status === 'PENDING' || status === 'CONFIRMED');
  const canReturn = status === 'COMPLETED';
  if (!awaitingPayment && !canCancelLater && !canReturn) return null;

  return (
    <View style={{ gap: 8 }}>
      {awaitingPayment &&
        (remaining > 0 ? (
          <>
            <Button fullWidth onPress={() => router.push(`/checkout/pay/${code}` as never)} icon={<CreditCard size={16} color={colors.white} />}>
              Pay now
            </Button>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <Clock size={12} color={colors.charcoal60} />
              <Text style={{ flexShrink: 1, fontSize: 12, color: colors.charcoal60, textAlign: 'center' }}>
                Pay by {formatClock(paymentDueAt)} ({formatRemaining(remaining)} left), or the order is cancelled.
              </Text>
            </View>
            <CancelUnpaidOrderButton code={code} />
          </>
        ) : (
          <Text style={{ borderRadius: 6, backgroundColor: colors.red50, padding: 12, textAlign: 'center', fontSize: 12, color: colors.red700 }}>
            The time to pay has run out: this order is being cancelled.
          </Text>
        ))}
      {canCancelLater && (
        <Button variant="outline" fullWidth disabled icon={<XCircle size={16} color={colors.charcoal50} />}>
          Cancel order
        </Button>
      )}
      {canReturn && (
        <Button variant="outline" fullWidth disabled icon={<RotateCcw size={16} color={colors.charcoal50} />}>
          Request a return
        </Button>
      )}
      {(canCancelLater || canReturn) && (
        <Text style={{ textAlign: 'center', fontSize: 12, color: colors.charcoal50 }}>
          Cancelling and returns are coming soon
        </Text>
      )}
    </View>
  );
}
