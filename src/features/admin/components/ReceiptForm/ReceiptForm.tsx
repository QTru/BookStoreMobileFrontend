import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Inbox, Loader2, Plus } from 'lucide-react';
import SelectField from '@/components/common/SelectField/SelectField';
import TextAreaField from '@/components/common/TextAreaField/TextAreaField';
import { adminError } from '@/features/admin/adminErrors';
import { PURCHASE_TYPE } from '@/features/admin/adminLabels';
import { buttonClass } from '@/features/admin/adminStyles';
import { AdminPageHeader, Panel } from '@/features/admin/components/AdminUi/AdminUi';
import SupplierDialog from '@/features/admin/components/SupplierForm/SupplierForm';
import { useConfirm } from '@/features/admin/hooks/useConfirm';
import { isMoney, MAX_COPIES, MAX_LINES, MAX_MONEY } from '@/features/admin/receiptMath';
import { useCreateReceiptMutation, useUpdateReceiptMutation } from '@/features/admin/services/adminApi';
import { useAppDispatch } from '@/store/hooks';
import { showToast } from '@/store/slices/toastSlice';
import { formatCurrencyExact } from '@/utils/formatCurrency';
import type { PurchaseType, ReceiptSaveInput, ReceiptVariant, StockReceiptDetail, Supplier } from '@/types/admin.types';
import { copiesOf, lineFromItem, lineFromVariant, totalOf, type EditLine } from './receiptLines';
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
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const confirm = useConfirm();
  const [createReceipt, creating] = useCreateReceiptMutation();
  const [updateReceipt, updating] = useUpdateReceiptMutation();
  const busy = creating.isLoading || updating.isLoading;
  const sending = useRef(false);
  // One key per form: sending the same receipt twice (double click, retry after a lost reply) creates it once.
  const [requestKey] = useState(() => crypto.randomUUID());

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
  const back = initial ? `${LIST}/${initial.id}` : LIST;

  // Leaving the page (close tab, reload) with unsaved changes asks first.
  useEffect(() => {
    if (!dirty || busy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, busy]);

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
    setBanner(Object.keys(next).length ? 'Review the highlighted fields.' : null);
    return Object.keys(next).length === 0;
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
      navigate(`${LIST}/${saved.id}`, { replace: true });
    } catch (caught) {
      const failure = adminError(caught);
      setBanner(failure.message);
      setConflict(failure.status === 409);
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
        <>
          Receive{' '}
          <strong>
            {copies.toLocaleString()} {copies === 1 ? 'copy' : 'copies'} in {lines.length}{' '}
            {lines.length === 1 ? 'edition' : 'editions'}
          </strong>{' '}
          from {supplier?.name}, worth <strong>{formatCurrencyExact(total)}</strong>. The stock goes up at once, and the
          receipt can no longer be edited or cancelled.
        </>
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
          await reload();
        } catch (caught) {
          setBanner(adminError(caught).message);
        }
      },
    });

  const leave = (event: MouseEvent) => {
    if (!dirty) return;
    event.preventDefault();
    confirm.ask({
      title: 'Discard unsaved changes?',
      message: 'What you changed since the last save will be lost.',
      confirmLabel: 'Discard changes',
      danger: true,
      run: async () => {
        setDirty(false);
        navigate(back);
      },
    });
  };

  return (
    <>
      <AdminPageHeader
        title={initial ? 'Edit stock receipt' : 'New stock receipt'}
        description={initial?.code}
        back={
          <Link
            to={back}
            onClick={leave}
            className="mb-2 inline-flex items-center gap-1 text-sm text-charcoal/60 hover:text-accent"
          >
            <ArrowLeft size={16} /> {initial ? 'Receipt' : 'Stock receipts'}
          </Link>
        }
      />
      {banner && (
        <p role="alert" className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
          {banner}
          {conflict && initial && (
            <button type="button" onClick={askToReload} className="ml-3 font-semibold underline">
              Reload receipt
            </button>
          )}
        </p>
      )}

      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void save(false);
        }}
        className="space-y-5"
      >
        <Panel title="Delivery">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="min-w-0 space-y-4">
              <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
                <SelectField
                  label="Supplier"
                  value={supplierId}
                  error={errors.supplierId}
                  disabled={busy}
                  onChange={(event) => {
                    setSupplierId(event.target.value);
                    edited();
                  }}
                >
                  <option value="">Choose a supplier</option>
                  {choices
                    .filter((s) => s.status === 'ACTIVE' || String(s.id) === supplierId)
                    .map((s) => (
                      <option key={s.id} value={s.id} disabled={s.status !== 'ACTIVE'}>
                        {s.name}
                        {s.status !== 'ACTIVE' ? ' (inactive)' : ''}
                      </option>
                    ))}
                </SelectField>
                <SelectField
                  label="Purchase type"
                  value={purchaseType}
                  disabled={busy}
                  onChange={(event) => {
                    setPurchaseType(event.target.value as PurchaseType);
                    edited();
                  }}
                >
                  {Object.entries(PURCHASE_TYPE).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </SelectField>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => setNewSupplier(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline disabled:opacity-50"
              >
                <Plus size={14} aria-hidden="true" /> New supplier
              </button>
              {supplier && (supplier.address || supplier.phone || supplier.taxCode) && (
                <p className="break-words text-xs text-charcoal/60">
                  {[supplier.address, supplier.phone, supplier.taxCode && `Tax code ${supplier.taxCode}`]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
              {lines.length > 0 && (
                <p className="text-xs text-charcoal/60">After changing the supplier, check the prices below.</p>
              )}
            </div>
            <TextAreaField
              label="Note"
              optional
              rows={3}
              maxLength={500}
              value={note}
              disabled={busy}
              onChange={(event) => {
                setNote(event.target.value);
                edited();
              }}
              hint={note ? `${note.length}/500` : undefined}
            />
          </div>
        </Panel>

        <Panel
          title="Editions"
          actions={
            <button
              type="button"
              disabled={busy || !supplierId}
              onClick={() => setPicker(true)}
              className={buttonClass.secondary}
            >
              <Plus size={16} /> Add editions
            </button>
          }
        >
          {errors.items && (
            <p role="alert" className="mb-3 text-sm text-red-600">
              {errors.items}
            </p>
          )}
          {lines.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-md border border-dashed border-charcoal/20 px-4 py-8 text-center text-sm text-charcoal/60">
              <Inbox size={28} className="text-forest/40" aria-hidden="true" />
              {supplierId ? 'No editions added yet.' : 'Choose a supplier to add editions.'}
            </div>
          ) : (
            <>
              <ReceiptLinesTable
                lines={lines}
                errors={errors}
                busy={busy}
                onChange={changeLine}
                onRemove={removeLine}
              />
              <p className="mt-3 text-xs text-charcoal/60">
                Prices are in VND. The unit cost is the cover price less the discount; type over it to set another.
              </p>
            </>
          )}
        </Panel>

        <Panel>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-charcoal/60">
                {lines.length} {lines.length === 1 ? 'edition' : 'editions'} · {copies.toLocaleString()}{' '}
                {copies === 1 ? 'copy' : 'copies'}
              </p>
              <p className="mt-1 text-sm font-semibold">
                Receipt value{' '}
                <span className="ml-1 text-lg font-bold tabular-nums text-forest">{formatCurrencyExact(total)}</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={busy || lines.length === 0} className={buttonClass.secondary}>
                Save draft
              </button>
              <button
                type="button"
                disabled={busy || lines.length === 0}
                onClick={askToConfirm}
                className={buttonClass.primary}
              >
                {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Confirm receipt
              </button>
            </div>
          </div>
        </Panel>
      </form>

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
    </>
  );
}
