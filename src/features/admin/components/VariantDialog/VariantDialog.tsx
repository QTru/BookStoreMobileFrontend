import { useState, type SubmitEvent } from 'react';
import { Plus } from 'lucide-react';
import Modal from '@/components/common/Modal/Modal';
import FormField from '@/components/common/FormField/FormField';
import SelectField from '@/components/common/SelectField/SelectField';
import Checkbox from '@/components/common/Checkbox/Checkbox';
import { formatCurrency } from '@/utils/formatCurrency';
import { FORMAT_LABELS } from '@/features/catalogue/catalogueLabels';
import type { FormatType } from '@/types/catalogue.types';
import type { FileFormat } from '@/types/bookDetail.types';
import type { AdminLookups, AdminVariant, BookStatus, VariantInput } from '@/types/admin.types';
import { useCreatePublisherMutation } from '../../services/adminApi';
import { hasErrors, validateVariant, type VariantField } from '../../adminValidation';
import { adminError, routeFieldError } from '../../adminErrors';
import { BOOK_STATUS } from '../../adminLabels';
import { buttonClass } from '../../adminStyles';
import NameDialog from '../NameDialog/NameDialog';

const FIELDS: readonly VariantField[] = [
  'formatType',
  'sku',
  'isbn',
  'coverPrice',
  'salePrice',
  'publicationYear',
  'pageCount',
  'weightGrams',
  'fileFormat',
  'fileStorageKey',
  'royaltyPercentage',
  'priceChangeReason',
];

const isDigital = (f: FormatType) => f === 'EBOOK' || f === 'AUDIOBOOK';
const FILE_FORMATS: Record<'EBOOK' | 'AUDIOBOOK', FileFormat[]> = { EBOOK: ['EPUB', 'PDF'], AUDIOBOOK: ['MP3', 'M4B'] };

/** Form values as typed (strings for number inputs, so a field can be empty while editing). */
interface Draft {
  formatType: FormatType;
  sku: string;
  isbn: string;
  publisherId: string;
  coverPrice: string;
  salePrice: string;
  publicationYear: string;
  pageCount: string;
  weightGrams: string;
  status: BookStatus;
  fileFormat: FileFormat | '';
  fileStorageKey: string;
  sampleFileKey: string;
  fileSizeBytes: string;
  drmProtected: boolean;
  allowDownload: boolean;
  royaltyPercentage: string;
  priceChangeReason: string;
}

const str = (n: number | null | undefined) => (n === null || n === undefined ? '' : String(n));
const num = (s: string) => (s.trim() === '' ? null : Number(s));

const toDraft = (v: AdminVariant | null, sku: string): Draft => ({
  formatType: v?.formatType ?? 'PAPERBACK',
  sku: v?.sku ?? sku,
  isbn: v?.isbn ?? '',
  publisherId: str(v?.publisherId),
  coverPrice: str(v?.coverPrice),
  salePrice: str(v?.salePrice),
  publicationYear: str(v?.publicationYear ?? new Date().getFullYear()),
  pageCount: str(v?.pageCount),
  weightGrams: str(v?.weightGrams),
  status: v?.status ?? 'ACTIVE',
  fileFormat: v?.digital?.fileFormat ?? '',
  fileStorageKey: v?.digital?.fileStorageKey ?? '',
  sampleFileKey: v?.digital?.sampleFileKey ?? '',
  fileSizeBytes: str(v?.digital?.fileSizeBytes),
  drmProtected: v?.digital?.drmProtected ?? true,
  allowDownload: v?.digital?.allowDownload ?? false,
  royaltyPercentage: str(v?.digital?.royaltyPercentage),
  priceChangeReason: '',
});

const toInput = (d: Draft): VariantInput => ({
  formatType: d.formatType,
  sku: d.sku.trim().toUpperCase(),
  isbn: d.isbn.trim(),
  publisherId: num(d.publisherId),
  coverPrice: Number(d.coverPrice) || 0,
  salePrice: Number(d.salePrice) || 0,
  publicationYear: num(d.publicationYear),
  pageCount: d.formatType === 'AUDIOBOOK' ? null : num(d.pageCount),
  weightGrams: isDigital(d.formatType) ? null : num(d.weightGrams),
  status: d.status,
  digital: isDigital(d.formatType)
    ? {
        fileFormat: (d.fileFormat || FILE_FORMATS[d.formatType as 'EBOOK' | 'AUDIOBOOK'][0]) as FileFormat,
        fileStorageKey: d.fileStorageKey.trim(),
        sampleFileKey: d.sampleFileKey.trim(),
        fileSizeBytes: num(d.fileSizeBytes),
        drmProtected: d.drmProtected,
        allowDownload: d.allowDownload,
        royaltyPercentage: num(d.royaltyPercentage),
      }
    : null,
  priceChangeReason: d.priceChangeReason.trim(),
});

/**
 * Add / edit one edition. The fields follow the format: pages and weight for printed books, file
 * details for e-books and audiobooks. Stock is not edited here (it comes in with goods receipts).
 */
export default function VariantDialog({
  open,
  variant,
  suggestedSku,
  lookups,
  onClose,
  save,
}: {
  open: boolean;
  /** null adds a new edition. */
  variant: AdminVariant | null;
  suggestedSku: string;
  lookups: AdminLookups;
  onClose: () => void;
  save: (input: VariantInput) => Promise<unknown>;
}) {
  return (
    <Modal
      open={open}
      title={variant ? `Edit edition ${variant.sku}` : 'Add an edition'}
      description={variant ? undefined : 'Printed editions start with 0 in stock: stock comes in with goods receipts.'}
      onClose={onClose}
      size="max-w-2xl"
    >
      {open && (
        <VariantForm
          key={variant?.id ?? 'new'}
          variant={variant}
          suggestedSku={suggestedSku}
          lookups={lookups}
          onClose={onClose}
          save={save}
        />
      )}
    </Modal>
  );
}

function VariantForm({
  variant,
  suggestedSku,
  lookups,
  onClose,
  save,
}: {
  variant: AdminVariant | null;
  suggestedSku: string;
  lookups: AdminLookups;
  onClose: () => void;
  save: (input: VariantInput) => Promise<unknown>;
}) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(variant, suggestedSku));
  const [errors, setErrors] = useState<Partial<Record<VariantField, string | null>>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [newPublisher, setNewPublisher] = useState(false);
  const [createPublisher] = useCreatePublisherMutation();

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => ({ ...e, [key]: null }));
  };

  const digital = isDigital(draft.formatType);
  // Printed <-> digital cannot change on an existing edition (stock vs file); an ordered edition keeps its format.
  const formats = (Object.keys(FORMAT_LABELS) as FormatType[]).filter(
    (f) =>
      !variant ||
      (isDigital(f) === isDigital(variant.formatType) && (variant.orderCount === 0 || f === variant.formatType)),
  );
  const priceChanged =
    !!variant && (Number(draft.coverPrice) !== variant.coverPrice || Number(draft.salePrice) !== variant.salePrice);
  const cover = Number(draft.coverPrice);
  const sale = Number(draft.salePrice);
  const discount = cover > 0 && sale > 0 && sale < cover ? Math.round((1 - sale / cover) * 100) : 0;

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = toInput(draft);
    const next = validateVariant(input);
    setErrors(next);
    setBanner(null);
    if (hasErrors(next)) return;
    setBusy(true);
    try {
      await save(input);
      onClose();
    } catch (caught) {
      setBanner(routeFieldError(adminError(caught), FIELDS, (f, m) => setErrors((e) => ({ ...e, [f]: m }))));
      setBusy(false);
    }
  };

  return (
    <>
      <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4">
        {banner && (
          <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {banner}
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          <SelectField
            label="Format"
            value={draft.formatType}
            onChange={(e) => {
              const f = e.target.value as FormatType;
              set('formatType', f);
              if (isDigital(f)) set('fileFormat', FILE_FORMATS[f as 'EBOOK' | 'AUDIOBOOK'][0]);
            }}
            error={errors.formatType}
            hint={variant && variant.orderCount > 0 ? 'Ordered: the format cannot change' : undefined}
          >
            {formats.map((f) => (
              <option key={f} value={f}>
                {FORMAT_LABELS[f]}
              </option>
            ))}
          </SelectField>
          <FormField
            label="SKU"
            value={draft.sku}
            maxLength={50}
            onChange={(e) => set('sku', e.target.value.toUpperCase())}
            error={errors.sku}
          />
          <SelectField
            label="Status"
            value={draft.status}
            onChange={(e) => set('status', e.target.value as BookStatus)}
          >
            {(Object.keys(BOOK_STATUS) as BookStatus[]).map((s) => (
              <option key={s} value={s}>
                {BOOK_STATUS[s].label}
              </option>
            ))}
          </SelectField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Cover price (₫)"
            type="number"
            inputMode="numeric"
            min={1000}
            step={1000}
            value={draft.coverPrice}
            onChange={(e) => set('coverPrice', e.target.value)}
            error={errors.coverPrice}
          />
          <FormField
            label="Sale price (₫)"
            type="number"
            inputMode="numeric"
            min={1000}
            step={1000}
            value={draft.salePrice}
            onChange={(e) => set('salePrice', e.target.value)}
            error={errors.salePrice}
            hint={
              sale > 0
                ? `${formatCurrency(sale)}${discount ? ` · ${discount}% off the cover price` : ''}`
                : 'At most the cover price'
            }
          />
        </div>
        {priceChanged && (
          <FormField
            label="Reason for the price change"
            optional
            value={draft.priceChangeReason}
            maxLength={255}
            placeholder="e.g. Autumn sale, new print run…"
            onChange={(e) => set('priceChangeReason', e.target.value)}
            error={errors.priceChangeReason}
            hint="Saved in the price history with your name."
          />
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField
            label="ISBN"
            optional
            value={draft.isbn}
            maxLength={17}
            onChange={(e) => set('isbn', e.target.value)}
            error={errors.isbn}
          />
          <div>
            <SelectField
              label="Publisher"
              optional
              value={draft.publisherId}
              onChange={(e) => set('publisherId', e.target.value)}
            >
              <option value="">— None —</option>
              {lookups.publishers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </SelectField>
            <button
              type="button"
              onClick={() => setNewPublisher(true)}
              className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline"
            >
              <Plus size={12} /> New publisher
            </button>
          </div>
          <FormField
            label="Publication year"
            optional
            type="number"
            min={1000}
            max={2100}
            value={draft.publicationYear}
            onChange={(e) => set('publicationYear', e.target.value)}
            error={errors.publicationYear}
          />
        </div>

        {!digital ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Pages"
              optional
              type="number"
              min={1}
              value={draft.pageCount}
              onChange={(e) => set('pageCount', e.target.value)}
              error={errors.pageCount}
            />
            <FormField
              label="Weight (grams)"
              optional
              type="number"
              min={1}
              value={draft.weightGrams}
              onChange={(e) => set('weightGrams', e.target.value)}
              error={errors.weightGrams}
            />
          </div>
        ) : (
          <fieldset className="space-y-4 rounded-lg border border-charcoal/10 p-4">
            <legend className="px-1 text-sm font-semibold">File</legend>
            <div className="grid gap-4 sm:grid-cols-3">
              <SelectField
                label="File format"
                value={draft.fileFormat}
                onChange={(e) => set('fileFormat', e.target.value as FileFormat)}
                error={errors.fileFormat}
              >
                {FILE_FORMATS[draft.formatType as 'EBOOK' | 'AUDIOBOOK'].map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </SelectField>
              {draft.formatType === 'EBOOK' && (
                <FormField
                  label="Pages"
                  optional
                  type="number"
                  min={1}
                  value={draft.pageCount}
                  onChange={(e) => set('pageCount', e.target.value)}
                  error={errors.pageCount}
                />
              )}
              <FormField
                label="Royalty (%)"
                optional
                type="number"
                min={0}
                max={100}
                step="0.5"
                value={draft.royaltyPercentage}
                onChange={(e) => set('royaltyPercentage', e.target.value)}
                error={errors.royaltyPercentage}
              />
            </div>
            <FormField
              label="File storage key"
              value={draft.fileStorageKey}
              maxLength={500}
              placeholder="ebooks/ten-sach.epub"
              onChange={(e) => set('fileStorageKey', e.target.value)}
              error={errors.fileStorageKey}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Sample file key"
                optional
                value={draft.sampleFileKey}
                maxLength={500}
                onChange={(e) => set('sampleFileKey', e.target.value)}
              />
              <FormField
                label="File size (bytes)"
                optional
                type="number"
                min={0}
                value={draft.fileSizeBytes}
                onChange={(e) => set('fileSizeBytes', e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-x-6">
              <Checkbox checked={draft.drmProtected} onChange={(v) => set('drmProtected', v)}>
                DRM protected
              </Checkbox>
              <Checkbox checked={draft.allowDownload} onChange={(v) => set('allowDownload', v)}>
                Allow download
              </Checkbox>
            </div>
          </fieldset>
        )}

        {variant && variant.stock !== null && (
          <p className="rounded-md bg-charcoal/5 p-3 text-xs text-charcoal/70">
            Stock: {variant.stock} on hand, {variant.reserved} reserved for orders, {variant.available} available. Stock
            changes come in through goods receipts.
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className={buttonClass.secondary}>
            Cancel
          </button>
          <button type="submit" disabled={busy} className={buttonClass.primary}>
            {variant ? 'Save edition' : 'Add edition'}
          </button>
        </div>
      </form>
      <NameDialog
        open={newPublisher}
        title="New publisher"
        label="Publisher name"
        onClose={() => setNewPublisher(false)}
        create={async (name) => {
          const publisher = await createPublisher(name).unwrap();
          set('publisherId', String(publisher.id));
        }}
      />
    </>
  );
}
