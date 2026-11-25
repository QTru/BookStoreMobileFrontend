import type { ReactNode } from 'react';
import { CheckCircle2, Package, Truck } from 'lucide-react-native';
import { Text, View, XStack, YStack } from 'tamagui';
import type { OrderLine, OrderShipment } from '@/types/order.types';
import { colors } from '@/styles/colors';
import { SHIPMENT_STATUS, formatDate } from '../../orderLabels';
import OrderItemRow from '../OrderItemRow/OrderItemRow';

interface ItemGroupProps {
  icon: ReactNode;
  title: string;
  meta?: ReactNode;
  badge?: ReactNode;
  items: OrderLine[];
}

/** A titled block of order lines (one package, the digital items, or the lines of a cancelled order). */
export function ItemGroup({ icon, title, meta, badge, items }: ItemGroupProps) {
  return (
    <YStack rounded={12} bg="white" borderWidth={1} borderColor="charcoal10" p={14}>
      <XStack items="flex-start" justify="space-between" gap={8}>
        <XStack flex={1} items="flex-start" gap={8}>
          <View mt={2}>{icon}</View>
          <View flex={1}>
            <Text role="heading" fontSize={15} fontWeight="600" color="charcoal" text="left">
              {title}
            </Text>
            {typeof meta === 'string' ? (
              <Text fontSize={12} color="charcoal60" text="left">
                {meta}
              </Text>
            ) : (
              meta
            )}
          </View>
        </XStack>
        {badge}
      </XStack>
      <View mt={4}>
        {items.map((item, i) => (
          <View key={item.id} borderTopWidth={i === 0 ? 0 : 1} borderColor="charcoal10">
            <OrderItemRow item={item} />
          </View>
        ))}
      </View>
    </YStack>
  );
}

const BADGE = {
  PREPARING: { bg: '#fef3c7', fg: '#92400e' },
  SHIPPED: { bg: '#e0e7ff', fg: '#3730a3' },
  DELIVERED: { bg: colors.forest10, fg: colors.forest },
};

interface ShipmentGroupProps {
  shipment: OrderShipment;
  /** 1-based position and number of packages in the order. */
  index: number;
  count: number;
  items: OrderLine[];
}

/** One package: carrier, tracking code, dates and the lines it carries. */
export default function ShipmentGroup({ shipment, index, count, items }: ShipmentGroupProps) {
  const meta = [
    shipment.carrier && `${shipment.carrier}${shipment.trackingCode ? ` · ${shipment.trackingCode}` : ''}`,
    shipment.shippedAt && `Shipped ${formatDate(shipment.shippedAt)}`,
    shipment.deliveredAt && `Delivered ${formatDate(shipment.deliveredAt)}`,
  ]
    .filter(Boolean)
    .join(' · ');
  const Icon = shipment.status === 'DELIVERED' ? CheckCircle2 : shipment.status === 'SHIPPED' ? Truck : Package;
  const badge = BADGE[shipment.status];
  return (
    <ItemGroup
      icon={<Icon size={18} color={colors.forest} />}
      title={count > 1 ? `Package ${index} of ${count}` : 'Package'}
      meta={meta || 'Not handed to a carrier yet'}
      badge={
        <View rounded={999} bg={badge.bg as never} px={10} py={2}>
          <Text fontSize={12} fontWeight="600" color={badge.fg as never}>
            {SHIPMENT_STATUS[shipment.status]}
          </Text>
        </View>
      }
      items={items}
    />
  );
}
