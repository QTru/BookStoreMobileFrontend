import { router } from 'expo-router';
import { PackageSearch, Plus } from 'lucide-react-native';
import { Text, View, XStack, YStack } from 'tamagui';
import StaleBanner from '@/components/common/StaleBanner/StaleBanner';
import { ADMIN_POLL_MS } from '@/config/env';
import { adminError } from '@/features/admin/adminErrors';
import { PURCHASE_TYPE, RECEIPT_STATUS } from '@/features/admin/adminLabels';
import AdminList from '@/features/admin/components/AdminList/AdminList';
import { AdminCard, AdminPageHeader, StatusBadge } from '@/features/admin/components/AdminUi/AdminUi';
import ListControls, { DateRange, FilterSelect, ResultCount } from '@/features/admin/components/ListControls/ListControls';
import StatusChips from '@/features/admin/components/StatusChips/StatusChips';
import { useListParams } from '@/features/admin/hooks/useListParams';
import { useGetAdminReceiptsQuery, useGetReceiptLookupsQuery } from '@/features/admin/services/adminApi';
import { joinList, splitList } from '@/features/admin/sorting';
import { formatDateTime } from '@/features/orders/orderLabels';
import { usePolling } from '@/hooks/usePolling';
import { colors } from '@/styles/colors';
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
const SORTS = [
  { key: 'code', label: 'Receipt' },
  { key: 'supplier', label: 'Supplier' },
  { key: 'status', label: 'Status' },
  { key: 'quantity', label: 'Copies' },
  { key: 'total', label: 'Value' },
  { key: 'created', label: 'Created' },
  { key: 'imported', label: 'Received' },
];

/** Goods receipts (stock coming in from suppliers), newest first unless sorted. */
export default function AdminStockReceipts() {
  const { values, page, update } = useListParams(DEFAULTS);
  const statuses = splitList(values.status) as ReceiptStatus[];
  const { data, isLoading, isFetching, isError, error, refetch } = useGetAdminReceiptsQuery(
    {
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
    },
    usePolling(ADMIN_POLL_MS),
  );
  const { data: lookups } = useGetReceiptLookupsQuery();

  const filterCount =
    Object.entries(values).filter(
      ([k, v]) => !['status', 'q', 'sort', 'dateBy'].includes(k) && v !== DEFAULTS[k as keyof typeof DEFAULTS],
    ).length + (values.dateBy !== DEFAULTS.dateBy ? 1 : 0);

  const renderItem = (r: StockReceiptRow) => (
    <AdminCard onPress={() => router.push(`/admin/stock-receipts/${r.id}`)}>
      <XStack items="center" gap={8}>
        <Text fontSize={15} fontWeight="700" color="forest">
          {r.code}
        </Text>
        <StatusBadge {...RECEIPT_STATUS[r.status]} />
      </XStack>
      <Text fontSize={14} color="charcoal" text="left">
        {r.supplierName}{' '}
        <Text fontSize={12} color="charcoal50">
          · {PURCHASE_TYPE[r.purchaseType]}
        </Text>
      </Text>
      <XStack justify="space-between" gap={8}>
        <Text shrink={1} fontSize={13} color="charcoal60" text="left">
          {r.quantity.toLocaleString()} {r.quantity === 1 ? 'copy' : 'copies'} · {r.lineCount}{' '}
          {r.lineCount === 1 ? 'edition' : 'editions'}
        </Text>
        <Text fontSize={14} fontWeight="700" color="charcoal">
          {formatCurrencyExact(r.totalCost)}
        </Text>
      </XStack>
      <Text fontSize={12} color="charcoal60" text="left">
        Created {formatDateTime(r.createdAt)}
        {r.importedAt ? ` · Received ${formatDateTime(r.importedAt)}${r.importedBy ? ` by ${r.importedBy}` : ''}` : ''}
      </Text>
    </AdminCard>
  );

  return (
    <AdminList
      data={data?.content}
      keyExtractor={(r) => r.id}
      renderItem={renderItem}
      loading={isLoading}
      fetching={isFetching && !isLoading}
      error={error && data === undefined ? `The receipts could not be loaded. ${adminError(error).message}` : null}
      onRetry={() => void refetch()}
      onRefresh={() => refetch()}
      page={page}
      totalPages={data?.totalPages}
      onPageChange={(p) => update({ page: p })}
      empty={{ title: 'No receipt matches these filters.', icon: PackageSearch }}
      fab={{
        label: 'New receipt',
        onPress: () => router.push('/admin/stock-receipts/new'),
        icon: <Plus size={18} color={colors.paper} />,
      }}
      header={
        <YStack gap={4}>
          <StaleBanner show={isError && data !== undefined} onRetry={() => void refetch()} />
          <AdminPageHeader description="Copies received from suppliers. Confirming a receipt adds its copies to stock; only drafts can be changed." />
          <View h={8} />
          <StatusChips
            label="Receipt status"
            options={STATUSES.map((status) => ({ value: status, label: RECEIPT_STATUS[status].label }))}
            selected={statuses}
            onChange={(next) => update({ status: joinList(next) })}
          />
          <ListControls
            search={{
              value: values.q,
              onChange: (q) => update({ q }),
              placeholder: 'Receipt code, supplier, book or SKU',
              label: 'Search receipts',
            }}
            sort={{ options: SORTS, value: values.sort, onChange: (sort) => update({ sort }) }}
            filterCount={filterCount}
            onClear={() => update({ ...DEFAULTS, status: values.status })}
            filters={
              <>
                <FilterSelect
                  label="Supplier"
                  value={values.supplierId}
                  onChange={(supplierId) => update({ supplierId })}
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
              </>
            }
          />
          {data && <ResultCount page={page} size={data.size} total={data.totalElements} noun="receipts" />}
        </YStack>
      }
    />
  );
}
