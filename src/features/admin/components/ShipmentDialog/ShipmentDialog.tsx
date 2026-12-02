import { useState, type SubmitEvent } from 'react';
import { Link } from 'react-router-dom';
import { Check, Loader2, PackageCheck, Truck } from 'lucide-react';
import FormField from '@/components/common/FormField/FormField';
import Modal from '@/components/common/Modal/Modal';
import { adminError, routeFieldError } from '@/features/admin/adminErrors';
import { SHIPMENT_BADGE } from '@/features/admin/adminLabels';
import { buttonClass } from '@/features/admin/adminStyles';
import { Badge } from '@/features/admin/components/AdminUi/AdminUi';
import {
  useChangeShipmentStatusMutation,
  useGetAdminShipmentQuery,
  useGetShipmentCarriersQuery,
  useUpdateShipmentMutation,
} from '@/features/admin/services/adminApi';
import { formatDateTime } from '@/features/orders/orderLabels';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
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
    <Modal open={open} title={open ? `Shipment #${shipmentId}` : ''} onClose={onClose} size="max-w-2xl">
      {open && <ShipmentBody key={shipmentId} id={shipmentId} onClose={onClose} />}
    </Modal>
  );
}

function ShipmentBody({ id, onClose }: { id: number; onClose: () => void }) {
  const { data, isLoading, error } = useGetAdminShipmentQuery(id);
  if (isLoading) return <div className="h-56 animate-pulse rounded-lg bg-charcoal/10" />;
  if (error || !data)
    return (
      <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
        Could not load this shipment.
      </p>
    );
  return <ShipmentForm detail={data} onClose={onClose} />;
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

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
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

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="space-y-5">
      {banner && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          {banner}
        </p>
      )}

      <ol className="flex items-center gap-2 text-xs font-semibold" aria-label="Progress">
        {STEPS.map((step, i) => {
          const reached = STEPS.indexOf(shipment.status) >= i;
          return (
            <li key={step} className="flex flex-1 items-center gap-2">
              <span
                className={`flex size-6 shrink-0 items-center justify-center rounded-full ${
                  reached ? 'bg-forest text-paper' : 'bg-charcoal/10 text-charcoal/50'
                }`}
              >
                {reached ? <Check size={14} /> : i + 1}
              </span>
              <span className={reached ? 'text-forest' : 'text-charcoal/50'}>{SHIPMENT_BADGE[step].label}</span>
              {i < STEPS.length - 1 && <span className="h-px flex-1 bg-charcoal/15" aria-hidden="true" />}
            </li>
          );
        })}
      </ol>

      <div className="grid gap-4 rounded-lg bg-charcoal/5 p-3 text-sm sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold text-charcoal/60">Order</p>
          <Link to={`/admin/orders/${shipment.orderCode}`} className="font-semibold text-forest hover:underline">
            {shipment.orderCode}
          </Link>{' '}
          <Badge label={SHIPMENT_BADGE[shipment.status].label} className={SHIPMENT_BADGE[shipment.status].badge} />
          <p className="mt-2 text-xs font-semibold text-charcoal/60">Created</p>
          <p>{formatDateTime(shipment.createdAt)}</p>
          {shipment.shippedAt && (
            <>
              <p className="mt-2 text-xs font-semibold text-charcoal/60">Shipped</p>
              <p>{formatDateTime(shipment.shippedAt)}</p>
            </>
          )}
          {shipment.deliveredAt && (
            <>
              <p className="mt-2 text-xs font-semibold text-charcoal/60">Delivered</p>
              <p>{formatDateTime(shipment.deliveredAt)}</p>
            </>
          )}
        </div>
        <div>
          <p className="text-xs font-semibold text-charcoal/60">Deliver to</p>
          <p className="font-semibold">{detail.recipientName ?? shipment.customerName}</p>
          {detail.recipientPhone && <p>{detail.recipientPhone}</p>}
          <p className="text-charcoal/70">{detail.address || 'No address'}</p>
          <p className="mt-1 break-all text-xs text-charcoal/60">{detail.customerEmail}</p>
        </div>
      </div>

      <section aria-label="Items in this package">
        <h3 className="mb-2 text-sm font-semibold">
          Items ({shipment.itemCount} {shipment.itemCount === 1 ? 'line' : 'lines'}, {shipment.totalQuantity}{' '}
          {shipment.totalQuantity === 1 ? 'copy' : 'copies'})
        </h3>
        <ul className="divide-y divide-charcoal/10 rounded-lg ring-1 ring-charcoal/10">
          {detail.items.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
              <span className="min-w-0">
                <span className="block truncate font-semibold">{item.productTitle}</span>
                <span className="text-xs text-charcoal/60">{item.sku}</span>
              </span>
              <span className="shrink-0 font-semibold">× {item.quantity}</span>
            </li>
          ))}
          {detail.items.length === 0 && <li className="px-3 py-2 text-sm text-charcoal/60">No items yet.</li>}
        </ul>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <FormField
            label="Carrier"
            value={carrier}
            error={errors.carrier}
            onChange={(e) => {
              setCarrier(e.target.value);
              setErrors((x) => ({ ...x, carrier: null }));
            }}
            maxLength={50}
            disabled={locked}
            autoComplete="off"
            placeholder="Pick one below or type a new carrier"
            hint={isNewCarrier ? `"${typed}" is new and will be added to the carriers.` : undefined}
          />
          {!locked && suggestions.length > 0 && (
            <div role="group" aria-label="Existing carriers" className="mt-2 flex flex-wrap gap-1.5">
              {suggestions.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={c.toLowerCase() === typed.toLowerCase()}
                  onClick={() => {
                    setCarrier(c);
                    setErrors((x) => ({ ...x, carrier: null }));
                  }}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    c.toLowerCase() === typed.toLowerCase()
                      ? 'bg-forest text-paper'
                      : 'bg-white text-charcoal/70 ring-1 ring-charcoal/15 hover:bg-forest/5'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>
        <FormField
          label="Tracking code"
          value={trackingCode}
          error={errors.trackingCode}
          onChange={(e) => {
            setTrackingCode(e.target.value);
            setErrors((x) => ({ ...x, trackingCode: null }));
          }}
          maxLength={60}
          disabled={locked}
          autoComplete="off"
        />
      </div>

      {shipment.status === 'PREPARING' && (
        <p className="text-xs text-charcoal/60">
          Shipping takes the copies out of stock and cannot be undone. A carrier and a tracking code are required. Save
          keeps what you typed without shipping yet.
        </p>
      )}
      {shipment.status === 'SHIPPED' && (
        <p className="text-xs text-charcoal/60">
          Marking it delivered completes the order once all its packages are delivered; a cash on delivery order is then
          marked paid.
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} className={buttonClass.secondary}>
          {locked ? 'Close' : 'Cancel'}
        </button>
        {!locked && (
          <button type="submit" disabled={busy} className={buttonClass.secondary}>
            {saving && <Loader2 size={16} className="animate-spin" />}
            Save
          </button>
        )}
        {shipment.status === 'PREPARING' && (
          <button
            type="button"
            disabled={busy || shipment.itemCount === 0}
            onClick={() => void advance('SHIPPED')}
            className={buttonClass.primary}
          >
            {moving ? <Loader2 size={16} className="animate-spin" /> : <Truck size={16} />}
            Mark as shipped
          </button>
        )}
        {shipment.status === 'SHIPPED' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void advance('DELIVERED')}
            className={buttonClass.primary}
          >
            {moving ? <Loader2 size={16} className="animate-spin" /> : <PackageCheck size={16} />}
            Mark as delivered
          </button>
        )}
      </div>
    </form>
  );
}
