import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus } from 'lucide-react';
import Pagination from '@/components/common/Pagination/Pagination';
import { adminError } from '@/features/admin/adminErrors';
import { SHIPMENT_BADGE } from '@/features/admin/adminLabels';
import { buttonClass } from '@/features/admin/adminStyles';
import { AdminPageHeader, Badge, DeleteButton } from '@/features/admin/components/AdminUi/AdminUi';
import DataTable, { type Column } from '@/features/admin/components/DataTable/DataTable';
import { FilterSelect, ResultCount, SearchInput, Toolbar } from '@/features/admin/components/ListControls/ListControls';
import ShipmentCreateDialog from '@/features/admin/components/ShipmentDialog/ShipmentCreateDialog';
import ShipmentDialog from '@/features/admin/components/ShipmentDialog/ShipmentDialog';
import StatusChips from '@/features/admin/components/StatusChips/StatusChips';
import { useConfirm } from '@/features/admin/hooks/useConfirm';
import { useListParams } from '@/features/admin/hooks/useListParams';
import {
  useDeleteShipmentMutation,
  useGetAdminShipmentCountsQuery,
  useGetAdminShipmentsQuery,
  useGetShipmentCarriersQuery,
} from '@/features/admin/services/adminApi';
import { formatSort, joinList, parseSort, splitList, toggleSort } from '@/features/admin/sorting';
import { formatDateTime } from '@/features/orders/orderLabels';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import type { AdminShipment } from '@/types/admin.types';
import type { ShipmentStatus } from '@/types/order.types';

const DEFAULTS = { q: '', status: '', carrier: '', sort: '' };
const STATUSES = Object.keys(SHIPMENT_BADGE) as ShipmentStatus[];

/**
 * The packages of online orders, newest first unless sorted. Confirming an order opens its package; here the admin
 * picks the carrier, ships it and marks it delivered (Preparing, Shipped, Delivered: forward only).
 */
export default function AdminShipments() {
  const dispatch = useAppDispatch();
  const { values, page, update } = useListParams(DEFAULTS);
  const statuses = splitList(values.status) as ShipmentStatus[];
  const shared = { q: values.q, carrier: values.carrier };
  const { data, isLoading, isFetching } = useGetAdminShipmentsQuery({
    ...shared,
    status: statuses,
    sort: values.sort,
    page: page - 1,
  });
  const { data: counts } = useGetAdminShipmentCountsQuery(shared);
  const { data: carriers = [] } = useGetShipmentCarriersQuery();
  const [deleteShipment] = useDeleteShipmentMutation();
  const confirm = useConfirm();
  const [openId, setOpenId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    document.title = 'Shipments · Admin';
  }, []);

  const askDelete = (s: AdminShipment) =>
    confirm.ask({
      title: 'Delete shipment?',
      message: (
        <>
          Shipment <strong>#{s.id}</strong> of order <strong>{s.orderCode}</strong> will be deleted. Its items go back
          to waiting for a package.
        </>
      ),
      confirmLabel: 'Delete',
      danger: true,
      run: async () => {
        try {
          await deleteShipment(s.id).unwrap();
          dispatch(showToast({ message: `Shipment #${s.id} was deleted.` }));
        } catch (caught) {
          dispatch(showToast({ tone: 'warning', message: adminError(caught).message }));
          throw caught;
        }
      },
    });

  const sort = parseSort(values.sort);
  const columns: Column<AdminShipment>[] = [
    {
      key: 'id',
      sortKey: 'id',
      header: 'ID',
      className: 'whitespace-nowrap',
      render: (s) => (
        <button type="button" onClick={() => setOpenId(s.id)} className="font-semibold text-forest hover:underline">
          #{s.id}
        </button>
      ),
    },
    {
      key: 'order',
      sortKey: 'order',
      header: 'Order',
      className: 'whitespace-nowrap',
      render: (s) => (
        <Link to={`/admin/orders/${s.orderCode}`} className="font-semibold hover:text-accent hover:underline">
          {s.orderCode}
        </Link>
      ),
    },
    {
      key: 'customer',
      sortKey: 'customer',
      header: 'Customer',
      className: 'min-w-36',
      render: (s) => (
        <>
          <span className="block">{s.customerName}</span>
          {s.province && <span className="text-xs text-charcoal/60">{s.province}</span>}
        </>
      ),
    },
    {
      key: 'items',
      header: 'Items',
      className: 'whitespace-nowrap text-right',
      render: (s) => (
        <>
          {s.totalQuantity}
          <span className="block text-xs text-charcoal/60">
            {s.itemCount} {s.itemCount === 1 ? 'line' : 'lines'}
          </span>
        </>
      ),
    },
    {
      key: 'status',
      sortKey: 'status',
      header: 'Status',
      render: (s) => <Badge label={SHIPMENT_BADGE[s.status].label} className={SHIPMENT_BADGE[s.status].badge} />,
    },
    {
      key: 'carrier',
      sortKey: 'carrier',
      header: 'Carrier',
      className: 'min-w-32',
      render: (s) =>
        s.carrier ? (
          <>
            <span className="block">{s.carrier}</span>
            {s.trackingCode && <span className="break-all text-xs text-charcoal/60">{s.trackingCode}</span>}
          </>
        ) : (
          <span className="text-charcoal/40">Not chosen</span>
        ),
    },
    {
      key: 'created',
      sortKey: 'created',
      header: 'Created',
      className: 'whitespace-nowrap',
      render: (s) => formatDateTime(s.createdAt),
    },
    {
      key: 'shipped',
      sortKey: 'shipped',
      header: 'Shipped',
      className: 'whitespace-nowrap',
      render: (s) => (s.shippedAt ? formatDateTime(s.shippedAt) : <span className="text-charcoal/30">—</span>),
    },
    {
      key: 'delivered',
      sortKey: 'delivered',
      header: 'Delivered',
      className: 'whitespace-nowrap',
      render: (s) => (s.deliveredAt ? formatDateTime(s.deliveredAt) : <span className="text-charcoal/30">—</span>),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      className: 'w-24 text-right',
      render: (s) => (
        <span className="inline-flex gap-1">
          <button
            type="button"
            onClick={() => setOpenId(s.id)}
            aria-label={`Open shipment ${s.id}`}
            className={buttonClass.icon}
          >
            <Pencil size={16} />
          </button>
          <DeleteButton
            compact
            deletable={s.deletable}
            reasons={['Only a package that is still being prepared can be deleted']}
            label={`Delete shipment ${s.id}`}
            onDelete={() => askDelete(s)}
          />
        </span>
      ),
    },
  ];

  const filtered = Object.entries(values).some(
    ([k, v]) => k !== 'status' && v !== DEFAULTS[k as keyof typeof DEFAULTS],
  );
  return (
    <>
      <AdminPageHeader
        title="Shipments"
        description="Packages of online orders. Confirming an order opens one; choose its carrier, ship it, then mark it delivered."
        actions={
          <button type="button" onClick={() => setAdding(true)} className={buttonClass.primary}>
            <Plus size={16} /> Add shipment
          </button>
        }
      />
      <StatusChips
        label="Shipment status"
        options={STATUSES.map((status) => ({
          value: status,
          label: SHIPMENT_BADGE[status].label,
          count: counts?.[status],
        }))}
        selected={statuses}
        onChange={(next) => update({ status: joinList(next) })}
        totalCount={counts?.ALL}
      />
      <Toolbar active={filtered} onClear={() => update({ ...DEFAULTS, status: values.status })}>
        <SearchInput
          value={values.q}
          onChange={(q) => update({ q })}
          placeholder="Order code, customer, carrier or tracking code"
          label="Search shipments"
        />
        <FilterSelect
          label="Carrier"
          value={values.carrier}
          onChange={(carrier) => update({ carrier })}
          options={[{ value: '', label: 'All' }, ...carriers.map((c) => ({ value: c, label: c }))]}
          selectClassName="max-w-48"
        />
      </Toolbar>
      {data && <ResultCount page={page} size={data.size} total={data.totalElements} noun="shipments" />}
      <DataTable
        caption="Shipments"
        columns={columns}
        rows={data?.content}
        rowKey={(s) => s.id}
        loading={isLoading}
        fetching={isFetching && !isLoading}
        empty="No shipment matches these filters."
        sort={sort}
        onSort={(key) => update({ sort: formatSort(toggleSort(sort, key)) })}
      />
      {data && (
        <div className="mt-4">
          <Pagination page={page} totalPages={data.totalPages} onPageChange={(p) => update({ page: p })} />
        </div>
      )}
      <ShipmentDialog shipmentId={openId} onClose={() => setOpenId(null)} />
      <ShipmentCreateDialog open={adding} onClose={() => setAdding(false)} onCreated={setOpenId} />
      {confirm.dialog}
    </>
  );
}
