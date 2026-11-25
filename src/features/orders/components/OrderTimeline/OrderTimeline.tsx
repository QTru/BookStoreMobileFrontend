import { Check, X } from 'lucide-react-native';
import { Text, View, XStack, YStack } from 'tamagui';
import type { OrderDetail } from '@/types/order.types';
import { colors } from '@/styles/colors';
import { formatDateTime } from '../../orderLabels';

interface Step {
  label: string;
  at: string | null;
  done: boolean;
  note?: string;
}

const RANK = { PENDING: 0, CONFIRMED: 1, PROCESSING: 1, SHIPPING: 2, COMPLETED: 3, CANCELLED: -1 };

/** Placed → Confirmed → Shipped → Completed (or Placed → Cancelled), filled up to where the order is. */
export default function OrderTimeline({ order }: { order: OrderDetail }) {
  const rank = RANK[order.status];
  const partial = order.deliveredCount > 0 && order.deliveredCount < order.itemCount;
  const steps: Step[] =
    order.status === 'CANCELLED'
      ? [
          { label: 'Placed', at: order.createdAt, done: true },
          ...(order.confirmedAt ? [{ label: 'Confirmed', at: order.confirmedAt, done: true }] : []),
          { label: 'Cancelled', at: order.cancelledAt, done: true, note: order.cancelReason ?? undefined },
        ]
      : [
          { label: 'Placed', at: order.createdAt, done: true },
          { label: 'Confirmed', at: order.confirmedAt, done: rank >= 1 },
          { label: 'Shipped', at: order.shippedAt, done: rank >= 2 },
          {
            label: 'Completed',
            at: order.completedAt,
            done: rank >= 3,
            note: partial ? `${order.deliveredCount} of ${order.itemCount} items delivered so far` : undefined,
          },
        ];
  // Digital-only orders have nothing to ship.
  const shown = order.shippingAddress ? steps : steps.filter((s) => s.label !== 'Shipped');

  return (
    <YStack rounded={12} bg="white" borderWidth={1} borderColor="charcoal10" p={14}>
      {shown.map((step, i) => {
        const cancelled = step.label === 'Cancelled';
        const last = i === shown.length - 1;
        return (
          <XStack key={step.label} position="relative" gap={12} pb={last ? 0 : 20}>
            {!last && (
              <View position="absolute" l={11} t={24} b={0} w={2} bg={shown[i + 1]!.done ? 'forest' : 'charcoal20'} />
            )}
            <View
              w={24}
              h={24}
              rounded={12}
              items="center"
              justify="center"
              bg={cancelled ? 'charcoal70' : step.done ? 'forest' : 'white'}
              borderWidth={step.done ? 0 : 2}
              borderColor="charcoal20"
            >
              {cancelled ? <X size={14} color={colors.white} /> : step.done && <Check size={14} color={colors.paper} />}
            </View>
            <View flex={1}>
              <Text fontSize={14} fontWeight="600" color={step.done ? 'charcoal' : 'charcoal50'} text="left">
                {step.label}
              </Text>
              {step.at && (
                <Text fontSize={12} color="charcoal60" text="left">
                  {formatDateTime(step.at)}
                </Text>
              )}
              {step.note && (
                <Text fontSize={12} color="charcoal70" text="left">
                  {step.note}
                </Text>
              )}
            </View>
          </XStack>
        );
      })}
    </YStack>
  );
}
