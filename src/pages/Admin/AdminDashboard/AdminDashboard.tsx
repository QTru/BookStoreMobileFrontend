import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  Clock,
  Coins,
  PackageCheck,
  Receipt,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import { formatCurrency } from '@/utils/formatCurrency';
import { ORDER_STATUS, PAYMENT_METHOD } from '@/features/orders/orderLabels';
import { FORMAT_LABELS } from '@/features/catalogue/catalogueLabels';
import { useGetAdminDashboardQuery, useGetAdminStatsQuery } from '@/features/admin/services/adminApi';
import { formatDay, previousRange } from '@/features/admin/dashboard/period';
import { usePeriod } from '@/features/admin/dashboard/usePeriod';
import AdminOrdersTable from '@/features/admin/components/AdminOrdersTable/AdminOrdersTable';
import { AdminPageHeader, Panel } from '@/features/admin/components/AdminUi/AdminUi';
import PeriodPicker from '@/features/admin/components/PeriodPicker/PeriodPicker';
import ExportButton from '@/features/admin/components/ExportButton/ExportButton';
import StatCard from '@/features/admin/components/StatCard/StatCard';
import CategoryChart from '@/features/admin/components/charts/CategoryChart';
import DonutChart from '@/features/admin/components/charts/DonutChart';
import RankedList from '@/features/admin/components/charts/RankedList';
import RevenueChart from '@/features/admin/components/charts/RevenueChart';
import { CATEGORY_COLORS, CHART, STATUS_COLORS, compactNumber } from '@/features/admin/components/charts/chartTheme';
import type { OrderStatus } from '@/types/order.types';

const STATUSES = Object.keys(ORDER_STATUS) as OrderStatus[];

const range = (from: string, to: string) => (from === to ? formatDay(from) : `${formatDay(from)} – ${formatDay(to)}`);

/**
 * Back office home. The top is statistics for a chosen period (day, week, month, quarter, year or custom range):
 * figures compared with the period before, then charts. The bottom is what needs attention right now, whatever
 * the period: the latest orders and the editions running low.
 */
export default function AdminDashboard() {
  const period = usePeriod();
  const { data: stats, isLoading, isFetching, isError } = useGetAdminStatsQuery(period.query!, { skip: !period.query });
  const { data: now } = useGetAdminDashboardQuery(undefined, { refetchOnMountOrArgChange: true });

  useEffect(() => {
    document.title = 'Dashboard · Admin';
  }, []);

  const shown = period.query;
  const before = shown ? previousRange(shown) : null;
  const hint = before ? `Previous period: ${range(before.from, before.to)}` : '';
  const orderLink = (status: OrderStatus) =>
    `/admin/orders?status=${status}${shown ? `&from=${shown.from}&to=${shown.to}` : ''}`;

  return (
    <>
      <AdminPageHeader
        title="Dashboard"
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

      {isError && (
        <p role="alert" className="mb-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          The statistics could not be loaded. Try another period or reload the page.
        </p>
      )}

      {isLoading && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-lg bg-charcoal/10" />
            ))}
          </div>
          <div className="mt-5 h-96 animate-pulse rounded-lg bg-charcoal/10" />
        </>
      )}

      {stats && (
        <div className={`space-y-5 transition-opacity ${isFetching ? 'opacity-60' : ''}`} aria-busy={isFetching}>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
            <StatCard
              icon={TrendingUp}
              label="Revenue (paid)"
              value={formatCurrency(stats.summary.revenue)}
              compare={{ current: stats.summary.revenue, previous: stats.previous.revenue, hint }}
            />
            <StatCard
              icon={Coins}
              label="Gross profit"
              value={formatCurrency(stats.summary.grossProfit)}
              tone="text-sky-700"
              compare={{ current: stats.summary.grossProfit, previous: stats.previous.grossProfit, hint }}
            />
            <StatCard
              icon={PackageCheck}
              label="Orders placed"
              value={stats.summary.orders}
              compare={{ current: stats.summary.orders, previous: stats.previous.orders, hint }}
            />
            <StatCard
              icon={Receipt}
              label="Average order value"
              value={formatCurrency(stats.summary.averageOrderValue)}
              compare={{ current: stats.summary.averageOrderValue, previous: stats.previous.averageOrderValue, hint }}
            />
            <StatCard
              icon={BookOpen}
              label="Copies sold"
              value={stats.summary.booksSold}
              compare={{ current: stats.summary.booksSold, previous: stats.previous.booksSold, hint }}
            />
            <StatCard
              icon={UserPlus}
              label="New customers"
              value={stats.summary.newCustomers}
              compare={{ current: stats.summary.newCustomers, previous: stats.previous.newCustomers, hint }}
            />
          </div>

          <Panel title="Revenue and orders">
            <RevenueChart points={stats.series} bucket={stats.bucket} />
          </Panel>

          <div className="grid gap-5 lg:grid-cols-2">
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
                centre={
                  <>
                    <span className="text-2xl font-bold tabular-nums">{stats.summary.orders}</span>
                    <span className="text-xs text-charcoal/60">orders</span>
                  </>
                }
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
                  color: CATEGORY_COLORS[i % CATEGORY_COLORS.length],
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
                  color: CATEGORY_COLORS[i % CATEGORY_COLORS.length],
                }))}
                centre={
                  <>
                    <span className="text-2xl font-bold tabular-nums">{stats.summary.booksSold}</span>
                    <span className="text-xs text-charcoal/60">copies</span>
                  </>
                }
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
          </div>
          <p className="text-xs text-charcoal/50">
            Revenue counts payments received in the period for orders that are not cancelled. Gross profit is the sale
            amount of those orders&apos; items minus their purchase cost, before vouchers. Orders, copies, categories,
            formats and provinces count orders placed in the period (cancelled ones left out except in the order
            counts).
          </p>
        </div>
      )}

      {now && (
        <section aria-labelledby="now-heading" className="mt-8">
          <h2 id="now-heading" className="mb-3 font-serif text-xl font-bold">
            Right now
          </h2>
          <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard
              icon={Clock}
              label="Awaiting confirmation"
              value={now.pendingOrders}
              to="/admin/orders?status=PENDING"
              tone="text-amber-600"
            />
            <StatCard icon={Users} label="Customers" value={now.customers} to="/admin/accounts?role=CUSTOMER" />
            <StatCard
              icon={AlertTriangle}
              label="Editions low on stock"
              value={now.lowStockCount}
              tone={now.lowStockCount > 0 ? 'text-red-600' : 'text-forest'}
            />
          </div>
          <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
            <Panel
              title="Latest orders"
              className="min-w-0"
              actions={
                <Link to="/admin/orders" className="text-sm font-semibold text-forest hover:underline">
                  All orders
                </Link>
              }
            >
              <AdminOrdersTable orders={now.recentOrders} />
            </Panel>
            <Panel title="Low on stock">
              {now.lowStock.length === 0 ? (
                <p className="text-sm text-charcoal/60">Every edition on sale is above its stock threshold.</p>
              ) : (
                <ul className="divide-y divide-charcoal/10 text-sm">
                  {now.lowStock.map((item) => (
                    <li key={item.variantId} className="flex items-center justify-between gap-3 py-2">
                      <Link to={`/admin/products/${item.bookId}`} className="min-w-0 hover:text-accent">
                        <span className="line-clamp-1 font-semibold">{item.title}</span>
                        <span className="block text-xs text-charcoal/50">
                          {FORMAT_LABELS[item.formatType]} · {item.sku}
                        </span>
                      </Link>
                      <span
                        className={`shrink-0 rounded px-2 py-0.5 text-xs font-bold ${
                          item.available <= 0 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'
                        }`}
                        title={`Threshold ${item.minStockThreshold}`}
                      >
                        {item.available <= 0 ? 'Sold out' : `${item.available} left`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {now.lowStockCount > now.lowStock.length && (
                <p className="mt-2 text-xs text-charcoal/50">
                  Showing {now.lowStock.length} of {now.lowStockCount}.
                </p>
              )}
            </Panel>
          </div>
        </section>
      )}
    </>
  );
}
