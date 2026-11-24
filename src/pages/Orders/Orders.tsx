import { useState } from 'react';
import { FlatList, ScrollView } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { router, useLocalSearchParams } from 'expo-router';
import { PackageOpen } from 'lucide-react-native';
import { Text, View, XStack, YStack } from 'tamagui';
import { useAppSelector } from '@/store/hooks';
import { selectUser } from '@/features/auth/authSlice';
import { useGetMyOrdersQuery, useGetOrderCountsQuery } from '@/features/orders/services/orderApi';
import { ORDER_TABS } from '@/features/orders/orderLabels';
import OrderCard from '@/features/orders/components/OrderCard/OrderCard';
import Screen from '@/components/common/Screen/Screen';
import Button from '@/components/common/Button/Button';
import EmptyState from '@/components/common/EmptyState/EmptyState';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import LoadMore from '@/components/common/LoadMore/LoadMore';
import PressableScale from '@/components/common/PressableScale/PressableScale';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import StaleBanner from '@/components/common/StaleBanner/StaleBanner';
import { usePolling } from '@/hooks/usePolling';
import { ORDERS_POLL_MS } from '@/config/env';
import type { OrderCounts, OrderSummary } from '@/types/order.types';
import { serifFont } from '@/styles/fonts';

const tabCount = (counts: OrderCounts | undefined, statuses: (keyof OrderCounts)[]) =>
  counts ? (statuses.length ? statuses.reduce((n, s) => n + counts[s], 0) : counts.ALL) : null;

/** My orders (behind Protected): status chips and an infinitely scrolling list of order cards. */
export default function Orders() {
  const user = useAppSelector(selectUser)!;
  const { status } = useLocalSearchParams<{ status?: string }>();
  const [tabKey, setTabKey] = useState(() => ORDER_TABS.find((t) => t.key === status)?.key ?? ORDER_TABS[0]!.key);
  const tab = ORDER_TABS.find((t) => t.key === tabKey) ?? ORDER_TABS[0]!;

  // Pages are appended as the user scrolls; changing the tab starts over.
  const [page, setPage] = useState(0);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [pulling, setPulling] = useState(false);

  // Only the first page refreshes itself: later pages stay as they were loaded.
  const polling = usePolling(ORDERS_POLL_MS);
  const pollFirstPage = { ...polling, pollingInterval: page === 0 ? polling.pollingInterval : 0 };

  const { data: counts, refetch: refetchCounts } = useGetOrderCountsQuery(user.id, polling);
  const { currentData, isFetching, isLoading, isError, error, refetch } = useGetMyOrdersQuery(
    { accountId: user.id, statuses: tab.statuses, page },
    { refetchOnMountOrArgChange: true, ...pollFirstPage },
  );

  // Adjusting state while rendering (instead of in effects): append each page that arrives.
  const [seenData, setSeenData] = useState(currentData);
  if (currentData !== seenData) {
    setSeenData(currentData);
    if (currentData) {
      if (currentData.number === 0) setOrders(currentData.content);
      else {
        const seen = new Set(orders.map((o) => o.orderCode));
        setOrders([...orders, ...currentData.content.filter((o) => !seen.has(o.orderCode))]);
      }
    }
  }
  const [wasFetching, setWasFetching] = useState(isFetching);
  if (wasFetching !== isFetching) {
    setWasFetching(isFetching);
    if (!isFetching) setPulling(false);
  }

  const selectTab = (key: string) => {
    if (key === tabKey) return;
    setTabKey(key);
    setPage(0);
    setOrders([]);
  };

  const hasMore = !!currentData && page + 1 < currentData.totalPages;
  const loadMore = () => {
    if (hasMore && !isFetching) setPage((p) => p + 1);
  };
  const refresh = () => {
    setPulling(true);
    void refetchCounts();
    if (page === 0) void refetch();
    else {
      setOrders([]);
      setPage(0);
    }
  };

  const firstLoad = (isLoading || isFetching) && orders.length === 0;

  return (
    <Screen scroll={false} padded={false}>
      <View px={16} pt={16}>
        <Text role="heading" fontSize={26} fontWeight="700" color="charcoal" text="left" style={{ fontFamily: serifFont }}>
          My orders
        </Text>
      </View>
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          accessibilityRole="tablist"
          contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 12 }}
          style={{ flexGrow: 0 }}
        >
          {ORDER_TABS.map((t) => {
            const active = t.key === tab.key;
            const n = tabCount(counts, t.statuses);
            return (
              <PressableScale key={t.key} onPress={() => selectTab(t.key)} accessibilityRole="tab" accessibilityState={{ selected: active }}>
                <XStack
                  items="center"
                  gap={6}
                  rounded={999}
                  borderWidth={1}
                  borderColor={active ? 'accent' : 'charcoal20'}
                  bg={active ? 'accent' : 'white'}
                  px={14}
                  py={7}
                >
                  <Text fontSize={14} fontWeight="600" color={active ? 'white' : 'charcoal70'}>
                    {t.label}
                  </Text>
                  {n !== null && (
                    <Text fontSize={12} fontWeight="600" color={active ? 'white' : 'charcoal60'}>
                      {n}
                    </Text>
                  )}
                </XStack>
              </PressableScale>
            );
          })}
        </ScrollView>
      </View>

      {firstLoad ? (
        <YStack gap={12} px={16}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} height={170} radius={12} />
          ))}
        </YStack>
      ) : error && orders.length === 0 ? (
        <View px={16}>
          <ErrorBanner message={error.message ?? 'Something went wrong'} onRetry={() => void refetch()} />
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(o) => o.orderCode}
          renderItem={({ item, index }) =>
            index < 10 ? (
              <Animated.View entering={FadeInDown.duration(220).delay(index * 30)}>
                <OrderCard order={item} />
              </Animated.View>
            ) : (
              <OrderCard order={item} />
            )
          }
          contentContainerStyle={{ gap: 12, padding: 16, paddingTop: 4, flexGrow: 1 }}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          refreshing={pulling}
          onRefresh={refresh}
          ListHeaderComponent={
            page === 0 && isError && currentData !== undefined ? (
              <StaleBanner show onRetry={() => void refetch()} />
            ) : undefined
          }
          ListEmptyComponent={
            <EmptyState
              icon={PackageOpen}
              title={tab.key === 'all' ? 'You have no orders yet' : 'No orders here'}
              action={<Button onPress={() => router.push('/catalogue' as never)}>Browse books</Button>}
            />
          }
          ListFooterComponent={
            orders.length > 0 ? (
              <View>
                {error && page > 0 && <ErrorBanner message={error.message ?? 'Something went wrong'} onRetry={() => void refetch()} />}
                <LoadMore loading={isFetching && !pulling} hasMore={hasMore} onLoadMore={loadMore} />
              </View>
            ) : undefined
          }
        />
      )}
    </Screen>
  );
}
