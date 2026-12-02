import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import BookCover from '@/components/common/BookCover/BookCover';
import { formatCurrency } from '@/utils/formatCurrency';
import type { OrderSummary } from '@/types/order.types';
import { colors } from '@/styles/colors';
import { formatDate } from '../../orderLabels';
import OrderStatusBadge from '../OrderStatusBadge/OrderStatusBadge';
import DeliveryProgress from '../DeliveryProgress/DeliveryProgress';

/** One order in the history list: code, date, status, thumbnails, total and delivery progress. */
export default function OrderCard({ order }: { order: OrderSummary }) {
  const more = order.itemCount - order.previews.length;
  const books = order.totalQuantity === 1 ? '1 book' : `${order.totalQuantity} books`;
  return (
    <Pressable
      onPress={() => router.push(`/orders/${order.orderCode}` as never)}
      accessibilityRole="link"
      accessibilityLabel={`Order ${order.orderCode}`}
      style={{ borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.charcoal10, padding: 14, gap: 12 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flexShrink: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '600', color: colors.charcoal }}>{order.orderCode}</Text>
          <Text style={{ fontSize: 12, color: colors.charcoal60 }}>Placed {formatDate(order.createdAt)}</Text>
        </View>
        <OrderStatusBadge status={order.status} itemCount={order.itemCount} deliveredCount={order.deliveredCount} />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {order.previews.map((item, i) => (
            <BookCover key={i} src={item.coverImageUrl} title={item.title} iconSize={16} style={{ width: 44, borderRadius: 4 }} />
          ))}
          {more > 0 && (
            <View style={{ width: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 4, backgroundColor: colors.charcoal10 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.charcoal60 }}>+{more}</Text>
            </View>
          )}
        </View>
        <Text numberOfLines={2} style={{ flex: 1, fontSize: 13, color: colors.charcoal70 }}>
          {order.previews.map((p) => p.title).join(' · ')}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12, borderTopWidth: 1, borderTopColor: colors.charcoal10, paddingTop: 10 }}>
        <View style={{ flex: 1 }}>
          <DeliveryProgress status={order.status} itemCount={order.itemCount} deliveredCount={order.deliveredCount} />
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ fontSize: 12, color: colors.charcoal60 }}>{books}</Text>
          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.accent }}>{formatCurrency(order.total)}</Text>
        </View>
        <ChevronRight size={18} color={colors.charcoal50} />
      </View>
    </Pressable>
  );
}
