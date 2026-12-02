import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import Modal from '@/components/common/Modal/Modal';
import FormField from '@/components/common/FormField/FormField';
import SelectField from '@/components/common/SelectField/SelectField';
import Checkbox from '@/components/common/Checkbox/Checkbox';
import Button from '@/components/common/Button/Button';
import { formatCurrency } from '@/utils/formatCurrency';
import { FORMAT_LABELS } from '@/features/catalogue/catalogueLabels';
import { colors } from '@/styles/colors';
import type { FormatType } from '@/types/catalogue.types';
import type { FileFormat } from '@/types/bookDetail.types';
import type { AdminLookups, AdminVariant, BookStatus, VariantInput } from '@/types/admin.types';
import { useCreatePublisherMutation } from '../../services/adminApi';
import { hasErrors, validateVariant, type VariantField } from '../../adminValidation';
import { adminError, routeFieldError } from '../../adminErrors';
import { BOOK_STATUS } from '../../adminLabels';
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
 * Add / edit one edition (bottom sheet). The fields follow the format: pages and weight for printed books, file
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
      variant="sheet"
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

  const submit = async () => {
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
      <View style={{ gap: 16 }}>
        {banner && (
          <Text
            accessibilityRole="alert"
            style={{ borderRadius: 6, backgroundColor: colors.red50, padding: 12, fontSize: 13, color: colors.red700 }}
          >
            {banner}
          </Text>
        )}
        <SelectField
          label="Format"
          value={draft.formatType}
          options={formats.map((f) => ({ value: f, label: FORMAT_LABELS[f] }))}
          onValueChange={(v) => {
            const f = v as FormatType;
            set('formatType', f);
            if (isDigital(f)) set('fileFormat', FILE_FORMATS[f as 'EBOOK' | 'AUDIOBOOK'][0]);
          }}
          error={errors.formatType}
          hint={variant && variant.orderCount > 0 ? 'Ordered: the format cannot change' : undefined}
        />
        <FormField
          label="SKU"
          value={draft.sku}
          maxLength={50}
          autoCapitalize="characters"
          autoCorrect={false}
          onChangeText={(t) => set('sku', t.toUpperCase())}
          error={errors.sku}
        />
        <SelectField
          label="Status"
          value={draft.status}
          options={(Object.keys(BOOK_STATUS) as BookStatus[]).map((s) => ({ value: s, label: BOOK_STATUS[s].label }))}
          onValueChange={(v) => set('status', v as BookStatus)}
        />

        <FormField
          label="Cover price (₫)"
          keyboardType="number-pad"
          value={draft.coverPrice}
          onChangeText={(t) => set('coverPrice', t)}
          error={errors.coverPrice}
        />
        <FormField
          label="Sale price (₫)"
          keyboardType="number-pad"
          value={draft.salePrice}
          onChangeText={(t) => set('salePrice', t)}
          error={errors.salePrice}
          hint={
            sale > 0
              ? `${formatCurrency(sale)}${discount ? ` · ${discount}% off the cover price` : ''}`
              : 'At most the cover price'
          }
        />
        {priceChanged && (
          <FormField
            label="Reason for the price change"
            optional
            value={draft.priceChangeReason}
            maxLength={255}
            placeholder="e.g. Autumn sale, new print run…"
            onChangeText={(t) => set('priceChangeReason', t)}
            error={errors.priceChangeReason}
            hint="Saved in the price history with your name."
          />
        )}

        <FormField
          label="ISBN"
          optional
          value={draft.isbn}
          maxLength={17}
          autoCorrect={false}
          onChangeText={(t) => set('isbn', t)}
          error={errors.isbn}
        />
        <View style={{ gap: 6 }}>
          <SelectField
            label="Publisher"
            optional
            value={draft.publisherId}
            options={[
              { value: '', label: '— None —' },
              ...lookups.publishers.map((p) => ({ value: String(p.id), label: p.name })),
            ]}
            onValueChange={(v) => set('publisherId', v)}
          />
          <Pressable
            onPress={() => setNewPublisher(true)}
            accessibilityRole="button"
            hitSlop={8}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}
          >
            <Plus size={14} color={colors.forest} />
            <Text style={{ fontSize: 13, fontWeight: '700', color: colors.forest }}>New publisher</Text>
          </Pressable>
        </View>
        <FormField
          label="Publication year"
          optional
          keyboardType="number-pad"
          maxLength={4}
          value={draft.publicationYear}
          onChangeText={(t) => set('publicationYear', t)}
          error={errors.publicationYear}
        />

        {!digital ? (
          <>
            <FormField
              label="Pages"
              optional
              keyboardType="number-pad"
              value={draft.pageCount}
              onChangeText={(t) => set('pageCount', t)}
              error={errors.pageCount}
            />
            <FormField
              label="Weight (grams)"
              optional
              keyboardType="number-pad"
              value={draft.weightGrams}
              onChangeText={(t) => set('weightGrams', t)}
              error={errors.weightGrams}
            />
          </>
        ) : (
          <View
            style={{ gap: 16, borderRadius: 10, borderWidth: 1, borderColor: colors.charcoal10, padding: 14 }}
          >
            <Text style={{ fontSize: 14, fontWeight: '700', color: colors.charcoal }}>File</Text>
            <SelectField
              label="File format"
              value={draft.fileFormat}
              options={FILE_FORMATS[draft.formatType as 'EBOOK' | 'AUDIOBOOK'].map((f) => ({ value: f, label: f }))}
              onValueChange={(v) => set('fileFormat', v as FileFormat)}
              error={errors.fileFormat}
            />
            {draft.formatType === 'EBOOK' && (
              <FormField
                label="Pages"
                optional
                keyboardType="number-pad"
                value={draft.pageCount}
                onChangeText={(t) => set('pageCount', t)}
                error={errors.pageCount}
              />
            )}
            <FormField
              label="Royalty (%)"
              optional
              keyboardType="decimal-pad"
              value={draft.royaltyPercentage}
              onChangeText={(t) => set('royaltyPercentage', t)}
              error={errors.royaltyPercentage}
            />
            <FormField
              label="File storage key"
              value={draft.fileStorageKey}
              maxLength={500}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="ebooks/ten-sach.epub"
              onChangeText={(t) => set('fileStorageKey', t)}
              error={errors.fileStorageKey}
            />
            <FormField
              label="Sample file key"
              optional
              value={draft.sampleFileKey}
              maxLength={500}
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={(t) => set('sampleFileKey', t)}
            />
            <FormField
              label="File size (bytes)"
              optional
              keyboardType="number-pad"
              value={draft.fileSizeBytes}
              onChangeText={(t) => set('fileSizeBytes', t)}
            />
            <View>
              <Checkbox checked={draft.drmProtected} onChange={(v) => set('drmProtected', v)}>
                DRM protected
              </Checkbox>
              <Checkbox checked={draft.allowDownload} onChange={(v) => set('allowDownload', v)}>
                Allow download
              </Checkbox>
            </View>
          </View>
        )}

        {variant && variant.stock !== null && (
          <Text style={{ borderRadius: 6, backgroundColor: colors.charcoal10, padding: 12, fontSize: 12, color: colors.charcoal70 }}>
            Stock: {variant.stock} on hand, {variant.reserved} reserved for orders, {variant.available} available. Stock
            changes come in through goods receipts.
          </Text>
        )}

        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
          <Button variant="outline" onPress={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onPress={() => void submit()} loading={busy}>
            {variant ? 'Save edition' : 'Add edition'}
          </Button>
        </View>
      </View>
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
