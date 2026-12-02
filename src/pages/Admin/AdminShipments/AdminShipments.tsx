import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { PackageOpen, Plus } from 'lucide-react-native';
import { adminError } from '@/features/admin/adminErrors';
import { SHIPMENT_BADGE } from '@/features/admin/adminLabels';
import { AdminCard, AdminPageHeader, DeleteButton, StatusBadge } from '@/features/admin/components/AdminUi/AdminUi';
import AdminList from '@/features/admin/components/AdminList/AdminList';
import ListControls, { FilterSelect, ResultCount } from '@/features/admin/components/ListControls/ListControls';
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
import { joinList, splitList } from '@/features/admin/sorting';
import { formatDateTime } from '@/features/orders/orderLabels';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { colors } from '@/styles/colors';
import type { AdminShipment } from '@/types/admin.types';
import type { ShipmentStatus } from '@/types/order.types';

const DEFAULTS = { q: '', status: '', carrier: '', sort: '' };
const STATUSES = Object.keys(SHIPMENT_BADGE) as ShipmentStatus[];
const SORTS = [
  { key: 'id', label: 'ID' },
  { key: 'order', label: 'Order' },
  { key: 'customer', label: 'Customer' },
  { key: 'status', label: 'Status' },
  { key: 'carrier', label: 'Carrier' },
  { key: 'created', label: 'Created' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

/**
 * The packages of online orders, newest first unless sorted. Confirming an order opens its package; here the admin
 * picks the carrier, ships it and marks it delivered (Preparing, Shipped, Delivered: forward only).
 */
export default function AdminShipments() {
  const dispatch = useAppDispatch();
  const { values, page, update } = useListParams(DEFAULTS);
  const statuses = splitList(values.status) as ShipmentStatus[];
  const shared = { q: values.q, carrier: values.carrier };
  const { data, isLoading, isFetching, error, refetch } = useGetAdminShipmentsQuery({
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

  const askDelete = (s: AdminShipment) =>
    confirm.ask({
      title: 'Delete shipment?',
      message: (
        <Text style={{ fontSize: 14, color: colors.charcoal70 }}>
          Shipment <Text style={{ fontWeight: '700' }}>#{s.id}</Text> of order{' '}
          <Text style={{ fontWeight: '700' }}>{s.orderCode}</Text> will be deleted. Its items go back to waiting for a
          package.
        </Text>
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

  const filterCount = (values.carrier ? 1 : 0);

  const renderItem = (s: AdminShipment) => (
    <AdminCard onPress={() => setOpenId(s.id)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ fontSize: 15, fontWeight: '700', color: colors.forest }}>#{s.id}</Text>
        <StatusBadge {...SHIPMENT_BADGE[s.status]} />
        <View style={{ flex: 1 }} />
        <DeleteButton
          compact
          deletable={s.deletable}
          reasons={['Only a package that is still being prepared can be deleted']}
          label={`Delete shipment ${s.id}`}
          onDelete={() => askDelete(s)}
        />
      </View>
      <Pressable onPress={() => router.push(`/admin/orders/${s.orderCode}`)} accessibilityRole="link" hitSlop={6} style={{ alignSelf: 'flex-start' }}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal, textDecorationLine: 'underline' }}>{s.orderCode}</Text>
      </Pressable>
      <Text style={{ fontSize: 14, color: colors.charcoal }}>
        {s.customerName}
        {s.province ? <Text style={{ color: colors.charcoal60 }}> · {s.province}</Text> : null}
      </Text>
      <Text style={{ fontSize: 13, color: colors.charcoal60 }}>
        {s.totalQuantity} {s.totalQuantity === 1 ? 'copy' : 'copies'} · {s.itemCount} {s.itemCount === 1 ? 'line' : 'lines'}
      </Text>
      {s.carrier ? (
        <Text style={{ fontSize: 13, color: colors.charcoal70 }}>
          {s.carrier}
          {s.trackingCode ? ` · ${s.trackingCode}` : ''}
        </Text>
      ) : (
        <Text style={{ fontSize: 13, color: colors.charcoal50 }}>Carrier not chosen</Text>
      )}
      <Text style={{ fontSize: 12, color: colors.charcoal60 }}>
        Created {formatDateTime(s.createdAt)}
        {s.shippedAt ? ` · Shipped ${formatDateTime(s.shippedAt)}` : ''}
        {s.deliveredAt ? ` · Delivered ${formatDateTime(s.deliveredAt)}` : ''}
      </Text>
    </AdminCard>
  );

  return (
    <>
      <AdminList
        data={data?.content}
        keyExtractor={(s) => s.id}
        renderItem={renderItem}
        loading={isLoading}
        fetching={isFetching && !isLoading}
        error={error ? adminError(error).message : null}
        onRetry={() => void refetch()}
        onRefresh={() => refetch()}
        page={page}
        totalPages={data?.totalPages}
        onPageChange={(p) => update({ page: p })}
        empty={{ title: 'No shipment matches these filters.', icon: PackageOpen }}
        fab={{ label: 'Add shipment', onPress: () => setAdding(true), icon: <Plus size={18} color={colors.paper} /> }}
        header={
          <View style={{ gap: 4 }}>
            <AdminPageHeader description="Packages of online orders. Confirming an order opens one; choose its carrier, ship it, then mark it delivered." />
            <View style={{ height: 8 }} />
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
            <ListControls
              search={{
                value: values.q,
                onChange: (q) => update({ q }),
                placeholder: 'Order code, customer, carrier or tracking code',
                label: 'Search shipments',
              }}
              sort={{ options: SORTS, value: values.sort, onChange: (sort) => update({ sort }) }}
              filterCount={filterCount}
              onClear={() => update({ ...DEFAULTS, status: values.status })}
              filters={
                <FilterSelect
                  label="Carrier"
                  value={values.carrier}
                  onChange={(carrier) => update({ carrier })}
                  options={[{ value: '', label: 'All' }, ...carriers.map((c) => ({ value: c, label: c }))]}
                />
              }
            />
            {data && <ResultCount page={page} size={data.size} total={data.totalElements} noun="shipments" />}
          </View>
        }
      />
      <ShipmentDialog shipmentId={openId} onClose={() => setOpenId(null)} />
      <ShipmentCreateDialog open={adding} onClose={() => setAdding(false)} onCreated={setOpenId} />
      {confirm.dialog}
    </>
  );
}
