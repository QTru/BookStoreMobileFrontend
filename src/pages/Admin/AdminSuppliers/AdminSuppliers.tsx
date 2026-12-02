import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus } from 'lucide-react';
import Pagination from '@/components/common/Pagination/Pagination';
import { adminError } from '@/features/admin/adminErrors';
import { SUPPLIER_STATUS, SUPPLIER_TYPE, USAGE_OPTIONS } from '@/features/admin/adminLabels';
import { buttonClass } from '@/features/admin/adminStyles';
import { AdminPageHeader, Badge, DeleteButton } from '@/features/admin/components/AdminUi/AdminUi';
import DataTable, { type Column } from '@/features/admin/components/DataTable/DataTable';
import {
  FilterSelect,
  MultiSelect,
  ResultCount,
  SearchInput,
  Toolbar,
} from '@/features/admin/components/ListControls/ListControls';
import SupplierDialog from '@/features/admin/components/SupplierForm/SupplierForm';
import { useConfirm } from '@/features/admin/hooks/useConfirm';
import { useListParams } from '@/features/admin/hooks/useListParams';
import { useDeleteSupplierMutation, useGetAdminSuppliersQuery } from '@/features/admin/services/adminApi';
import { formatSort, joinList, parseSort, splitList, toggleSort } from '@/features/admin/sorting';
import { formatDate } from '@/features/orders/orderLabels';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import type { AdminSupplier, SupplierStatus, SupplierType, Usage } from '@/types/admin.types';

const DEFAULTS = { q: '', type: '', status: '', usage: '', sort: '' };

/** The companies stock is bought from, A to Z unless sorted by a column header. */
export default function AdminSuppliers() {
  const dispatch = useAppDispatch();
  const { values, page, update } = useListParams(DEFAULTS);
  const { data, isLoading, isFetching } = useGetAdminSuppliersQuery({
    q: values.q,
    type: splitList(values.type) as SupplierType[],
    status: splitList(values.status) as SupplierStatus[],
    usage: values.usage as Usage,
    sort: values.sort,
    page: page - 1,
  });
  const [deleteSupplier] = useDeleteSupplierMutation();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<AdminSupplier | 'new' | null>(null);

  useEffect(() => {
    document.title = 'Suppliers · Admin';
  }, []);

  const askDelete = (s: AdminSupplier) =>
    confirm.ask({
      title: 'Delete supplier?',
      message: (
        <>
          <strong>{s.name}</strong> will be deleted. This cannot be undone.
        </>
      ),
      confirmLabel: 'Delete',
      danger: true,
      run: async () => {
        try {
          await deleteSupplier(s.id).unwrap();
          dispatch(showToast({ message: `Supplier ${s.name} was deleted.` }));
        } catch (caught) {
          dispatch(showToast({ tone: 'warning', message: adminError(caught).message }));
          throw caught;
        }
      },
    });

  const sort = parseSort(values.sort);
  const columns: Column<AdminSupplier>[] = [
    {
      key: 'name',
      sortKey: 'name',
      header: 'Supplier',
      className: 'min-w-56',
      render: (s) => (
        <>
          <span className="block font-semibold">{s.name}</span>
          {s.taxCode && <span className="text-xs text-charcoal/60">Tax code {s.taxCode}</span>}
        </>
      ),
    },
    { key: 'type', sortKey: 'type', header: 'Type', render: (s) => SUPPLIER_TYPE[s.type] },
    {
      key: 'contact',
      header: 'Contact',
      className: 'min-w-44',
      render: (s) =>
        s.contactName || s.phone || s.email ? (
          <>
            {s.contactName && <span className="block">{s.contactName}</span>}
            <span className="block break-all text-xs text-charcoal/60">
              {[s.phone, s.email].filter(Boolean).join(' · ')}
            </span>
          </>
        ) : (
          <span className="text-charcoal/30">—</span>
        ),
    },
    {
      key: 'status',
      sortKey: 'status',
      header: 'Status',
      render: (s) => <Badge label={SUPPLIER_STATUS[s.status].label} className={SUPPLIER_STATUS[s.status].badge} />,
    },
    {
      key: 'receipts',
      sortKey: 'receipts',
      header: 'Receipts',
      className: 'text-right',
      render: (s) =>
        s.receiptCount > 0 ? (
          <>
            <Link to={`/admin/stock-receipts?supplierId=${s.id}`} className="font-semibold text-forest hover:underline">
              {s.receiptCount}
            </Link>
            {s.draftCount > 0 && <span className="block text-xs text-amber-700">{s.draftCount} draft</span>}
          </>
        ) : (
          <span className="text-charcoal/40">0</span>
        ),
    },
    {
      key: 'lastReceipt',
      sortKey: 'lastReceipt',
      header: 'Last receipt',
      className: 'whitespace-nowrap',
      render: (s) => (s.lastReceiptAt ? formatDate(s.lastReceiptAt) : <span className="text-charcoal/40">None</span>),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      className: 'w-24 text-right',
      render: (s) => (
        <span className="inline-flex gap-1">
          <button
            type="button"
            onClick={() => setEditing(s)}
            aria-label={`Edit ${s.name}`}
            className={buttonClass.icon}
          >
            <Pencil size={16} />
          </button>
          <DeleteButton
            compact
            deletable={s.deletable}
            reasons={s.blockedReasons}
            label={`Delete ${s.name}`}
            onDelete={() => askDelete(s)}
          />
        </span>
      ),
    },
  ];

  const filtered = Object.entries(values).some(([k, v]) => v !== DEFAULTS[k as keyof typeof DEFAULTS]);
  return (
    <>
      <AdminPageHeader
        title="Suppliers"
        description="Where stock is bought from. A supplier with stock receipts cannot be deleted: set it to inactive instead. Edits also show on its past receipts."
        actions={
          <button type="button" onClick={() => setEditing('new')} className={buttonClass.primary}>
            <Plus size={16} /> Add supplier
          </button>
        }
      />
      <Toolbar active={filtered} onClear={() => update(DEFAULTS)}>
        <SearchInput
          value={values.q}
          onChange={(q) => update({ q })}
          placeholder="Name, tax code, contact, phone or email"
          label="Search suppliers"
        />
        <MultiSelect
          label="Type"
          values={splitList(values.type)}
          onChange={(v) => update({ type: joinList(v) })}
          options={(Object.keys(SUPPLIER_TYPE) as SupplierType[]).map((t) => ({ value: t, label: SUPPLIER_TYPE[t] }))}
        />
        <MultiSelect
          label="Status"
          values={splitList(values.status)}
          onChange={(v) => update({ status: joinList(v) })}
          options={(Object.keys(SUPPLIER_STATUS) as SupplierStatus[]).map((s) => ({
            value: s,
            label: SUPPLIER_STATUS[s].label,
          }))}
        />
        <FilterSelect
          label="Delete"
          value={values.usage}
          onChange={(usage) => update({ usage })}
          options={USAGE_OPTIONS}
        />
      </Toolbar>
      {data && <ResultCount page={page} size={data.size} total={data.totalElements} noun="suppliers" />}
      <DataTable
        caption="Suppliers"
        columns={columns}
        rows={data?.content}
        rowKey={(s) => s.id}
        loading={isLoading}
        fetching={isFetching && !isLoading}
        empty="No supplier matches these filters."
        sort={sort}
        onSort={(key) => update({ sort: formatSort(toggleSort(sort, key)) })}
      />
      {data && (
        <div className="mt-4">
          <Pagination page={page} totalPages={data.totalPages} onPageChange={(p) => update({ page: p })} />
        </div>
      )}
      <SupplierDialog
        open={editing !== null}
        supplier={editing === 'new' ? null : editing}
        onClose={() => setEditing(null)}
      />
      {confirm.dialog}
    </>
  );
}
