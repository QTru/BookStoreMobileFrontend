import { Text, View } from 'react-native';
import { Check, X } from 'lucide-react-native';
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
    <View style={{ borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.charcoal10, padding: 14 }}>
      {shown.map((step, i) => {
        const cancelled = step.label === 'Cancelled';
        const last = i === shown.length - 1;
        return (
          <View key={step.label} style={{ flexDirection: 'row', gap: 12, paddingBottom: last ? 0 : 20 }}>
            {!last && (
              <View
                style={{
                  position: 'absolute',
                  left: 11,
                  top: 24,
                  bottom: 0,
                  width: 2,
                  backgroundColor: shown[i + 1]!.done ? colors.forest : colors.charcoal20,
                }}
              />
            )}
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: cancelled ? colors.charcoal70 : step.done ? colors.forest : colors.white,
                borderWidth: step.done ? 0 : 2,
                borderColor: colors.charcoal20,
              }}
            >
              {cancelled ? (
                <X size={14} color={colors.white} />
              ) : (
                step.done && <Check size={14} color={colors.paper} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: step.done ? colors.charcoal : colors.charcoal50 }}>
                {step.label}
              </Text>
              {step.at && <Text style={{ fontSize: 12, color: colors.charcoal60 }}>{formatDateTime(step.at)}</Text>}
              {step.note && <Text style={{ fontSize: 12, color: colors.charcoal70 }}>{step.note}</Text>}
            </View>
          </View>
        );
      })}
    </View>
  );
}
