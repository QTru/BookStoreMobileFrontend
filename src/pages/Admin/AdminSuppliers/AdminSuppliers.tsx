import { useState } from 'react';
import { Pressable } from 'react-native';
import { router } from 'expo-router';
import { Building2, Pencil, Plus } from 'lucide-react-native';
import { Text, XStack, YStack } from 'tamagui';
import StaleBanner from '@/components/common/StaleBanner/StaleBanner';
import { ADMIN_POLL_MS } from '@/config/env';
import { adminError } from '@/features/admin/adminErrors';
import { SUPPLIER_STATUS, SUPPLIER_TYPE, USAGE_OPTIONS } from '@/features/admin/adminLabels';
import { AdminCard, DeleteButton, StatusBadge } from '@/features/admin/components/AdminUi/AdminUi';
import AdminList from '@/features/admin/components/AdminList/AdminList';
import ListControls, {
  FilterSelect,
  MultiSelect,
  ResultCount,
} from '@/features/admin/components/ListControls/ListControls';
import SupplierDialog from '@/features/admin/components/SupplierForm/SupplierForm';
import { useConfirm } from '@/features/admin/hooks/useConfirm';
import { useListParams } from '@/features/admin/hooks/useListParams';
import { usePolling } from '@/hooks/usePolling';
import { useDeleteSupplierMutation, useGetAdminSuppliersQuery } from '@/features/admin/services/adminApi';
import { joinList, splitList } from '@/features/admin/sorting';
import { formatDate } from '@/features/orders/orderLabels';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { colors } from '@/styles/colors';
import type { AdminSupplier, SupplierStatus, SupplierType, Usage } from '@/types/admin.types';

const DEFAULTS = { q: '', type: '', status: '', usage: '', sort: '' };

const SORTS = [
  { key: 'name', label: 'Name' },
  { key: 'type', label: 'Type' },
  { key: 'status', label: 'Status' },
  { key: 'receipts', label: 'Receipts' },
  { key: 'lastReceipt', label: 'Last receipt' },
];

const TYPE_OPTIONS = (Object.keys(SUPPLIER_TYPE) as SupplierType[]).map((t) => ({ value: t, label: SUPPLIER_TYPE[t] }));
const STATUS_OPTIONS = (Object.keys(SUPPLIER_STATUS) as SupplierStatus[]).map((s) => ({
  value: s,
  label: SUPPLIER_STATUS[s].label,
}));

/** The companies stock is bought from, A to Z unless sorted. */
export default function AdminSuppliers() {
  const dispatch = useAppDispatch();
  const { values, page, update } = useListParams(DEFAULTS);
  const { data, isLoading, isFetching, isError, error, refetch } = useGetAdminSuppliersQuery({
    q: values.q,
    type: splitList(values.type) as SupplierType[],
    status: splitList(values.status) as SupplierStatus[],
    usage: values.usage as Usage,
    sort: values.sort,
    page: page - 1,
  }, usePolling(ADMIN_POLL_MS));
  const [deleteSupplier] = useDeleteSupplierMutation();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<AdminSupplier | 'new' | null>(null);

  const askDelete = (s: AdminSupplier) =>
    confirm.ask({
      title: 'Delete supplier?',
      message: `${s.name} will be deleted. This cannot be undone.`,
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

  const filterCount = [values.type, values.status, values.usage].filter(Boolean).length;

  return (
    <>
      <AdminList
        data={data?.content}
        keyExtractor={(s) => s.id}
        loading={isLoading}
        fetching={isFetching && !isLoading}
        error={error && data === undefined ? adminError(error).message : null}
        onRetry={() => void refetch()}
        onRefresh={() => refetch()}
        page={page}
        totalPages={data?.totalPages}
        onPageChange={(p) => update({ page: p })}
        fab={{ label: 'Add supplier', onPress: () => setEditing('new'), icon: <Plus size={18} color={colors.white} /> }}
        empty={{ title: 'No supplier matches these filters.', icon: Building2 }}
        header={
          <YStack gap={4}>
            <StaleBanner show={isError && data !== undefined} onRetry={() => void refetch()} />
            <Text fontSize={13} color="charcoal60" mb={8}>
              Where stock is bought from. A supplier with stock receipts cannot be deleted: set it to inactive instead.
              Edits also show on its past receipts.
            </Text>
            <ListControls
              search={{ value: values.q, onChange: (q) => update({ q }), placeholder: 'Name, tax code, contact...', label: 'Search suppliers' }}
              sort={{ options: SORTS, value: values.sort, onChange: (sort) => update({ sort }) }}
              filterCount={filterCount}
              onClear={() => update(DEFAULTS)}
              filters={
                <>
                  <MultiSelect
                    label="Type"
                    values={splitList(values.type)}
                    onChange={(v) => update({ type: joinList(v) })}
                    options={TYPE_OPTIONS}
                  />
                  <MultiSelect
                    label="Status"
                    values={splitList(values.status)}
                    onChange={(v) => update({ status: joinList(v) })}
                    options={STATUS_OPTIONS}
                  />
                  <FilterSelect
                    label="Delete"
                    value={values.usage}
                    onChange={(usage) => update({ usage })}
                    options={USAGE_OPTIONS}
                  />
                </>
              }
            />
            {data && <ResultCount page={page} size={data.size} total={data.totalElements} noun="suppliers" />}
          </YStack>
        }
        renderItem={(s) => (
          <AdminCard onPress={() => setEditing(s)}>
            <XStack items="center" gap={8}>
              <Text flex={1} fontSize={15} fontWeight="700" color="charcoal" text="left">
                {s.name}
              </Text>
              <StatusBadge {...SUPPLIER_STATUS[s.status]} />
            </XStack>
            <Text fontSize={12} color="charcoal60" text="left">
              {SUPPLIER_TYPE[s.type]}
              {s.taxCode ? ` · Tax code ${s.taxCode}` : ''}
            </Text>
            {(s.contactName || s.phone || s.email) && (
              <Text fontSize={13} color="charcoal70" text="left">
                {[s.contactName, s.phone, s.email].filter(Boolean).join(' · ')}
              </Text>
            )}
            <XStack items="center" flexWrap="wrap" gap={12} mt={4}>
              {s.receiptCount > 0 ? (
                <Pressable
                  onPress={() => router.push(`/admin/stock-receipts?supplierId=${s.id}`)}
                  accessibilityRole="link"
                  hitSlop={6}
                >
                  <Text fontSize={13} fontWeight="600" color="forest">
                    {s.receiptCount} {s.receiptCount === 1 ? 'receipt' : 'receipts'}
                  </Text>
                </Pressable>
              ) : (
                <Text fontSize={13} color="charcoal50">
                  No receipts
                </Text>
              )}
              {s.draftCount > 0 && (
                <Text fontSize={12} color="amber700">
                  {s.draftCount} draft
                </Text>
              )}
              <Text fontSize={12} color="charcoal60">
                Last receipt: {s.lastReceiptAt ? formatDate(s.lastReceiptAt) : 'none'}
              </Text>
            </XStack>
            <XStack items="center" justify="flex-end" gap={4}>
              <Pressable
                onPress={() => setEditing(s)}
                accessibilityRole="button"
                accessibilityLabel={`Edit ${s.name}`}
                hitSlop={8}
                style={{ padding: 6 }}
              >
                <Pencil size={18} color={colors.charcoal70} />
              </Pressable>
              <DeleteButton
                compact
                deletable={s.deletable}
                reasons={s.blockedReasons}
                label={`Delete ${s.name}`}
                onDelete={() => askDelete(s)}
              />
            </XStack>
            {!s.deletable && s.blockedReasons.length > 0 && (
              <Text fontSize={12} color="charcoal50" text="left">
                Cannot delete: {s.blockedReasons.join('; ')}.
              </Text>
            )}
          </AdminCard>
        )}
      />
      <SupplierDialog
        open={editing !== null}
        supplier={editing === 'new' ? null : editing}
        onClose={() => setEditing(null)}
      />
      {confirm.dialog}
    </>
  );
}
