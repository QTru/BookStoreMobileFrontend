import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import Pagination from '@/components/common/Pagination/Pagination';
import { PURCHASE_TYPE, RECEIPT_STATUS } from '@/features/admin/adminLabels';
import { buttonClass } from '@/features/admin/adminStyles';
import { AdminPageHeader, Badge } from '@/features/admin/components/AdminUi/AdminUi';
import DataTable, { type Column } from '@/features/admin/components/DataTable/DataTable';
import {
  DateRange,
  FilterSelect,
  ResultCount,
  SearchInput,
  Toolbar,
} from '@/features/admin/components/ListControls/ListControls';
import StatusChips from '@/features/admin/components/StatusChips/StatusChips';
import { useListParams } from '@/features/admin/hooks/useListParams';
import { useGetAdminReceiptsQuery, useGetReceiptLookupsQuery } from '@/features/admin/services/adminApi';
import { formatSort, joinList, parseSort, splitList, toggleSort } from '@/features/admin/sorting';
import { formatDateTime } from '@/features/orders/orderLabels';
import { formatCurrencyExact } from '@/utils/formatCurrency';
import type { PurchaseType, ReceiptDateField, ReceiptStatus, StockReceiptRow } from '@/types/admin.types';

const DEFAULTS = {
  q: '',
  status: '',
  supplierId: '',
  type: '',
  staffId: '',
  dateBy: 'created',
  from: '',
  to: '',
  sort: '',
};
const STATUSES = Object.keys(RECEIPT_STATUS) as ReceiptStatus[];

/** Goods receipts (stock coming in from suppliers), newest first unless sorted by a column header. */
export default function AdminStockReceipts() {
  const { values, page, update } = useListParams(DEFAULTS);
  const statuses = splitList(values.status) as ReceiptStatus[];
  const sort = parseSort(values.sort);
  const { data, isLoading, isFetching, isError } = useGetAdminReceiptsQuery({
    q: values.q,
    status: statuses,
    supplierId: values.supplierId ? Number(values.supplierId) : null,
    type: values.type as PurchaseType | '',
    staffId: values.staffId ? Number(values.staffId) : null,
    dateBy: values.dateBy as ReceiptDateField,
    from: values.from,
    to: values.to,
    sort: values.sort,
    page: page - 1,
  });
  const { data: lookups } = useGetReceiptLookupsQuery();

  useEffect(() => {
    document.title = 'Stock receipts · Admin';
  }, []);

  const filtered = Object.entries(values).some(
    ([k, v]) => k !== 'status' && v !== DEFAULTS[k as keyof typeof DEFAULTS],
  );

  const columns: Column<StockReceiptRow>[] = [
    {
      key: 'code',
      header: 'Receipt',
      sortKey: 'code',
      render: (r) => (
        <Link
          to={`/admin/stock-receipts/${r.id}`}
          className="font-semibold text-forest hover:text-accent hover:underline"
        >
          {r.code}
        </Link>
      ),
    },
    {
      key: 'supplier',
      header: 'Supplier',
      sortKey: 'supplier',
      className: 'min-w-44',
      render: (r) => (
        <>
          <span className="block">{r.supplierName}</span>
          <span className="text-xs text-charcoal/50">{PURCHASE_TYPE[r.purchaseType]}</span>
        </>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortKey: 'status',
      render: (r) => <Badge label={RECEIPT_STATUS[r.status].label} className={RECEIPT_STATUS[r.status].badge} />,
    },
    {
      key: 'quantity',
      header: 'Copies',
      sortKey: 'quantity',
      className: 'whitespace-nowrap text-right tabular-nums',
      render: (r) => (
        <>
          <span className="block font-semibold">{r.quantity.toLocaleString()}</span>
          <span className="text-xs text-charcoal/60">
            {r.lineCount} {r.lineCount === 1 ? 'edition' : 'editions'}
          </span>
        </>
      ),
    },
    {
      key: 'total',
      header: 'Value',
      sortKey: 'total',
      className: 'whitespace-nowrap text-right font-semibold tabular-nums',
      render: (r) => formatCurrencyExact(r.totalCost),
    },
    {
      key: 'created',
      header: 'Created',
      sortKey: 'created',
      className: 'whitespace-nowrap',
      render: (r) => formatDateTime(r.createdAt),
    },
    {
      key: 'imported',
      header: 'Received',
      sortKey: 'imported',
      className: 'whitespace-nowrap',
      render: (r) =>
        r.importedAt ? (
          <>
            <span className="block">{formatDateTime(r.importedAt)}</span>
            {r.importedBy && <span className="text-xs text-charcoal/60">{r.importedBy}</span>}
          </>
        ) : (
          <span className="text-charcoal/40">—</span>
        ),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="Stock receipts"
        description="Copies received from suppliers. Confirming a receipt adds its copies to stock; only drafts can be changed."
        actions={
          <Link to="/admin/stock-receipts/new" className={buttonClass.primary}>
            <Plus size={16} /> New receipt
          </Link>
        }
      />
      <StatusChips
        label="Receipt status"
        options={STATUSES.map((status) => ({ value: status, label: RECEIPT_STATUS[status].label }))}
        selected={statuses}
        onChange={(next) => update({ status: joinList(next) })}
      />
      <Toolbar active={filtered} onClear={() => update({ ...DEFAULTS, status: values.status })}>
        <SearchInput
          value={values.q}
          onChange={(q) => update({ q })}
          placeholder="Receipt code, supplier, book or SKU"
          label="Search receipts"
        />
        <FilterSelect
          label="Supplier"
          value={values.supplierId}
          onChange={(supplierId) => update({ supplierId })}
          selectClassName="max-w-48"
          options={[
            { value: '', label: 'All' },
            ...(lookups?.suppliers ?? []).map((s) => ({ value: String(s.id), label: s.name })),
          ]}
        />
        <FilterSelect
          label="Purchase"
          value={values.type}
          onChange={(type) => update({ type })}
          options={[
            { value: '', label: 'All' },
            ...(Object.keys(PURCHASE_TYPE) as PurchaseType[]).map((t) => ({ value: t, label: PURCHASE_TYPE[t] })),
          ]}
        />
        <FilterSelect
          label="Received by"
          value={values.staffId}
          onChange={(staffId) => update({ staffId })}
          selectClassName="max-w-48"
          options={[
            { value: '', label: 'Anyone' },
            ...(lookups?.staff ?? []).map((s) => ({ value: String(s.id), label: s.name })),
          ]}
        />
        <FilterSelect
          label="Date"
          value={values.dateBy}
          onChange={(dateBy) => update({ dateBy })}
          options={[
            { value: 'created', label: 'Created' },
            { value: 'imported', label: 'Received' },
          ]}
        />
        <DateRange from={values.from} to={values.to} onChange={(range) => update(range)} />
      </Toolbar>
      {isError && (
        <p role="alert" className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
          The receipts could not be loaded. Check the dates and try again.
        </p>
      )}
      {data && <ResultCount page={page} size={data.size} total={data.totalElements} noun="receipts" />}
      <DataTable
        columns={columns}
        rows={data?.content}
        rowKey={(r) => r.id}
        loading={isLoading}
        fetching={isFetching && !isLoading}
        caption="Stock receipts"
        empty="No receipt matches these filters."
        sort={sort}
        onSort={(key) => update({ sort: formatSort(toggleSort(sort, key)) })}
      />
      {data && (
        <div className="mt-4">
          <Pagination page={page} totalPages={data.totalPages} onPageChange={(p) => update({ page: p })} />
        </div>
      )}
    </>
  );
}
