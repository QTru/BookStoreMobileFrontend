import { useEffect, useState } from 'react';
import { Loader2, Plus, Search } from 'lucide-react';
import BookCover from '@/components/common/BookCover/BookCover';
import Modal from '@/components/common/Modal/Modal';
import { FORMAT_LABELS } from '@/features/catalogue/catalogueLabels';
import { adminError } from '@/features/admin/adminErrors';
import { buttonClass } from '@/features/admin/adminStyles';
import { MAX_LINES } from '@/features/admin/receiptMath';
import { useGetReceiptVariantsQuery } from '@/features/admin/services/adminApi';
import { formatCurrencyExact } from '@/utils/formatCurrency';
import type { ReceiptVariant } from '@/types/admin.types';

/** Pick the physical editions to receive: search by title, SKU or ISBN, then add them to the receipt. */
export default function ReceiptVariantPicker({
  open,
  onClose,
  supplierId,
  selected,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  /** The supplier's last price for each edition is shown next to it. */
  supplierId: number;
  /** Variant ids already on the receipt. */
  selected: Set<number>;
  onAdd: (variant: ReceiptVariant) => void;
}) {
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    const timer = window.setTimeout(() => setQ(text.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [text]);

  const {
    currentData: variants,
    isFetching,
    error,
    refetch,
  } = useGetReceiptVariantsQuery({ q, supplierId }, { skip: !open });
  const searching = text.trim() !== q || (isFetching && !variants);
  const full = selected.size >= MAX_LINES;

  return (
    <Modal open={open} onClose={onClose} title="Add editions" size="max-w-2xl">
      <label className="relative mb-4 block">
        <span className="sr-only">Search physical editions</span>
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-charcoal/40" />
        <input
          type="search"
          value={text}
          maxLength={200}
          onChange={(event) => setText(event.target.value)}
          placeholder="Title, SKU or ISBN"
          className="w-full rounded-md border border-charcoal/20 bg-white py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
        />
      </label>

      {searching ? (
        <p role="status" className="mb-2 flex items-center gap-2 text-xs text-charcoal/60">
          <Loader2 size={13} className="animate-spin" aria-hidden="true" /> Searching editions…
        </p>
      ) : error ? (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          {adminError(error).message}{' '}
          <button type="button" onClick={() => void refetch()} className="font-semibold underline">
            Try again
          </button>
        </p>
      ) : (
        <ul
          className="max-h-96 divide-y divide-charcoal/10 overflow-y-auto rounded-md border border-charcoal/10"
          aria-label="Physical editions"
        >
          {variants?.map((variant) => {
            const added = selected.has(variant.id);
            return (
              <li key={variant.id} className="flex items-start gap-3 px-3 py-3 hover:bg-forest/[0.03] sm:items-center">
                <BookCover
                  src={variant.coverImageUrl}
                  title={variant.title}
                  iconSize={17}
                  className="w-10 shrink-0 rounded"
                />
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-semibold">{variant.title}</p>
                  <p className="break-words text-xs text-charcoal/60">
                    {variant.sku} · {FORMAT_LABELS[variant.format]}
                  </p>
                  <p className="mt-1 text-xs text-charcoal/60">
                    In stock {variant.stock.toLocaleString()} · available{' '}
                    {(variant.stock - variant.reserved).toLocaleString()} · cover{' '}
                    {formatCurrencyExact(variant.coverPrice)}
                  </p>
                  {variant.lastUnitCost !== null && (
                    <p className="mt-0.5 text-xs text-forest">
                      Last cost from this supplier: {formatCurrencyExact(variant.lastUnitCost)} (discount{' '}
                      {variant.lastDiscount ?? 0}%)
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={full && !added}
                  onClick={() => onAdd(variant)}
                  aria-label={`${added ? 'Add one more copy of' : 'Add'} ${variant.title}, ${variant.sku}`}
                  className={`${buttonClass.secondary} shrink-0 !gap-1 !px-2.5 !py-1.5`}
                >
                  <Plus size={14} aria-hidden="true" /> {added ? 'Add 1' : 'Add'}
                </button>
              </li>
            );
          })}
          {variants?.length === 0 && (
            <li className="py-10 text-center text-sm text-charcoal/60">No physical edition matches your search.</li>
          )}
        </ul>
      )}

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-charcoal/10 pt-4">
        <p className="text-xs text-charcoal/60">
          {full
            ? `Limit of ${MAX_LINES} editions reached. You can still add copies of the ones selected.`
            : variants?.length === 20 && 'Showing the first 20: refine your search to see more.'}
        </p>
        <button type="button" onClick={onClose} className={buttonClass.primary}>
          Done
        </button>
      </div>
    </Modal>
  );
}
