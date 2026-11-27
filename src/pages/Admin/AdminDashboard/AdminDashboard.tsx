import type { ReactNode } from 'react';
import { Pressable } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { router } from 'expo-router';
import { Text, View, XStack, YStack } from 'tamagui';
import { AlertTriangle, BookOpen, Clock, Coins, PackageCheck, Receipt, TrendingUp, UserPlus, Users } from 'lucide-react-native';
import { formatCurrency } from '@/utils/formatCurrency';
import { ORDER_STATUS, PAYMENT_METHOD } from '@/features/orders/orderLabels';
import { FORMAT_LABELS } from '@/features/catalogue/catalogueLabels';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import StaleBanner from '@/components/common/StaleBanner/StaleBanner';
import PressableScale from '@/components/common/PressableScale/PressableScale';
import { usePolling } from '@/hooks/usePolling';
import { ADMIN_POLL_MS } from '@/config/env';
import { useGetAdminDashboardQuery, useGetAdminStatsQuery } from '@/features/admin/services/adminApi';
import { formatDay, previousRange } from '@/features/admin/dashboard/period';
import { usePeriod } from '@/features/admin/dashboard/usePeriod';
import AdminOrdersTable from '@/features/admin/components/AdminOrdersTable/AdminOrdersTable';
import { AdminPageHeader, AdminScreen, Panel } from '@/features/admin/components/AdminUi/AdminUi';
import PeriodPicker from '@/features/admin/components/PeriodPicker/PeriodPicker';
import StatCard from '@/features/admin/components/StatCard/StatCard';
import CategoryChart from '@/features/admin/components/charts/CategoryChart';
import DonutChart from '@/features/admin/components/charts/DonutChart';
import RankedList from '@/features/admin/components/charts/RankedList';
import RevenueChart from '@/features/admin/components/charts/RevenueChart';
import { CATEGORY_COLORS, CHART, STATUS_COLORS, compactNumber } from '@/features/admin/components/charts/chartTheme';
import { colors } from '@/styles/colors';
import type { OrderStatus } from '@/types/order.types';

const STATUSES = Object.keys(ORDER_STATUS) as OrderStatus[];

const range = (from: string, to: string) => (from === to ? formatDay(from) : `${formatDay(from)} – ${formatDay(to)}`);

/** Two stat cards per row. */
function Grid({ children }: { children: ReactNode[] }) {
  const rows: ReactNode[][] = [];
  for (let i = 0; i < children.length; i += 2) rows.push(children.slice(i, i + 2));
  return (
    <YStack gap={10}>
      {rows.map((row, i) => (
        <Animated.View key={i} entering={FadeInDown.duration(220).delay(i * 50)}>
          <XStack gap={10}>
            {row}
            {row.length === 1 && <View flex={1} />}
          </XStack>
        </Animated.View>
      ))}
    </YStack>
  );
}

const centreNumber = (value: number, unit: string) => (
  <>
    <Text fontSize={24} fontWeight="700" color="charcoal">
      {value}
    </Text>
    <Text fontSize={12} color="charcoal60">
      {unit}
    </Text>
  </>
);

/**
 * Back office home. The top is statistics for a chosen period (day, week, month, quarter, year or custom range):
 * figures compared with the period before, then charts. The bottom is what needs attention right now, whatever
 * the period: the latest orders and the editions running low. Both queries refresh every ADMIN_POLL_MS.
 */
export default function AdminDashboard() {
  const period = usePeriod();
  const polling = usePolling(ADMIN_POLL_MS);
  const {
    data: stats,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetAdminStatsQuery(period.query!, { skip: !period.query, ...polling });
  const {
    data: now,
    isError: nowError,
    refetch: refetchNow,
  } = useGetAdminDashboardQuery(undefined, { refetchOnMountOrArgChange: true, ...polling });

  const shown = period.query;
  const before = shown ? previousRange(shown) : null;
  const hint = before ? `Previous period: ${range(before.from, before.to)}` : '';
  const orderLink = (status: OrderStatus) =>
    `/admin/orders?status=${status}${shown ? `&from=${shown.from}&to=${shown.to}` : ''}`;

  return (
    <AdminScreen
      onRefresh={async () => {
        await Promise.all([period.query ? refetch() : null, refetchNow()]);
      }}
    >
      <StaleBanner
        show={(isError && stats !== undefined) || (nowError && now !== undefined)}
        onRetry={() => {
          if (period.query) void refetch();
          void refetchNow();
        }}
      />
      <AdminPageHeader
        description={
          shown
            ? `Statistics for ${range(shown.from, shown.to)}${period.isOngoing ? ' (up to today)' : ''}, compared with the period before.`
            : 'Choose a period to see its statistics.'
        }
      />
      <PeriodPicker period={period} />

      {isError && stats === undefined && (
        <ErrorBanner message="The statistics could not be loaded. Try another period or reload." onRetry={() => void refetch()} />
      )}

      {isLoading && (
        <YStack gap={10}>
          <Skeleton height={110} radius={12} />
          <Skeleton height={110} radius={12} />
          <Skeleton height={260} radius={12} />
        </YStack>
      )}

      {stats && (
        <Animated.View entering={FadeIn.duration(220)}>
          <YStack gap={16} opacity={isFetching ? 0.6 : 1}>
            <Grid>
              {[
                <StatCard
                  key="revenue"
                  icon={TrendingUp}
                  label="Revenue (paid)"
                  value={formatCurrency(stats.summary.revenue)}
                  compare={{ current: stats.summary.revenue, previous: stats.previous.revenue, hint }}
                />,
                <StatCard
                  key="profit"
                  icon={Coins}
                  label="Gross profit"
                  value={formatCurrency(stats.summary.grossProfit)}
                  color="#0369a1"
                  compare={{ current: stats.summary.grossProfit, previous: stats.previous.grossProfit, hint }}
                />,
                <StatCard
                  key="orders"
                  icon={PackageCheck}
                  label="Orders placed"
                  value={stats.summary.orders}
                  compare={{ current: stats.summary.orders, previous: stats.previous.orders, hint }}
                />,
                <StatCard
                  key="aov"
                  icon={Receipt}
                  label="Average order value"
                  value={formatCurrency(stats.summary.averageOrderValue)}
                  compare={{ current: stats.summary.averageOrderValue, previous: stats.previous.averageOrderValue, hint }}
                />,
                <StatCard
                  key="books"
                  icon={BookOpen}
                  label="Copies sold"
                  value={stats.summary.booksSold}
                  compare={{ current: stats.summary.booksSold, previous: stats.previous.booksSold, hint }}
                />,
                <StatCard
                  key="customers"
                  icon={UserPlus}
                  label="New customers"
                  value={stats.summary.newCustomers}
                  compare={{ current: stats.summary.newCustomers, previous: stats.previous.newCustomers, hint }}
                />,
              ]}
            </Grid>

            <Panel title="Revenue and orders">
              <RevenueChart points={stats.series} bucket={stats.bucket} />
            </Panel>

            <Panel title="Orders by status">
              <DonutChart
                ariaLabel="Orders by status"
                unit="Orders"
                format={(n) => String(n)}
                slices={STATUSES.map((s) => ({
                  key: s,
                  label: ORDER_STATUS[s].label,
                  value: stats.ordersByStatus[s] ?? 0,
                  color: STATUS_COLORS[s],
                  to: orderLink(s),
                }))}
                centre={centreNumber(stats.summary.orders, 'orders')}
              />
            </Panel>
            <Panel title="Payment methods (paid)">
              <DonutChart
                ariaLabel="Revenue by payment method"
                unit="Paid"
                format={formatCurrency}
                slices={stats.paymentMethods.map((m, i) => ({
                  key: m.method,
                  label: PAYMENT_METHOD[m.method],
                  value: m.amount,
                  color: CATEGORY_COLORS[i % CATEGORY_COLORS.length]!,
                }))}
              />
            </Panel>
            <Panel title="Sales by category">
              <CategoryChart rows={stats.byCategory} />
            </Panel>
            <Panel title="Sales by format (copies)">
              <DonutChart
                ariaLabel="Copies sold by format"
                unit="Copies"
                format={(n) => String(n)}
                slices={stats.byFormat.map((f, i) => ({
                  key: f.format,
                  label: FORMAT_LABELS[f.format],
                  value: f.quantity,
                  color: CATEGORY_COLORS[i % CATEGORY_COLORS.length]!,
                }))}
                centre={centreNumber(stats.summary.booksSold, 'copies')}
              />
            </Panel>
            <Panel title="Best-selling books">
              <RankedList
                items={stats.topBooks.map((b) => ({
                  key: b.bookId,
                  label: b.title,
                  value: b.quantity,
                  display: `${b.quantity} ${b.quantity === 1 ? 'copy' : 'copies'}`,
                  detail: `${compactNumber(b.amount)} ₫`,
                  to: `/admin/products/${b.bookId}`,
                }))}
              />
            </Panel>
            <Panel title="Top provinces (orders)">
              <RankedList
                color={CHART.orders}
                items={stats.topProvinces.map((p) => ({
                  key: p.province,
                  label: p.province,
                  value: p.orders,
                  display: `${p.orders} ${p.orders === 1 ? 'order' : 'orders'}`,
                  detail: `${compactNumber(p.total)} ₫`,
                }))}
              />
            </Panel>
            <Text fontSize={12} color="charcoal50">
              Revenue counts payments received in the period for orders that are not cancelled. Gross profit is the sale
              amount of those orders&apos; items minus their purchase cost, before vouchers. Orders, copies, categories,
              formats and provinces count orders placed in the period (cancelled ones left out except in the order
              counts).
            </Text>
          </YStack>
        </Animated.View>
      )}

      {now && (
        <Animated.View entering={FadeInDown.duration(220)}>
          <YStack gap={12} mt={8}>
            <Text role="heading" fontSize={20} fontWeight="700" color="charcoal">
              Right now
            </Text>
            <Grid>
              {[
                <StatCard
                  key="pending"
                  icon={Clock}
                  label="Awaiting confirmation"
                  value={now.pendingOrders}
                  to="/admin/orders?status=PENDING"
                  color="#d97706"
                />,
                <StatCard key="customers" icon={Users} label="Customers" value={now.customers} to="/admin/accounts?role=CUSTOMER" />,
                <StatCard
                  key="low"
                  icon={AlertTriangle}
                  label="Editions low on stock"
                  value={now.lowStockCount}
                  color={now.lowStockCount > 0 ? colors.red600 : colors.forest}
                />,
              ]}
            </Grid>
            <Panel
              title="Latest orders"
              actions={
                <Pressable onPress={() => router.push('/admin/orders' as never)} accessibilityRole="link" hitSlop={8}>
                  <Text fontSize={14} fontWeight="600" color="forest">
                    All orders
                  </Text>
                </Pressable>
              }
            >
              <AdminOrdersTable orders={now.recentOrders} empty="No orders yet." />
            </Panel>
            <Panel title="Low on stock">
              {now.lowStock.length === 0 ? (
                <Text fontSize={14} color="charcoal60">
                  Every edition on sale is above its stock threshold.
                </Text>
              ) : (
                <YStack>
                  {now.lowStock.map((item, i) => (
                    <PressableScale
                      key={item.variantId}
                      onPress={() => router.push(`/admin/products/${item.bookId}` as never)}
                      accessibilityRole="link"
                      pressedScale={0.98}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        paddingVertical: 10,
                        borderTopWidth: i === 0 ? 0 : 1,
                        borderTopColor: colors.charcoal10,
                      }}
                    >
                      <YStack flex={1}>
                        <Text numberOfLines={1} text="left" fontSize={14} fontWeight="600" color="charcoal">
                          {item.title}
                        </Text>
                        <Text text="left" fontSize={12} color="charcoal50">
                          {FORMAT_LABELS[item.formatType]} · {item.sku} · threshold {item.minStockThreshold}
                        </Text>
                      </YStack>
                      <View rounded={4} px={8} py={2} bg={(item.available <= 0 ? '#fee2e2' : '#fef3c7') as never}>
                        <Text fontSize={12} fontWeight="700" color={(item.available <= 0 ? '#b91c1c' : '#92400e') as never}>
                          {item.available <= 0 ? 'Sold out' : `${item.available} left`}
                        </Text>
                      </View>
                    </PressableScale>
                  ))}
                </YStack>
              )}
              {now.lowStockCount > now.lowStock.length && (
                <Text fontSize={12} color="charcoal50">
                  Showing {now.lowStock.length} of {now.lowStockCount}.
                </Text>
              )}
            </Panel>
          </YStack>
        </Animated.View>
      )}
    </AdminScreen>
  );
}
