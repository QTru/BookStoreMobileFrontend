import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Text, View, XStack, YStack } from 'tamagui';
import BookCover from '@/components/common/BookCover/BookCover';
import PressableScale from '@/components/common/PressableScale/PressableScale';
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
    <PressableScale
      onPress={() => router.push(`/orders/${order.orderCode}` as never)}
      accessibilityRole="link"
      accessibilityLabel={`Order ${order.orderCode}`}
      pressedScale={0.98}
    >
      <YStack rounded={12} bg="white" borderWidth={1} borderColor="charcoal10" p={14} gap={12}>
        <XStack items="flex-start" justify="space-between" gap={8}>
          <YStack shrink={1}>
            <Text fontSize={15} fontWeight="600" color="charcoal" text="left">
              {order.orderCode}
            </Text>
            <Text fontSize={12} color="charcoal60" text="left">
              Placed {formatDate(order.createdAt)}
            </Text>
          </YStack>
          <OrderStatusBadge status={order.status} itemCount={order.itemCount} deliveredCount={order.deliveredCount} />
        </XStack>

        <XStack items="center" gap={12}>
          <XStack gap={8}>
            {order.previews.map((item, i) => (
              <BookCover key={i} src={item.coverImageUrl} title={item.title} iconSize={16} style={{ width: 44, borderRadius: 4 }} />
            ))}
            {more > 0 && (
              <View w={44} items="center" justify="center" rounded={4} bg="charcoal10">
                <Text fontSize={12} fontWeight="600" color="charcoal60">
                  +{more}
                </Text>
              </View>
            )}
          </XStack>
          <Text numberOfLines={2} flex={1} fontSize={13} color="charcoal70" text="left">
            {order.previews.map((p) => p.title).join(' · ')}
          </Text>
        </XStack>

        <XStack items="flex-end" gap={12} borderTopWidth={1} borderColor="charcoal10" pt={10}>
          <View flex={1}>
            <DeliveryProgress status={order.status} itemCount={order.itemCount} deliveredCount={order.deliveredCount} />
          </View>
          <YStack items="flex-end">
            <Text fontSize={12} color="charcoal60">
              {books}
            </Text>
            <Text fontSize={16} fontWeight="700" color="accent">
              {formatCurrency(order.total)}
            </Text>
          </YStack>
          <ChevronRight size={18} color={colors.charcoal50} />
        </XStack>
      </YStack>
    </PressableScale>
  );
}
