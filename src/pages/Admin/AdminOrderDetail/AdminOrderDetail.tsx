import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCheck, Loader2, Mail, PackageCheck, Phone, UserRound } from 'lucide-react';
import { formatCurrency } from '@/utils/formatCurrency';
import { PAYMENT_METHOD, PAYMENT_STATUS, formatDate, formatDateTime } from '@/features/orders/orderLabels';
import OrderStatusBadge from '@/features/orders/components/OrderStatusBadge/OrderStatusBadge';
import OrderTimeline from '@/features/orders/components/OrderTimeline/OrderTimeline';
import OrderItems from '@/features/orders/components/OrderItems/OrderItems';
import { useConfirmOrderMutation, useGetAdminOrderQuery } from '@/features/admin/services/adminApi';
import { adminError } from '@/features/admin/adminErrors';
import { ACCOUNT_STATUS, SHIPMENT_BADGE } from '@/features/admin/adminLabels';
import { buttonClass } from '@/features/admin/adminStyles';
import { AdminPageHeader, Badge, Panel } from '@/features/admin/components/AdminUi/AdminUi';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';

const back = (
  <Link to="/admin/orders" className="mb-2 inline-flex items-center gap-1 text-sm text-charcoal/60 hover:text-accent">
    <ArrowLeft size={16} /> Orders
  </Link>
);

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div
      className={`flex justify-between gap-3 ${strong ? 'border-t border-charcoal/10 pt-2 text-base font-bold' : ''}`}
    >
      <dt className={strong ? '' : 'text-charcoal/60'}>{label}</dt>
      <dd className={strong ? 'text-accent' : ''}>{value}</dd>
    </div>
  );
}

/** One order as the customer sees it, plus who placed it. The back office can confirm it (opening its package). */
export default function AdminOrderDetail() {
  const { code = '' } = useParams();
  const { data, isLoading, error } = useGetAdminOrderQuery(code);
  const dispatch = useAppDispatch();
  const [confirmOrder, { isLoading: confirming }] = useConfirmOrderMutation();

  useEffect(() => {
    document.title = `Order ${code} · Admin`;
  }, [code]);

  if (isLoading) {
    return (
      <>
        {back}
        <div className="mt-2 h-8 w-64 animate-pulse rounded bg-charcoal/10" />
        <div className="mt-5 h-96 animate-pulse rounded-lg bg-charcoal/10" />
      </>
    );
  }
  if (error || !data) {
    return (
      <>
        {back}
        <p className="mt-4 rounded-lg bg-white p-8 text-center ring-1 ring-charcoal/10">
          {error && 'status' in error && error.status === 404 ? `There is no order ${code}.` : 'Could not load it.'}
        </p>
      </>
    );
  }

  const { order, customer } = data;
  const address = order.shippingAddress;
  // An order paid online can only be confirmed once it is paid; cash on delivery is paid at the door.
  const awaitingPayment = order.payment !== null && order.payment.method !== 'COD' && order.payment.status !== 'PAID';

  const confirm = async () => {
    try {
      const result = await confirmOrder(order.orderCode).unwrap();
      const made = result.order.shipments.length - order.shipments.length;
      dispatch(
        showToast({
          message:
            made > 0
              ? `Order ${order.orderCode} confirmed. A shipment was opened: choose its carrier on the Shipments page.`
              : `Order ${order.orderCode} confirmed.`,
        }),
      );
    } catch (caught) {
      dispatch(showToast({ tone: 'warning', message: adminError(caught).message }));
    }
  };

  return (
    <>
      <AdminPageHeader
        back={back}
        title={`Order ${order.orderCode}`}
        description={`Placed ${formatDateTime(order.createdAt)}`}
        actions={
          <>
            <OrderStatusBadge status={order.status} itemCount={order.itemCount} deliveredCount={order.deliveredCount} />
            {order.status === 'PENDING' && (
              <button
                type="button"
                onClick={() => void confirm()}
                disabled={confirming || awaitingPayment}
                title={awaitingPayment ? 'Waiting for the customer to pay online' : undefined}
                className={buttonClass.primary}
              >
                {confirming ? <Loader2 size={16} className="animate-spin" /> : <CheckCheck size={16} />}
                Confirm order
              </button>
            )}
          </>
        }
      />
      <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-4">
          <OrderTimeline order={order} />
          <OrderItems order={order} />
        </div>
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Panel title="Customer">
            <p className="flex items-center gap-2 font-semibold">
              <UserRound size={16} className="text-forest" />
              <Link to={`/admin/accounts/${customer.id}`} className="hover:text-accent hover:underline">
                {customer.fullName}
              </Link>
              {customer.status !== 'ACTIVE' && (
                <Badge
                  label={ACCOUNT_STATUS[customer.status].label}
                  className={ACCOUNT_STATUS[customer.status].badge}
                />
              )}
            </p>
            <p className="mt-1 flex items-center gap-2 text-sm text-charcoal/70">
              <Mail size={14} /> {customer.email}
            </p>
            {customer.phone && (
              <p className="flex items-center gap-2 text-sm text-charcoal/70">
                <Phone size={14} /> {customer.phone}
              </p>
            )}
          </Panel>
          {order.status === 'PENDING' && awaitingPayment && (
            <p role="status" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              Waiting for the customer to pay online: it can be confirmed once it is paid.
            </p>
          )}
          {order.shipments.length > 0 && (
            <Panel title="Shipments">
              <ul className="space-y-2 text-sm">
                {order.shipments.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2">
                    <Link
                      to={`/admin/shipments?q=${encodeURIComponent(order.orderCode)}`}
                      className="inline-flex items-center gap-1.5 font-semibold text-forest hover:underline"
                    >
                      <PackageCheck size={14} /> #{s.id}
                    </Link>
                    <span className="min-w-0 truncate text-xs text-charcoal/60">{s.carrier ?? 'No carrier yet'}</span>
                    <Badge label={SHIPMENT_BADGE[s.status].label} className={SHIPMENT_BADGE[s.status].badge} />
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <Panel title="Amounts">
            <dl className="space-y-1.5 text-sm">
              <Row label={`Subtotal (${order.totalQuantity} books)`} value={formatCurrency(order.subtotal)} />
              {order.voucherDiscount > 0 && <Row label="Voucher" value={`−${formatCurrency(order.voucherDiscount)}`} />}
              {address && (
                <Row label="Shipping" value={order.shippingFee > 0 ? formatCurrency(order.shippingFee) : 'Free'} />
              )}
              <Row label="Total" value={formatCurrency(order.total)} strong />
            </dl>
          </Panel>
          {order.payment && (
            <Panel title="Payment">
              <p className="text-sm">
                {PAYMENT_METHOD[order.payment.method]}
                {order.payment.provider && <span className="text-charcoal/60"> · {order.payment.provider}</span>}
              </p>
              <p
                className={`text-sm font-semibold ${order.payment.status === 'PAID' ? 'text-forest' : 'text-charcoal/60'}`}
              >
                {PAYMENT_STATUS[order.payment.status]}
                {order.payment.paidAt && (
                  <span className="font-normal text-charcoal/60"> · {formatDate(order.payment.paidAt)}</span>
                )}
              </p>
            </Panel>
          )}
          {address && (
            <Panel title="Delivery address">
              <address className="text-sm not-italic">
                <p className="font-semibold">{address.name}</p>
                <p className="text-charcoal/70">{address.phone}</p>
                <p className="mt-1 text-charcoal/70">
                  {address.addressLine}
                  <br />
                  {[address.ward, address.district, address.province].filter(Boolean).join(', ')}
                </p>
              </address>
            </Panel>
          )}
          {order.note && (
            <Panel title="Customer note">
              <p className="whitespace-pre-line break-words text-sm text-charcoal/70">{order.note}</p>
            </Panel>
          )}
          {order.cancelReason && (
            <Panel title="Cancellation">
              <p className="text-sm text-charcoal/70">{order.cancelReason}</p>
            </Panel>
          )}
        </aside>
      </div>
    </>
  );
}
