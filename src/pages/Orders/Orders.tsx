import { useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { PackageOpen } from 'lucide-react-native';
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
import Skeleton from '@/components/common/Skeleton/Skeleton';
import type { OrderCounts, OrderSummary } from '@/types/order.types';
import { colors } from '@/styles/colors';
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

  const { data: counts, refetch: refetchCounts } = useGetOrderCountsQuery(user.id);
  const { currentData, isFetching, isLoading, error, refetch } = useGetMyOrdersQuery(
    { accountId: user.id, statuses: tab.statuses, page },
    { refetchOnMountOrArgChange: true },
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
      <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
        <Text accessibilityRole="header" style={{ fontFamily: serifFont, fontSize: 26, fontWeight: '700', color: colors.charcoal }}>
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
              <Pressable
                key={t.key}
                onPress={() => selectTab(t.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: active ? colors.accent : colors.charcoal20,
                  backgroundColor: active ? colors.accent : colors.white,
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                }}
              >
                <Text style={{ fontSize: 14, fontWeight: '600', color: active ? colors.white : colors.charcoal70 }}>{t.label}</Text>
                {n !== null && (
                  <Text style={{ fontSize: 12, fontWeight: '600', color: active ? colors.white : colors.charcoal60 }}>{n}</Text>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {firstLoad ? (
        <View style={{ gap: 12, paddingHorizontal: 16 }}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} height={170} radius={12} />
          ))}
        </View>
      ) : error && orders.length === 0 ? (
        <View style={{ paddingHorizontal: 16 }}>
          <ErrorBanner message={error.message ?? 'Something went wrong'} onRetry={() => void refetch()} />
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(o) => o.orderCode}
          renderItem={({ item }) => <OrderCard order={item} />}
          contentContainerStyle={{ gap: 12, padding: 16, paddingTop: 4, flexGrow: 1 }}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          refreshing={pulling}
          onRefresh={refresh}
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
                {error && <ErrorBanner message={error.message ?? 'Something went wrong'} onRetry={() => void refetch()} />}
                <LoadMore loading={isFetching && !pulling} hasMore={hasMore} onLoadMore={loadMore} />
              </View>
            ) : undefined
          }
        />
      )}
    </Screen>
  );
}
