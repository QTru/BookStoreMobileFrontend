import { Text, View } from 'react-native';
import { CheckCheck } from 'lucide-react-native';
import Button from '@/components/common/Button/Button';
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS } from '@/features/orders/orderLabels';
import {
  useConfirmAllOrdersMutation,
  useGetAdminOrderCountsQuery,
  useGetAdminOrdersQuery,
} from '@/features/admin/services/adminApi';
import { adminError } from '@/features/admin/adminErrors';
import { useConfirm } from '@/features/admin/hooks/useConfirm';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { useListParams } from '@/features/admin/hooks/useListParams';
import { joinList, splitList } from '@/features/admin/sorting';
import AdminList from '@/features/admin/components/AdminList/AdminList';
import { AdminOrderCard } from '@/features/admin/components/AdminOrdersTable/AdminOrdersTable';
import ListControls, { DateRange, MultiSelect, ResultCount } from '@/features/admin/components/ListControls/ListControls';
import StatusChips from '@/features/admin/components/StatusChips/StatusChips';
import { AdminPageHeader } from '@/features/admin/components/AdminUi/AdminUi';
import ExportButton from '@/features/admin/components/ExportButton/ExportButton';
import { colors } from '@/styles/colors';
import type { OrderStatus, PaymentMethod, PaymentStatus } from '@/types/order.types';

const DEFAULTS = { q: '', status: '', paymentMethod: '', paymentStatus: '', from: '', to: '', sort: '' };
const STATUSES = Object.keys(ORDER_STATUS) as OrderStatus[];
const NO_FILTERS = { q: '', paymentMethod: [], paymentStatus: [], from: '', to: '' };
const SORT_OPTIONS = [
  { key: 'created', label: 'Date placed' },
  { key: 'code', label: 'Order code' },
  { key: 'customer', label: 'Customer' },
  { key: 'items', label: 'Items' },
  { key: 'total', label: 'Total' },
  { key: 'payment', label: 'Payment' },
  { key: 'status', label: 'Status' },
];

/**
 * Online orders, newest purchase first unless sorted. Statuses are chips that can be combined. Orders are not
 * edited, only confirmed: all pending ones here (with a warning), or one by one on the order page.
 */
export default function AdminOrders() {
  const { values, page, update } = useListParams(DEFAULTS);
  const statuses = splitList(values.status) as OrderStatus[];
  const shared = {
    q: values.q,
    paymentMethod: splitList(values.paymentMethod) as PaymentMethod[],
    paymentStatus: splitList(values.paymentStatus) as PaymentStatus[],
    from: values.from,
    to: values.to,
  };
  const { data, isLoading, isFetching, isError, refetch } = useGetAdminOrdersQuery({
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

  // Every pending order, not just the page or filter on screen: say so, and what it does, before doing it.
  const askConfirmAll = () =>
    confirm.ask({
      title: 'Confirm all pending orders?',
      message: (
        <View style={{ gap: 8 }}>
          <Text style={{ fontSize: 14, color: colors.charcoal70 }}>
            All <Text style={{ fontWeight: '700' }}>{pending}</Text> orders awaiting confirmation will be confirmed,
            whatever the filters on this page, and a package (Preparing, no carrier yet) is opened for each.
          </Text>
          <Text style={{ fontSize: 14, color: colors.charcoal70 }}>
            Orders paid online that are still waiting for the payment stay pending. A confirmed order cannot go back to
            pending; its package is then handled on the Shipments page.
          </Text>
        </View>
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

  const filterCount = [shared.paymentMethod.length > 0, shared.paymentStatus.length > 0, !!(values.from || values.to)].filter(
    Boolean,
  ).length;

  return (
    <>
      <AdminList
        data={data?.content}
        keyExtractor={(o) => o.orderCode}
        renderItem={(o) => <AdminOrderCard order={o} />}
        loading={isLoading}
        fetching={isFetching && !isLoading}
        error={isError ? 'The orders could not be loaded.' : null}
        onRetry={() => void refetch()}
        onRefresh={() => refetch()}
        skeletonHeight={110}
        empty={{ title: 'No order matches these filters.' }}
        page={page}
        totalPages={data?.totalPages ?? 1}
        onPageChange={(p) => update({ page: p })}
        header={
          <View style={{ gap: 4 }}>
            <AdminPageHeader
              description="Orders placed online, newest purchase first. Pick one or more statuses."
              actions={
                <>
                  <Button onPress={askConfirmAll} disabled={pending === 0} icon={<CheckCheck size={16} color={colors.white} />}>
                    {pending > 0 ? `Confirm all (${pending})` : 'Confirm all'}
                  </Button>
                  <ExportButton
                    url="/api/admin/orders/excel"
                    fileName="orders.xlsx"
                    disabled={data?.totalElements === 0}
                    params={{ ...shared, status: statuses, sort: values.sort }}
                  />
                </>
              }
            />
            <View style={{ height: 8 }} />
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
            <ListControls
              search={{
                value: values.q,
                onChange: (q) => update({ q }),
                placeholder: 'Code, name, email or phone',
                label: 'Search orders',
              }}
              sort={{ options: SORT_OPTIONS, value: values.sort, onChange: (sort) => update({ sort }) }}
              filterCount={filterCount}
              onClear={() => update({ ...DEFAULTS, status: values.status })}
              filters={
                <>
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
                </>
              }
            />
            {data && <ResultCount page={page} size={data.size} total={data.totalElements} noun="orders" />}
          </View>
        }
      />
      {confirm.dialog}
    </>
  );
}
