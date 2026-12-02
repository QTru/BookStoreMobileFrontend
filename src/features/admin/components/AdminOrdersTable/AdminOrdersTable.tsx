import { Link } from 'react-router-dom';
import { formatCurrency } from '@/utils/formatCurrency';
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS, formatDateTime } from '@/features/orders/orderLabels';
import type { AdminOrderRow } from '@/types/admin.types';
import DataTable, { type Column } from '../DataTable/DataTable';
import type { SortItem } from '../../sorting';
import { Badge } from '../AdminUi/AdminUi';

const PAYMENT_TONE: Record<string, string> = {
  PAID: 'text-forest',
  FAILED: 'text-red-600',
  CANCELLED: 'text-charcoal/50',
  PENDING: 'text-amber-700',
};

/** Orders as a table (orders page, dashboard, account page). Read only. */
export default function AdminOrdersTable({
  orders,
  loading = false,
  fetching = false,
  hideCustomer = false,
  sort,
  onSort,
}: {
  orders: AdminOrderRow[] | undefined;
  loading?: boolean;
  fetching?: boolean;
  hideCustomer?: boolean;
  /** Sortable headers (the orders page); other tables show a fixed order. */
  sort?: SortItem[];
  onSort?: (key: string) => void;
}) {
  const columns: Column<AdminOrderRow>[] = [
    {
      key: 'code',
      sortKey: 'code',
      header: 'Order',
      render: (o) => (
        <Link to={`/admin/orders/${o.orderCode}`} className="font-semibold text-forest hover:underline">
          {o.orderCode}
        </Link>
      ),
    },
    {
      key: 'date',
      sortKey: 'created',
      header: 'Placed',
      className: 'whitespace-nowrap',
      render: (o) => formatDateTime(o.createdAt),
    },
    ...(hideCustomer
      ? []
      : [
          {
            key: 'customer',
            sortKey: 'customer',
            header: 'Customer',
            render: (o: AdminOrderRow) => (
              <Link to={`/admin/accounts/${o.customerId}`} className="group block">
                <span className="group-hover:text-accent">{o.customerName}</span>
                <span className="block text-xs text-charcoal/50">{o.customerEmail}</span>
              </Link>
            ),
          },
        ]),
    {
      key: 'items',
      sortKey: 'items',
      header: 'Items',
      className: 'text-right',
      render: (o) => <span title={`${o.itemCount} line(s)`}>{o.totalQuantity}</span>,
    },
    {
      key: 'total',
      sortKey: 'total',
      header: 'Total',
      className: 'whitespace-nowrap text-right font-semibold',
      render: (o) => formatCurrency(o.total),
    },
    {
      key: 'payment',
      sortKey: 'payment',
      header: 'Payment',
      className: 'whitespace-nowrap',
      render: (o) =>
        o.paymentMethod ? (
          <span>
            {PAYMENT_METHOD[o.paymentMethod]}
            {o.paymentStatus && (
              <span className={`block text-xs ${PAYMENT_TONE[o.paymentStatus] ?? ''}`}>
                {PAYMENT_STATUS[o.paymentStatus]}
              </span>
            )}
          </span>
        ) : (
          <span className="text-charcoal/30">—</span>
        ),
    },
    {
      key: 'status',
      sortKey: 'status',
      header: 'Status',
      render: (o) => <Badge label={ORDER_STATUS[o.status].label} className={ORDER_STATUS[o.status].badge} />,
    },
  ];
  return (
    <DataTable
      caption="Orders"
      columns={columns}
      rows={orders}
      rowKey={(o) => o.orderCode}
      loading={loading}
      fetching={fetching}
      empty="No order matches these filters."
      sort={sort}
      onSort={onSort}
    />
  );
}
