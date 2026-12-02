import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { CheckCircle2, Package, Truck } from 'lucide-react-native';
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
    <View style={{ borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.charcoal10, padding: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
          <View style={{ marginTop: 2 }}>{icon}</View>
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={{ fontSize: 15, fontWeight: '600', color: colors.charcoal }}>
              {title}
            </Text>
            {typeof meta === 'string' ? <Text style={{ fontSize: 12, color: colors.charcoal60 }}>{meta}</Text> : meta}
          </View>
        </View>
        {badge}
      </View>
      <View style={{ marginTop: 4 }}>
        {items.map((item, i) => (
          <View key={item.id} style={{ borderTopWidth: i === 0 ? 0 : 1, borderTopColor: colors.charcoal10 }}>
            <OrderItemRow item={item} />
          </View>
        ))}
      </View>
    </View>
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
        <View style={{ borderRadius: 999, backgroundColor: badge.bg, paddingHorizontal: 10, paddingVertical: 2 }}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: badge.fg }}>{SHIPMENT_STATUS[shipment.status]}</Text>
        </View>
      }
      items={items}
    />
  );
}
