import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Building2, Check, Pencil } from 'lucide-react-native';
import BookCover from '@/components/common/BookCover/BookCover';
import Button from '@/components/common/Button/Button';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import Skeleton from '@/components/common/Skeleton/Skeleton';
import { FORMAT_LABELS } from '@/features/catalogue/catalogueLabels';
import { adminError } from '@/features/admin/adminErrors';
import { PURCHASE_TYPE, RECEIPT_STATUS } from '@/features/admin/adminLabels';
import { AdminPageHeader, AdminScreen, Panel, StatusBadge } from '@/features/admin/components/AdminUi/AdminUi';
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
import { colors } from '@/styles/colors';
import { formatCurrencyExact } from '@/utils/formatCurrency';

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Text style={{ fontSize: 14, color: colors.charcoal60 }}>{label}</Text>
      <Text style={{ flexShrink: 1, textAlign: 'right', fontSize: 14, fontWeight: strong ? '700' : '400', color: colors.charcoal }}>
        {value}
      </Text>
    </View>
  );
}

/** /admin/stock-receipts/[id]: a receipt with its supplier and lines. A draft can be edited, confirmed or cancelled. */
export default function AdminStockReceiptDetail() {
  const { id: routeId } = useLocalSearchParams<{ id: string }>();
  const id = Number(routeId);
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

  if (!validId || error) {
    return (
      <AdminScreen>
        <ErrorBanner message={!validId ? 'This receipt does not exist.' : adminError(error).message} onRetry={validId ? () => void refetch() : undefined} />
      </AdminScreen>
    );
  }
  if (!receipt) {
    return (
      <AdminScreen>
        <Skeleton height={320} radius={12} />
      </AdminScreen>
    );
  }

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
          <Text style={{ fontSize: 14, color: colors.charcoal70 }}>
            Receive{' '}
            <Text style={{ fontWeight: '700' }}>
              {copies.toLocaleString()} {copies === 1 ? 'copy' : 'copies'} in {editions}
            </Text>{' '}
            from {supplier.name}, worth <Text style={{ fontWeight: '700' }}>{formatCurrencyExact(receipt.totalCost)}</Text>.
            The stock goes up at once, and the receipt can no longer be edited or cancelled.
          </Text>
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

  return (
    <AdminScreen>
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <Text style={{ fontSize: 22, fontWeight: '700', color: colors.charcoal }}>{receipt.code}</Text>
          <StatusBadge {...status} />
        </View>
        <AdminPageHeader description={`Created ${formatDateTime(receipt.createdAt)}`} />
      </View>

      {draft ? (
        <View style={{ gap: 8 }}>
          <Button
            fullWidth
            disabled={busy || receipt.items.length === 0}
            onPress={() => act('confirm')}
            icon={<Check size={16} color={colors.paper} />}
          >
            Confirm receipt
          </Button>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button
              variant="outline"
              style={{ flex: 1 }}
              onPress={() => router.push(`/admin/stock-receipts/${id}/edit`)}
              icon={<Pencil size={16} color={colors.charcoal} />}
            >
              Edit draft
            </Button>
            <Button variant="outline" style={{ flex: 1 }} disabled={busy} onPress={() => act('cancel')}>
              Cancel draft
            </Button>
          </View>
        </View>
      ) : (
        receipt.status === 'CONFIRMED' && (
          <ExportButton url={`/api/admin/stock-receipts/${id}/pdf`} fileName={`${receipt.code}.pdf`} label="Download PDF" />
        )
      )}

      <Panel title="Supplier">
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
          <Building2 size={16} color={colors.forest} style={{ marginTop: 2 }} />
          <Text style={{ flex: 1, fontSize: 15, fontWeight: '700', color: colors.charcoal }}>{supplier.name}</Text>
        </View>
        <View style={{ gap: 4 }}>
          {[supplier.contactName, supplier.address, supplier.phone, supplier.email, supplier.taxCode ? `Tax code ${supplier.taxCode}` : null]
            .filter((line): line is string => !!line)
            .map((line) => (
              <Text key={line} selectable style={{ fontSize: 14, color: colors.charcoal70 }}>
                {line}
              </Text>
            ))}
        </View>
      </Panel>

      <Panel title="Summary">
        <Row label="Purchase type" value={PURCHASE_TYPE[receipt.purchaseType]} />
        {receipt.importedAt && <Row label="Received" value={formatDateTime(receipt.importedAt)} />}
        {receipt.importedBy && <Row label="Confirmed by" value={receipt.importedBy} />}
        <View style={{ borderTopWidth: 1, borderTopColor: colors.charcoal10, paddingTop: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: colors.charcoal }}>Receipt value</Text>
            <Text style={{ fontSize: 18, fontWeight: '700', color: colors.forest }}>{formatCurrencyExact(receipt.totalCost)}</Text>
          </View>
        </View>
      </Panel>

      <Panel title={`Editions · ${editions}, ${copies.toLocaleString()} ${copies === 1 ? 'copy' : 'copies'}`}>
        {receipt.items.length === 0 && <Text style={{ fontSize: 14, color: colors.charcoal60 }}>No editions on this receipt.</Text>}
        {receipt.items.map((item, i) => {
          const stock = draft ? item.currentStock : item.balanceAfter;
          return (
            <View
              key={item.id}
              style={{
                gap: 6,
                paddingTop: i === 0 ? 0 : 12,
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: colors.charcoal10,
              }}
            >
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <BookCover src={item.coverImageUrl} title={item.title} iconSize={14} style={{ width: 40, borderRadius: 4 }} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: colors.charcoal }}>{item.title}</Text>
                  <Text style={{ fontSize: 12, color: colors.charcoal60 }}>
                    {item.sku} · {FORMAT_LABELS[item.format]}
                  </Text>
                </View>
              </View>
              <Row label="Quantity" value={item.quantity.toLocaleString()} />
              <Row label="Cover price" value={formatCurrencyExact(item.coverPrice)} />
              <Row label="Discount" value={`${item.discountPercentage}%`} />
              <Row label="Unit cost" value={formatCurrencyExact(item.unitCost)} />
              <Row label="Amount" value={formatCurrencyExact(item.amount)} strong />
              {receipt.status !== 'CANCELLED' && (
                <Row label={draft ? 'In stock now' : 'Stock after receipt'} value={stock?.toLocaleString() ?? '—'} />
              )}
            </View>
          );
        })}
      </Panel>

      {receipt.note ? (
        <Panel title="Note">
          <Text selectable style={{ fontSize: 14, color: colors.charcoal70 }}>
            {receipt.note}
          </Text>
        </Panel>
      ) : null}
      {confirm.dialog}
    </AdminScreen>
  );
}
