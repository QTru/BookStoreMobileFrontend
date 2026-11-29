import { useRef, useState } from 'react';
import { Pressable } from 'react-native';
import { router, usePreventRemove } from 'expo-router';
import { Check, Inbox, Plus } from 'lucide-react-native';
import { Text, XStack, YStack } from 'tamagui';
import Button from '@/components/common/Button/Button';
import ErrorBanner from '@/components/common/ErrorBanner/ErrorBanner';
import SelectField from '@/components/common/SelectField/SelectField';
import TextAreaField from '@/components/common/TextAreaField/TextAreaField';
import { adminError } from '@/features/admin/adminErrors';
import { PURCHASE_TYPE } from '@/features/admin/adminLabels';
import { AdminPageHeader, AdminScreen, Panel } from '@/features/admin/components/AdminUi/AdminUi';
import SupplierDialog from '@/features/admin/components/SupplierForm/SupplierForm';
import { useConfirm } from '@/features/admin/hooks/useConfirm';
import { isMoney, MAX_COPIES, MAX_LINES, MAX_MONEY } from '@/features/admin/receiptMath';
import { useCreateReceiptMutation, useUpdateReceiptMutation } from '@/features/admin/services/adminApi';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { colors } from '@/styles/colors';
import { formatCurrencyExact } from '@/utils/formatCurrency';
import type { PurchaseType, ReceiptSaveInput, ReceiptVariant, StockReceiptDetail, Supplier } from '@/types/admin.types';
import { copiesOf, lineFromItem, lineFromVariant, newRequestKey, totalOf, type EditLine } from './receiptLines';
import ReceiptLinesTable from './ReceiptLinesTable';
import ReceiptVariantPicker from './ReceiptVariantPicker';

const LIST = '/admin/stock-receipts';

/**
 * Creates a receipt, or edits a draft. Saving keeps it a draft (stock unchanged); confirming receives the
 * copies into stock and locks the receipt. Everything is checked here for the admin's benefit and again on the
 * server, which has the final say.
 */
export default function ReceiptForm({
  initial,
  suppliers,
  reload,
}: {
  /** The draft being edited; absent for a new receipt. */
  initial?: StockReceiptDetail;
  suppliers: Supplier[];
  /** Loads the latest version of the draft (after another session changed it). */
  reload: () => Promise<void>;
}) {
  const dispatch = useAppDispatch();
  const confirm = useConfirm();
  const [createReceipt, creating] = useCreateReceiptMutation();
  const [updateReceipt, updating] = useUpdateReceiptMutation();
  const busy = creating.isLoading || updating.isLoading;
  const sending = useRef(false);
  // One key per form: sending the same receipt twice (double tap, retry after a lost reply) creates it once.
  const [requestKey] = useState(() => newRequestKey());

  const [supplierId, setSupplierId] = useState(initial ? String(initial.supplier.id) : '');
  const [purchaseType, setPurchaseType] = useState<PurchaseType>(initial?.purchaseType ?? 'OUTRIGHT');
  const [note, setNote] = useState(initial?.note ?? '');
  const [lines, setLines] = useState<EditLine[]>(() => initial?.items.map(lineFromItem) ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [picker, setPicker] = useState(false);
  const [dirty, setDirty] = useState(false);
  // A supplier added from this form: choosable at once, before the supplier list has loaded again.
  const [newSupplier, setNewSupplier] = useState(false);
  const [added, setAdded] = useState<Supplier[]>([]);

  const choices = [...suppliers, ...added.filter((a) => !suppliers.some((s) => s.id === a.id))];
  const supplier = choices.find((s) => String(s.id) === supplierId);
  const copies = copiesOf(lines);
  const total = totalOf(lines);

  // Leaving the screen (header back, Android back, swipe) with unsaved changes asks first.
  const disablePrevention = usePreventRemove(dirty && !busy, ({ repeat }) =>
    confirm.ask({
      title: 'Discard unsaved changes?',
      message: 'What you changed since the last save will be lost.',
      confirmLabel: 'Discard changes',
      danger: true,
      run: async () => {
        setDirty(false);
        repeat();
      },
    }),
  );

  /** The banner sits at the top of a long form: a toast makes sure a failure is seen from the buttons below. */
  const warn = (message: string) => dispatch(showToast({ tone: 'warning', message }));

  const edited = () => {
    setDirty(true);
    setErrors({});
    // A message about the last attempt goes away once the admin changes something (not the "draft changed" one).
    if (!conflict) setBanner(null);
  };
  const changeLine = (variantId: number, change: Partial<EditLine>) => {
    edited();
    setLines((current) => current.map((line) => (line.variantId === variantId ? { ...line, ...change } : line)));
  };
  const removeLine = (variantId: number) => {
    edited();
    setLines((current) => current.filter((line) => line.variantId !== variantId));
  };
  const addVariant = (variant: ReceiptVariant) => {
    if (lines.length >= MAX_LINES && !lines.some((line) => line.variantId === variant.id)) {
      setBanner(`A receipt can hold at most ${MAX_LINES} editions.`);
      return;
    }
    setBanner(null);
    edited();
    // Adding an edition that is already there is one more copy.
    setLines((current) =>
      current.some((line) => line.variantId === variant.id)
        ? current.map((line) =>
            line.variantId === variant.id
              ? { ...line, quantity: String(Math.min(MAX_COPIES, (Number(line.quantity) || 0) + 1)) }
              : line,
          )
        : [...current, lineFromVariant(variant)],
    );
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!supplier || supplier.status !== 'ACTIVE') next.supplierId = 'Choose an active supplier.';
    if (lines.length === 0) next.items = 'Add at least one edition.';
    for (const line of lines) {
      const key = line.variantId;
      if (!/^\d+$/.test(line.quantity) || Number(line.quantity) < 1 || Number(line.quantity) > MAX_COPIES) {
        next[`${key}.quantity`] = `A whole number from 1 to ${MAX_COPIES.toLocaleString()}.`;
      }
      if (!isMoney(line.cover)) next[`${key}.cover`] = 'A price with at most 2 decimals.';
      if (!isMoney(line.discount) || Number(line.discount) > 100) next[`${key}.discount`] = 'From 0 to 100.';
      if (line.manual && !isMoney(line.cost)) next[`${key}.cost`] = 'A cost with at most 2 decimals.';
    }
    if (!Number.isFinite(total) || total > MAX_MONEY) next.items = 'The receipt value is above the supported limit.';
    setErrors(next);
    const ok = Object.keys(next).length === 0;
    setBanner(ok ? null : 'Review the highlighted fields.');
    if (!ok) warn('Review the highlighted fields.');
    return ok;
  };

  /** `receive` = also confirm, so the copies go into stock. */
  const save = async (receive: boolean) => {
    if (sending.current || !validate()) return;
    sending.current = true;
    setConflict(false);
    const input: ReceiptSaveInput = {
      supplierId: Number(supplierId),
      purchaseType,
      note: note.trim(),
      requestKey,
      revision: initial?.revision,
      confirm: receive,
      items: lines.map((line) => ({
        variantId: line.variantId,
        quantity: Number(line.quantity),
        coverPrice: Number(line.cover),
        discountPercentage: Number(line.discount),
        unitCost: line.manual ? Number(line.cost) : null,
      })),
    };
    try {
      const saved = await (initial ? updateReceipt({ ...input, id: initial.id }) : createReceipt(input)).unwrap();
      setDirty(false);
      disablePrevention();
      dispatch(
        showToast({
          message:
            saved.status === 'CONFIRMED'
              ? 'Receipt confirmed: the stock has been updated.'
              : saved.status === 'CANCELLED'
                ? 'This receipt was cancelled earlier: the stock is unchanged.'
                : 'Draft saved. The stock is unchanged.',
        }),
      );
      router.replace(`${LIST}/${saved.id}`);
    } catch (caught) {
      const failure = adminError(caught);
      setBanner(failure.message);
      setConflict(failure.status === 409);
      warn(failure.message);
    } finally {
      sending.current = false;
    }
  };

  const askToConfirm = () => {
    if (!validate()) return;
    confirm.ask({
      title: 'Confirm stock receipt?',
      confirmLabel: 'Confirm and receive',
      message: (
        <Text fontSize={14} color="charcoal70">
          Receive{' '}
          <Text fontWeight="700">
            {copies.toLocaleString()} {copies === 1 ? 'copy' : 'copies'} in {lines.length}{' '}
            {lines.length === 1 ? 'edition' : 'editions'}
          </Text>{' '}
          from {supplier?.name}, worth <Text fontWeight="700">{formatCurrencyExact(total)}</Text>. The stock goes up at
          once, and the receipt can no longer be edited or cancelled.
        </Text>
      ),
      run: () => save(true),
    });
  };

  const askToReload = () =>
    confirm.ask({
      title: 'Reload this receipt?',
      message: 'Your unsaved changes are discarded and the latest version of the draft is shown.',
      confirmLabel: 'Reload',
      run: async () => {
        try {
          setDirty(false);
          await reload();
        } catch (caught) {
          setDirty(true);
          setBanner(adminError(caught).message);
        }
      },
    });

  return (
    <AdminScreen>
      <AdminPageHeader title={initial ? 'Edit stock receipt' : 'New stock receipt'} description={initial?.code} />
      {banner && (
        <YStack gap={6}>
          <ErrorBanner message={banner} />
          {conflict && initial && (
            <Pressable onPress={askToReload} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'flex-start' }}>
              <Text fontSize={14} fontWeight="700" color="red700" textDecorationLine="underline">
                Reload receipt
              </Text>
            </Pressable>
          )}
        </YStack>
      )}

      <Panel title="Delivery">
        <SelectField
          label="Supplier"
          value={supplierId}
          error={errors.supplierId}
          disabled={busy}
          placeholder="Choose a supplier"
          options={choices
            .filter((s) => s.status === 'ACTIVE' || String(s.id) === supplierId)
            .map((s) => ({ value: String(s.id), label: s.name + (s.status !== 'ACTIVE' ? ' (inactive)' : '') }))}
          onValueChange={(value) => {
            setSupplierId(value);
            edited();
          }}
        />
        <Pressable
          disabled={busy}
          onPress={() => setNewSupplier(true)}
          accessibilityRole="button"
          hitSlop={8}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', opacity: busy ? 0.5 : 1 }}
        >
          <Plus size={14} color={colors.forest} />
          <Text fontSize={13} fontWeight="600" color="forest">
            New supplier
          </Text>
        </Pressable>
        {supplier && (supplier.address || supplier.phone || supplier.taxCode) && (
          <Text fontSize={12} color="charcoal60" text="left">
            {[supplier.address, supplier.phone, supplier.taxCode && `Tax code ${supplier.taxCode}`]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        )}
        {lines.length > 0 && (
          <Text fontSize={12} color="charcoal60" text="left">
            After changing the supplier, check the prices below.
          </Text>
        )}
        <SelectField
          label="Purchase type"
          value={purchaseType}
          disabled={busy}
          options={Object.entries(PURCHASE_TYPE).map(([value, label]) => ({ value, label }))}
          onValueChange={(value) => {
            setPurchaseType(value as PurchaseType);
            edited();
          }}
        />
        <TextAreaField
          label="Note"
          optional
          rows={3}
          maxLength={500}
          value={note}
          editable={!busy}
          onChangeText={(text) => {
            setNote(text);
            edited();
          }}
          hint={note ? `${note.length}/500` : undefined}
        />
      </Panel>

      <Panel
        title="Editions"
        actions={
          <Button
            variant="outline"
            size="sm"
            disabled={busy || !supplierId}
            onPress={() => setPicker(true)}
            icon={<Plus size={14} color={colors.charcoal} />}
          >
            Add editions
          </Button>
        }
      >
        {errors.items && (
          <Text role="alert" fontSize={14} color="red600" text="left">
            {errors.items}
          </Text>
        )}
        {lines.length === 0 ? (
          <YStack
            items="center"
            gap={8}
            rounded={8}
            borderWidth={1}
            borderStyle="dashed"
            borderColor="charcoal20"
            px={16}
            py={28}
          >
            <Inbox size={28} color={colors.forest40} />
            <Text fontSize={14} color="charcoal60" text="center">
              {supplierId ? 'No editions added yet.' : 'Choose a supplier to add editions.'}
            </Text>
          </YStack>
        ) : (
          <>
            <ReceiptLinesTable lines={lines} errors={errors} busy={busy} onChange={changeLine} onRemove={removeLine} />
            <Text fontSize={12} color="charcoal60" text="left">
              Prices are in VND. The unit cost is the cover price less the discount; type over it to set another.
            </Text>
          </>
        )}
      </Panel>

      <Panel>
        <Text fontSize={14} color="charcoal60" text="left">
          {lines.length} {lines.length === 1 ? 'edition' : 'editions'} · {copies.toLocaleString()}{' '}
          {copies === 1 ? 'copy' : 'copies'}
        </Text>
        <XStack items="baseline" justify="space-between">
          <Text fontSize={14} fontWeight="700" color="charcoal">
            Receipt value
          </Text>
          <Text fontSize={18} fontWeight="700" color="forest">
            {formatCurrencyExact(total)}
          </Text>
        </XStack>
        <Button
          fullWidth
          disabled={busy || lines.length === 0}
          loading={busy}
          onPress={askToConfirm}
          icon={<Check size={16} color={colors.paper} />}
        >
          Confirm receipt
        </Button>
        <Button fullWidth variant="outline" disabled={busy || lines.length === 0} onPress={() => void save(false)}>
          Save draft
        </Button>
      </Panel>

      <SupplierDialog
        open={newSupplier}
        supplier={null}
        onClose={() => setNewSupplier(false)}
        onSaved={(saved) => {
          setAdded((current) => [...current.filter((a) => a.id !== saved.id), saved]);
          setSupplierId(String(saved.id));
          edited();
        }}
      />
      <ReceiptVariantPicker
        open={picker}
        onClose={() => setPicker(false)}
        supplierId={Number(supplierId)}
        selected={new Set(lines.map((line) => line.variantId))}
        onAdd={addVariant}
      />
      {confirm.dialog}
    </AdminScreen>
  );
}
