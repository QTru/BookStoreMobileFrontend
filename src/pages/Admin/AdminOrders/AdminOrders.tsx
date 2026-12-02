import { useEffect } from 'react';
import { CheckCheck } from 'lucide-react';
import Pagination from '@/components/common/Pagination/Pagination';
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS } from '@/features/orders/orderLabels';
import {
  useConfirmAllOrdersMutation,
  useGetAdminOrderCountsQuery,
  useGetAdminOrdersQuery,
} from '@/features/admin/services/adminApi';
import { adminError } from '@/features/admin/adminErrors';
import { buttonClass } from '@/features/admin/adminStyles';
import { useConfirm } from '@/features/admin/hooks/useConfirm';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { useListParams } from '@/features/admin/hooks/useListParams';
import { formatSort, joinList, parseSort, splitList, toggleSort } from '@/features/admin/sorting';
import AdminOrdersTable from '@/features/admin/components/AdminOrdersTable/AdminOrdersTable';
import {
  DateRange,
  MultiSelect,
  ResultCount,
  SearchInput,
  Toolbar,
} from '@/features/admin/components/ListControls/ListControls';
import StatusChips from '@/features/admin/components/StatusChips/StatusChips';
import { AdminPageHeader } from '@/features/admin/components/AdminUi/AdminUi';
import ExportButton from '@/features/admin/components/ExportButton/ExportButton';
import type { OrderStatus, PaymentMethod, PaymentStatus } from '@/types/order.types';

const DEFAULTS = { q: '', status: '', paymentMethod: '', paymentStatus: '', from: '', to: '', sort: '' };
const STATUSES = Object.keys(ORDER_STATUS) as OrderStatus[];
const NO_FILTERS = { q: '', paymentMethod: [], paymentStatus: [], from: '', to: '' };

/**
 * Online orders, newest purchase first unless the admin sorts by column headers. Statuses are chips
 * that can be combined ("Awaiting confirmation" + "Confirmed"). Orders are not edited, only confirmed: all pending
 * ones here (with a warning), or one by one on the order page.
 */
export default function AdminOrders() {
  const { values, page, update } = useListParams(DEFAULTS);
  const statuses = splitList(values.status) as OrderStatus[];
  const sort = parseSort(values.sort);
  const shared = {
    q: values.q,
    paymentMethod: splitList(values.paymentMethod) as PaymentMethod[],
    paymentStatus: splitList(values.paymentStatus) as PaymentStatus[],
    from: values.from,
    to: values.to,
  };
  const { data, isLoading, isFetching } = useGetAdminOrdersQuery({
    ...shared,
    status: statuses,
    sort: values.sort,
    page: page - 1,
  });
  const { data: counts } = useGetAdminOrderCountsQuery(shared);
  // "Confirm all" acts on every pending order, so its number ignores the filters of the list.
  const { data: everything } = useGetAdminOrderCountsQuery(NO_FILTERS);
  const pending = everything?.PENDING ?? 0;
  const dispatch = useAppDispatch();
  const [confirmAll] = useConfirmAllOrdersMutation();
  const confirm = useConfirm();

  useEffect(() => {
    document.title = 'Orders · Admin';
  }, []);

  // Every pending order, not just the page or filter on screen: say so, and what it does, before doing it.
  const askConfirmAll = () =>
    confirm.ask({
      title: 'Confirm all pending orders?',
      message: (
        <>
          <p>
            All <strong>{pending}</strong> orders awaiting confirmation will be confirmed, whatever the filters on this
            page, and a package (Preparing, no carrier yet) is opened for each.
          </p>
          <p className="mt-2">
            Orders paid online that are still waiting for the payment stay pending. A confirmed order cannot go back to
            pending; its package is then handled on the Shipments page.
          </p>
        </>
      ),
      confirmLabel: 'Confirm all',
      run: async () => {
        try {
          const result = await confirmAll().unwrap();
          const skipped = result.skipped.length;
          dispatch(
            showToast({
              message:
                `${result.confirmed} ${result.confirmed === 1 ? 'order' : 'orders'} confirmed, ` +
                `${result.shipmentsCreated} ${result.shipmentsCreated === 1 ? 'shipment' : 'shipments'} opened` +
                (skipped > 0 ? `; ${skipped} left pending (waiting for an online payment).` : '.'),
            }),
          );
        } catch (caught) {
          dispatch(showToast({ tone: 'warning', message: adminError(caught).message }));
          throw caught;
        }
      },
    });

  const filtered = Object.entries(values).some(
    ([k, v]) => k !== 'status' && v !== DEFAULTS[k as keyof typeof DEFAULTS],
  );

  return (
    <>
      <AdminPageHeader
        title="Orders"
        description="Orders placed online, newest purchase first. Pick one or more statuses; click column headers to sort."
        actions={
          <>
            <button type="button" onClick={askConfirmAll} disabled={pending === 0} className={buttonClass.primary}>
              <CheckCheck size={16} /> Confirm all
              {pending > 0 ? <span className="rounded-full bg-white/25 px-1.5 text-xs">{pending}</span> : null}
            </button>
            <ExportButton
              url="/api/admin/orders/excel"
              fileName="orders.xlsx"
              disabled={data?.totalElements === 0}
              params={{ ...shared, status: statuses, sort: values.sort }}
            />
          </>
        }
      />
      <StatusChips
        label="Order status"
        options={STATUSES.map((status) => ({
          value: status,
          label: ORDER_STATUS[status].label,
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
          placeholder="Order code, customer name, email or phone"
          label="Search orders"
        />
        <MultiSelect
          label="Payment"
          values={shared.paymentMethod}
          onChange={(v) => update({ paymentMethod: joinList(v) })}
          options={(Object.keys(PAYMENT_METHOD) as PaymentMethod[]).map((m) => ({
            value: m,
            label: PAYMENT_METHOD[m],
          }))}
        />
        <MultiSelect
          label="Paid"
          values={shared.paymentStatus}
          onChange={(v) => update({ paymentStatus: joinList(v) })}
          options={(Object.keys(PAYMENT_STATUS) as PaymentStatus[]).map((s) => ({
            value: s,
            label: PAYMENT_STATUS[s],
          }))}
        />
        <DateRange from={values.from} to={values.to} onChange={(range) => update(range)} />
      </Toolbar>
      {data && <ResultCount page={page} size={data.size} total={data.totalElements} noun="orders" />}
      {confirm.dialog}
      <AdminOrdersTable
        orders={data?.content}
        loading={isLoading}
        fetching={isFetching && !isLoading}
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
