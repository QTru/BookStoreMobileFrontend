import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AlertTriangle, BookOpen, Clock, Coins, PackageCheck, Receipt, TrendingUp, UserPlus, Users } from 'lucide-react-native';
import { formatCurrency } from '@/utils/formatCurrency';
import { ORDER_STATUS, PAYMENT_METHOD } from '@/features/orders/orderLabels';
import { FORMAT_LABELS } from '@/features/catalogue/catalogueLabels';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import { useGetAdminDashboardQuery, useGetAdminStatsQuery } from '@/features/admin/services/adminApi';
import { formatDay, previousRange } from '@/features/admin/dashboard/period';
import { usePeriod } from '@/features/admin/dashboard/usePeriod';
import AdminOrdersTable from '@/features/admin/components/AdminOrdersTable/AdminOrdersTable';
import { AdminPageHeader, AdminScreen, Panel } from '@/features/admin/components/AdminUi/AdminUi';
import PeriodPicker from '@/features/admin/components/PeriodPicker/PeriodPicker';
import ExportButton from '@/features/admin/components/ExportButton/ExportButton';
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
    <View style={{ gap: 10 }}>
      {rows.map((row, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
          {row}
          {row.length === 1 && <View style={{ flex: 1 }} />}
        </View>
      ))}
    </View>
  );
}

const centreNumber = (value: number, unit: string) => (
  <>
    <Text style={{ fontSize: 24, fontWeight: '700', color: colors.charcoal }}>{value}</Text>
    <Text style={{ fontSize: 12, color: colors.charcoal60 }}>{unit}</Text>
  </>
);

/**
 * Back office home. The top is statistics for a chosen period (day, week, month, quarter, year or custom range):
 * figures compared with the period before, then charts. The bottom is what needs attention right now, whatever
 * the period: the latest orders and the editions running low.
 */
export default function AdminDashboard() {
  const period = usePeriod();
  const { data: stats, isLoading, isFetching, isError, refetch } = useGetAdminStatsQuery(period.query!, { skip: !period.query });
  const { data: now, refetch: refetchNow } = useGetAdminDashboardQuery(undefined, { refetchOnMountOrArgChange: true });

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
      <AdminPageHeader
        description={
          shown
            ? `Statistics for ${range(shown.from, shown.to)}${period.isOngoing ? ' (up to today)' : ''}, compared with the period before.`
            : 'Choose a period to see its statistics.'
        }
        actions={
          shown && (
            <ExportButton
              url="/api/admin/stats/excel"
              fileName="report.xlsx"
              label="Export report"
              params={{ from: shown.from, to: shown.to }}
            />
          )
        }
      />
      <PeriodPicker period={period} />

      {isError && <ErrorBanner message="The statistics could not be loaded. Try another period or reload." onRetry={() => void refetch()} />}

      {isLoading && (
        <View style={{ gap: 10 }}>
          <Skeleton height={110} radius={12} />
          <Skeleton height={110} radius={12} />
          <Skeleton height={260} radius={12} />
        </View>
      )}

      {stats && (
        <View style={{ gap: 16, opacity: isFetching ? 0.6 : 1 }}>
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
          <Text style={{ fontSize: 12, color: colors.charcoal50 }}>
            Revenue counts payments received in the period for orders that are not cancelled. Gross profit is the sale
            amount of those orders&apos; items minus their purchase cost, before vouchers. Orders, copies, categories,
            formats and provinces count orders placed in the period (cancelled ones left out except in the order
            counts).
          </Text>
        </View>
      )}

      {now && (
        <View style={{ gap: 12, marginTop: 8 }}>
          <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: '700', color: colors.charcoal }}>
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
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.forest }}>All orders</Text>
              </Pressable>
            }
          >
            <AdminOrdersTable orders={now.recentOrders} empty="No orders yet." />
          </Panel>
          <Panel title="Low on stock">
            {now.lowStock.length === 0 ? (
              <Text style={{ fontSize: 14, color: colors.charcoal60 }}>Every edition on sale is above its stock threshold.</Text>
            ) : (
              <View>
                {now.lowStock.map((item, i) => (
                  <Pressable
                    key={item.variantId}
                    onPress={() => router.push(`/admin/products/${item.bookId}` as never)}
                    accessibilityRole="link"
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
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>
                        {item.title}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.charcoal50 }}>
                        {FORMAT_LABELS[item.formatType]} · {item.sku} · threshold {item.minStockThreshold}
                      </Text>
                    </View>
                    <View
                      style={{
                        borderRadius: 4,
                        paddingHorizontal: 8,
                        paddingVertical: 2,
                        backgroundColor: item.available <= 0 ? '#fee2e2' : '#fef3c7',
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: item.available <= 0 ? '#b91c1c' : '#92400e' }}>
                        {item.available <= 0 ? 'Sold out' : `${item.available} left`}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
            {now.lowStockCount > now.lowStock.length && (
              <Text style={{ fontSize: 12, color: colors.charcoal50 }}>
                Showing {now.lowStock.length} of {now.lowStockCount}.
              </Text>
            )}
          </Panel>
        </View>
      )}
    </AdminScreen>
  );
}
