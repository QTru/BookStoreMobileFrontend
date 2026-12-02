import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, Check, Pencil } from 'lucide-react';
import BookCover from '@/components/common/BookCover/BookCover';
import { FORMAT_LABELS } from '@/features/catalogue/catalogueLabels';
import { adminError } from '@/features/admin/adminErrors';
import { PURCHASE_TYPE, RECEIPT_STATUS } from '@/features/admin/adminLabels';
import { buttonClass } from '@/features/admin/adminStyles';
import { AdminPageHeader, Badge, Panel } from '@/features/admin/components/AdminUi/AdminUi';
import DataTable, { type Column } from '@/features/admin/components/DataTable/DataTable';
import ExportButton from '@/features/admin/components/ExportButton/ExportButton';
import { useConfirm } from '@/features/admin/hooks/useConfirm';
import {
  useCancelReceiptMutation,
  useConfirmReceiptMutation,
  useGetAdminReceiptQuery,
} from '@/features/admin/services/adminApi';
import { formatDateTime } from '@/features/orders/orderLabels';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { formatCurrencyExact } from '@/utils/formatCurrency';
import type { StockReceiptItem } from '@/types/admin.types';

const back = (
  <Link
    to="/admin/stock-receipts"
    className="mb-2 inline-flex items-center gap-1 text-sm text-charcoal/60 hover:text-accent"
  >
    <ArrowLeft size={16} /> Stock receipts
  </Link>
);
const numberCell = 'whitespace-nowrap text-right tabular-nums';

/** /admin/stock-receipts/:id: a receipt with its supplier and lines. A draft can be edited, confirmed or cancelled. */
export default function AdminStockReceiptDetail() {
  const id = Number(useParams().id);
  const validId = Number.isSafeInteger(id) && id > 0;
  const {
    currentData: receipt,
    error,
    refetch,
  } = useGetAdminReceiptQuery(id, {
    skip: !validId,
    refetchOnMountOrArgChange: true,
  });
  const [confirmReceipt, confirming] = useConfirmReceiptMutation();
  const [cancelReceipt, cancelling] = useCancelReceiptMutation();
  const confirm = useConfirm();
  const dispatch = useAppDispatch();
  const busy = confirming.isLoading || cancelling.isLoading;

  useEffect(() => {
    document.title = `${receipt?.code ?? 'Stock receipt'} · Admin`;
  }, [receipt?.code]);

  if (!validId || error) {
    return (
      <>
        <AdminPageHeader back={back} title="Stock receipt" />
        <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {!validId ? 'This receipt does not exist.' : adminError(error).message}
        </p>
      </>
    );
  }
  if (!receipt)
    return <div role="status" aria-label="Loading" className="h-80 animate-pulse rounded-lg bg-charcoal/10" />;

  const draft = receipt.status === 'DRAFT';
  const status = RECEIPT_STATUS[receipt.status];
  const { supplier } = receipt;
  const copies = receipt.items.reduce((sum, item) => sum + item.quantity, 0);
  const editions = `${receipt.items.length} ${receipt.items.length === 1 ? 'edition' : 'editions'}`;

  const act = (kind: 'confirm' | 'cancel') =>
    confirm.ask({
      title: kind === 'confirm' ? 'Confirm stock receipt?' : 'Cancel this draft?',
      confirmLabel: kind === 'confirm' ? 'Confirm and receive' : 'Cancel draft',
      danger: kind === 'cancel',
      message:
        kind === 'confirm' ? (
          <>
            Receive{' '}
            <strong>
              {copies.toLocaleString()} {copies === 1 ? 'copy' : 'copies'} in {editions}
            </strong>{' '}
            from {supplier.name}, worth <strong>{formatCurrencyExact(receipt.totalCost)}</strong>. The stock goes up at
            once, and the receipt can no longer be edited or cancelled.
          </>
        ) : (
          'The draft is kept as cancelled. The stock does not change.'
        ),
      run: async () => {
        try {
          await (kind === 'confirm' ? confirmReceipt : cancelReceipt)({ id, revision: receipt.revision }).unwrap();
          dispatch(
            showToast({
              message:
                kind === 'confirm'
                  ? 'Receipt confirmed: the stock has been updated.'
                  : 'Draft cancelled. The stock is unchanged.',
            }),
          );
        } catch (caught) {
          dispatch(showToast({ tone: 'warning', message: adminError(caught).message }));
          void refetch();
        }
      },
    });

  const columns: Column<StockReceiptItem>[] = [
    {
      key: 'edition',
      header: 'Edition',
      className: 'min-w-52',
      render: (item) => (
        <div className="flex items-center gap-3">
          <BookCover src={item.coverImageUrl} title={item.title} iconSize={14} className="w-8 shrink-0 rounded" />
          <div className="min-w-0">
            <p className="break-words font-semibold">{item.title}</p>
            <p className="break-words text-xs text-charcoal/60">
              {item.sku} · {FORMAT_LABELS[item.format]}
            </p>
          </div>
        </div>
      ),
    },
    { key: 'quantity', header: 'Qty', className: numberCell, render: (item) => item.quantity.toLocaleString() },
    {
      key: 'cover',
      header: 'Cover price',
      className: numberCell,
      render: (item) => formatCurrencyExact(item.coverPrice),
    },
    { key: 'discount', header: 'Discount', className: numberCell, render: (item) => `${item.discountPercentage}%` },
    { key: 'cost', header: 'Unit cost', className: numberCell, render: (item) => formatCurrencyExact(item.unitCost) },
    {
      key: 'amount',
      header: 'Amount',
      className: `${numberCell} font-semibold`,
      render: (item) => formatCurrencyExact(item.amount),
    },
  ];
  if (receipt.status !== 'CANCELLED') {
    columns.push({
      key: 'stock',
      header: draft ? 'In stock now' : 'Stock after receipt',
      className: numberCell,
      render: (item) => (draft ? item.currentStock : item.balanceAfter)?.toLocaleString() ?? '—',
    });
  }

  return (
    <>
      <AdminPageHeader
        back={back}
        title={
          <span className="flex flex-wrap items-center gap-2">
            <span className="min-w-0 break-words">{receipt.code}</span>
            <Badge label={status.label} className={`font-sans ${status.badge}`} />
          </span>
        }
        description={`Created ${formatDateTime(receipt.createdAt)}`}
        actions={
          draft ? (
            <>
              <button type="button" disabled={busy} onClick={() => act('cancel')} className={buttonClass.secondary}>
                Cancel draft
              </button>
              <Link to={`/admin/stock-receipts/${id}/edit`} className={buttonClass.secondary}>
                <Pencil size={16} /> Edit draft
              </Link>
              <button
                type="button"
                disabled={busy || receipt.items.length === 0}
                onClick={() => act('confirm')}
                className={buttonClass.primary}
              >
                <Check size={16} /> Confirm receipt
              </button>
            </>
          ) : (
            receipt.status === 'CONFIRMED' && (
              <ExportButton
                url={`/api/admin/stock-receipts/${id}/pdf`}
                fileName={`${receipt.code}.pdf`}
                label="Download PDF"
              />
            )
          )
        }
      />

      <div className="space-y-5">
        <div className="grid gap-5 md:grid-cols-2">
          <Panel title="Supplier">
            <p className="flex items-start gap-2 font-semibold">
              <Building2 size={16} className="mt-0.5 shrink-0 text-forest" aria-hidden="true" /> {supplier.name}
            </p>
            <div className="mt-2 space-y-1 break-words text-sm text-charcoal/70">
              {supplier.contactName && <p>{supplier.contactName}</p>}
              {supplier.address && <p>{supplier.address}</p>}
              {supplier.phone && <p>{supplier.phone}</p>}
              {supplier.email && <p>{supplier.email}</p>}
              {supplier.taxCode && <p>Tax code {supplier.taxCode}</p>}
            </div>
          </Panel>
          <Panel title="Summary">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-charcoal/60">Purchase type</dt>
                <dd>{PURCHASE_TYPE[receipt.purchaseType]}</dd>
              </div>
              {receipt.importedAt && (
                <div className="flex justify-between gap-3">
                  <dt className="text-charcoal/60">Received</dt>
                  <dd className="text-right">{formatDateTime(receipt.importedAt)}</dd>
                </div>
              )}
              {receipt.importedBy && (
                <div className="flex justify-between gap-3">
                  <dt className="text-charcoal/60">Confirmed by</dt>
                  <dd className="text-right">{receipt.importedBy}</dd>
                </div>
              )}
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 border-t border-charcoal/10 pt-3">
                <dt className="font-semibold">Receipt value</dt>
                <dd className="text-lg font-bold tabular-nums text-forest">{formatCurrencyExact(receipt.totalCost)}</dd>
              </div>
            </dl>
          </Panel>
        </div>

        <Panel title={`Editions · ${editions}, ${copies.toLocaleString()} ${copies === 1 ? 'copy' : 'copies'}`}>
          <DataTable
            columns={columns}
            rows={receipt.items}
            rowKey={(item) => item.id}
            loading={false}
            caption="Editions on this receipt"
            empty="No editions on this receipt."
          />
        </Panel>
        {receipt.note && (
          <Panel title="Note">
            <p className="whitespace-pre-wrap break-words text-sm text-charcoal/70">{receipt.note}</p>
          </Panel>
        )}
      </div>
      {confirm.dialog}
    </>
  );
}
