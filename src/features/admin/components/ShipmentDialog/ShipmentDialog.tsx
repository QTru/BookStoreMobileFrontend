import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Check, PackageCheck, Truck } from 'lucide-react-native';
import Button from '@/components/common/Button/Button';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import FormField from '@/components/common/FormField/FormField';
import Modal from '@/components/common/Modal/Modal';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import { adminError, routeFieldError } from '@/features/admin/adminErrors';
import { SHIPMENT_BADGE } from '@/features/admin/adminLabels';
import { StatusBadge } from '@/features/admin/components/AdminUi/AdminUi';
import {
  useChangeShipmentStatusMutation,
  useGetAdminShipmentQuery,
  useGetShipmentCarriersQuery,
  useUpdateShipmentMutation,
} from '@/features/admin/services/adminApi';
import { formatDateTime } from '@/features/orders/orderLabels';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { colors } from '@/styles/colors';
import type { AdminShipmentDetail } from '@/types/admin.types';
import type { ShipmentStatus } from '@/types/order.types';

const FIELDS = ['carrier', 'trackingCode'] as const;
const STEPS: ShipmentStatus[] = ['PREPARING', 'SHIPPED', 'DELIVERED'];

/**
 * One package: where it goes, what is in it, its carrier and tracking code, and the next step. The carrier is
 * picked from the ones already used or typed as a new one. A package only goes forward (Preparing, Shipped,
 * Delivered); once delivered it is read only.
 */
export default function ShipmentDialog({ shipmentId, onClose }: { shipmentId: number | null; onClose: () => void }) {
  const open = shipmentId !== null;
  return (
    <Modal open={open} title={open ? `Shipment #${shipmentId}` : ''} onClose={onClose} variant="sheet">
      {open && <ShipmentBody key={shipmentId} id={shipmentId} onClose={onClose} />}
    </Modal>
  );
}

function ShipmentBody({ id, onClose }: { id: number; onClose: () => void }) {
  const { data, isLoading, error } = useGetAdminShipmentQuery(id);
  if (isLoading) return <Skeleton height={224} radius={8} />;
  if (error || !data) return <ErrorBanner message="Could not load this shipment." />;
  return <ShipmentForm detail={data} onClose={onClose} />;
}

function Label({ children }: { children: string }) {
  return <Text style={{ fontSize: 12, fontWeight: '600', color: colors.charcoal60 }}>{children}</Text>;
}

function ShipmentForm({ detail, onClose }: { detail: AdminShipmentDetail; onClose: () => void }) {
  const dispatch = useAppDispatch();
  const { shipment } = detail;
  const { data: carriers = [] } = useGetShipmentCarriersQuery();
  const [save, { isLoading: saving }] = useUpdateShipmentMutation();
  const [move, { isLoading: moving }] = useChangeShipmentStatusMutation();
  const [carrier, setCarrier] = useState(shipment.carrier ?? '');
  const [trackingCode, setTrackingCode] = useState(shipment.trackingCode ?? '');
  const [errors, setErrors] = useState<Partial<Record<(typeof FIELDS)[number], string | null>>>({});
  const [banner, setBanner] = useState<string | null>(null);

  const locked = shipment.status === 'DELIVERED';
  const busy = saving || moving;
  const typed = carrier.trim().replace(/\s+/g, ' ');
  // Existing carriers that match what is typed (all of them while the field is empty).
  const suggestions = carriers.filter((c) => c.toLowerCase().includes(typed.toLowerCase()));
  const isNewCarrier = typed !== '' && !carriers.some((c) => c.toLowerCase() === typed.toLowerCase());

  const fail = (caught: unknown) =>
    setBanner(routeFieldError(adminError(caught), FIELDS, (f, m) => setErrors((e) => ({ ...e, [f]: m }))));

  const submit = async () => {
    setErrors({});
    setBanner(null);
    if (shipment.status === 'SHIPPED' && (!typed || !trackingCode.trim())) {
      setErrors({
        carrier: typed ? null : 'A package on its way needs a carrier',
        trackingCode: trackingCode.trim() ? null : 'A package on its way needs a tracking code',
      });
      return;
    }
    try {
      await save({ id: shipment.id, carrier: typed, trackingCode: trackingCode.trim() }).unwrap();
      dispatch(showToast({ message: 'Shipment saved.' }));
    } catch (caught) {
      fail(caught);
    }
  };

  const advance = async (status: ShipmentStatus) => {
    setErrors({});
    setBanner(null);
    if (status === 'SHIPPED' && (!typed || !trackingCode.trim())) {
      setErrors({
        carrier: typed ? null : 'Choose a carrier before shipping',
        trackingCode: trackingCode.trim() ? null : 'Enter the tracking code before shipping',
      });
      return;
    }
    try {
      await move({
        id: shipment.id,
        status,
        ...(status === 'SHIPPED' ? { carrier: typed, trackingCode: trackingCode.trim() } : {}),
      }).unwrap();
      dispatch(
        showToast({
          message: status === 'SHIPPED' ? 'The package is on its way.' : 'The package was marked as delivered.',
        }),
      );
      if (status === 'DELIVERED') onClose();
    } catch (caught) {
      fail(caught);
    }
  };

  const openOrder = () => {
    onClose();
    router.push(`/admin/orders/${shipment.orderCode}`);
  };

  return (
    <View style={{ gap: 16 }}>
      {banner && <ErrorBanner message={banner} />}

      <View accessibilityLabel="Progress" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {STEPS.map((step, i) => {
          const reached = STEPS.indexOf(shipment.status) >= i;
          return (
            <View key={step} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: reached ? colors.forest : colors.charcoal10,
                }}
              >
                {reached ? (
                  <Check size={14} color={colors.paper} />
                ) : (
                  <Text style={{ fontSize: 12, fontWeight: '600', color: colors.charcoal50 }}>{i + 1}</Text>
                )}
              </View>
              <Text
                numberOfLines={1}
                style={{ fontSize: 12, fontWeight: '600', color: reached ? colors.forest : colors.charcoal50 }}
              >
                {SHIPMENT_BADGE[step].label}
              </Text>
              {i < STEPS.length - 1 && <View style={{ flex: 1, height: 1, backgroundColor: colors.charcoal20 }} />}
            </View>
          );
        })}
      </View>

      <View style={{ gap: 10, borderRadius: 8, backgroundColor: colors.charcoal10, padding: 12 }}>
        <View style={{ gap: 2 }}>
          <Label>Order</Label>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable onPress={openOrder} accessibilityRole="link" hitSlop={8}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: colors.forest, textDecorationLine: 'underline' }}>
                {shipment.orderCode}
              </Text>
            </Pressable>
            <StatusBadge {...SHIPMENT_BADGE[shipment.status]} />
          </View>
        </View>
        <View style={{ gap: 2 }}>
          <Label>Created</Label>
          <Text style={{ fontSize: 14, color: colors.charcoal }}>{formatDateTime(shipment.createdAt)}</Text>
        </View>
        {shipment.shippedAt && (
          <View style={{ gap: 2 }}>
            <Label>Shipped</Label>
            <Text style={{ fontSize: 14, color: colors.charcoal }}>{formatDateTime(shipment.shippedAt)}</Text>
          </View>
        )}
        {shipment.deliveredAt && (
          <View style={{ gap: 2 }}>
            <Label>Delivered</Label>
            <Text style={{ fontSize: 14, color: colors.charcoal }}>{formatDateTime(shipment.deliveredAt)}</Text>
          </View>
        )}
        <View style={{ gap: 2 }}>
          <Label>Deliver to</Label>
          <Text style={{ fontSize: 14, fontWeight: '700', color: colors.charcoal }}>
            {detail.recipientName ?? shipment.customerName}
          </Text>
          {detail.recipientPhone ? <Text style={{ fontSize: 14, color: colors.charcoal }}>{detail.recipientPhone}</Text> : null}
          <Text style={{ fontSize: 14, color: colors.charcoal70 }}>{detail.address || 'No address'}</Text>
          <Text selectable style={{ fontSize: 12, color: colors.charcoal60 }}>
            {detail.customerEmail}
          </Text>
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Text accessibilityRole="header" style={{ fontSize: 14, fontWeight: '700', color: colors.charcoal }}>
          Items ({shipment.itemCount} {shipment.itemCount === 1 ? 'line' : 'lines'}, {shipment.totalQuantity}{' '}
          {shipment.totalQuantity === 1 ? 'copy' : 'copies'})
        </Text>
        <View style={{ borderRadius: 8, borderWidth: 1, borderColor: colors.charcoal10 }}>
          {detail.items.map((item, i) => (
            <View
              key={item.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: colors.charcoal10,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text numberOfLines={2} style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>
                  {item.productTitle}
                </Text>
                <Text style={{ fontSize: 12, color: colors.charcoal60 }}>{item.sku}</Text>
              </View>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>× {item.quantity}</Text>
            </View>
          ))}
          {detail.items.length === 0 && (
            <Text style={{ padding: 12, fontSize: 14, color: colors.charcoal60 }}>No items yet.</Text>
          )}
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <FormField
          label="Carrier"
          value={carrier}
          error={errors.carrier}
          onChangeText={(v) => {
            setCarrier(v);
            setErrors((x) => ({ ...x, carrier: null }));
          }}
          maxLength={50}
          editable={!locked}
          autoComplete="off"
          autoCapitalize="words"
          placeholder="Pick one below or type a new carrier"
          hint={isNewCarrier ? `"${typed}" is new and will be added to the carriers.` : undefined}
        />
        {!locked && suggestions.length > 0 && (
          <View accessibilityLabel="Existing carriers" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {suggestions.map((c) => {
              const active = c.toLowerCase() === typed.toLowerCase();
              return (
                <Pressable
                  key={c}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    setCarrier(c);
                    setErrors((x) => ({ ...x, carrier: null }));
                  }}
                  style={{
                    borderRadius: 999,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    backgroundColor: active ? colors.forest : colors.white,
                    borderWidth: 1,
                    borderColor: active ? colors.forest : colors.charcoal20,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '600', color: active ? colors.paper : colors.charcoal70 }}>{c}</Text>
                </Pressable>
              );
            })}
          </View>
        )}
        <FormField
          label="Tracking code"
          value={trackingCode}
          error={errors.trackingCode}
          onChangeText={(v) => {
            setTrackingCode(v);
            setErrors((x) => ({ ...x, trackingCode: null }));
          }}
          maxLength={60}
          editable={!locked}
          autoComplete="off"
          autoCapitalize="characters"
        />
      </View>

      {shipment.status === 'PREPARING' && (
        <Text style={{ fontSize: 12, color: colors.charcoal60 }}>
          Shipping takes the copies out of stock and cannot be undone. A carrier and a tracking code are required. Save
          keeps what you typed without shipping yet.
        </Text>
      )}
      {shipment.status === 'SHIPPED' && (
        <Text style={{ fontSize: 12, color: colors.charcoal60 }}>
          Marking it delivered completes the order once all its packages are delivered; a cash on delivery order is then
          marked paid.
        </Text>
      )}

      <View style={{ gap: 8 }}>
        {shipment.status === 'PREPARING' && (
          <Button
            fullWidth
            disabled={busy || shipment.itemCount === 0}
            loading={moving}
            onPress={() => void advance('SHIPPED')}
            icon={<Truck size={16} color={colors.paper} />}
          >
            Mark as shipped
          </Button>
        )}
        {shipment.status === 'SHIPPED' && (
          <Button
            fullWidth
            disabled={busy}
            loading={moving}
            onPress={() => void advance('DELIVERED')}
            icon={<PackageCheck size={16} color={colors.paper} />}
          >
            Mark as delivered
          </Button>
        )}
        {!locked && (
          <Button fullWidth variant="outline" disabled={busy} loading={saving} onPress={() => void submit()}>
            Save
          </Button>
        )}
        <Button fullWidth variant="ghost" onPress={onClose}>
          {locked ? 'Close' : 'Cancel'}
        </Button>
      </View>
    </View>
  );
}
