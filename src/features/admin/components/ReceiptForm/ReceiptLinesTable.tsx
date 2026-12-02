import { Trash2 } from 'lucide-react';
import BookCover from '@/components/common/BookCover/BookCover';
import { FORMAT_LABELS } from '@/features/catalogue/catalogueLabels';
import { buttonClass } from '@/features/admin/adminStyles';
import DataTable, { type Column } from '@/features/admin/components/DataTable/DataTable';
import { calculatedCost, MAX_COPIES } from '@/features/admin/receiptMath';
import { formatCurrencyExact } from '@/utils/formatCurrency';
import { unitCostOf, type EditLine } from './receiptLines';

type Field = 'quantity' | 'cover' | 'discount' | 'cost';

const inputClass = (error?: string) =>
  `w-full rounded-md border bg-white px-2 py-2 text-right text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-accent ${
    error ? 'border-red-400' : 'border-charcoal/20'
  }`;

/** The edition lines of a receipt being edited: quantity, prices and the unit cost, each a field. */
export default function ReceiptLinesTable({
  lines,
  errors,
  busy,
  onChange,
  onRemove,
}: {
  lines: EditLine[];
  /** Field errors keyed "<variantId>.<field>". */
  errors: Record<string, string>;
  busy: boolean;
  onChange: (variantId: number, change: Partial<EditLine>) => void;
  onRemove: (variantId: number) => void;
}) {
  const field = (line: EditLine, key: Field, label: string, width: string) => {
    const error = errors[`${line.variantId}.${key}`];
    const errorId = `receipt-${line.variantId}-${key}`;
    // An untouched unit cost shows what the cover price and discount work out to.
    const value = key === 'cost' && !line.manual ? calculatedCost(line.cover, line.discount) : line[key];
    return (
      <div className={`ml-auto ${width}`}>
        <input
          type="number"
          inputMode="decimal"
          aria-label={`${label}: ${line.title}, ${line.sku}`}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          min={key === 'quantity' ? 1 : 0}
          max={key === 'discount' ? 100 : key === 'quantity' ? MAX_COPIES : undefined}
          step={key === 'quantity' ? 1 : 0.01}
          value={Number.isFinite(Number(value)) ? value : ''}
          disabled={busy}
          onChange={(event) =>
            onChange(line.variantId, { [key]: event.target.value, ...(key === 'cost' ? { manual: true } : {}) })
          }
          className={inputClass(error)}
        />
        {error && (
          <p id={errorId} className="mt-1 text-left text-xs text-red-600">
            {error}
          </p>
        )}
      </div>
    );
  };

  const columns: Column<EditLine>[] = [
    {
      key: 'edition',
      header: 'Edition',
      className: 'min-w-52',
      render: (line) => (
        <div className="flex items-start gap-3">
          <BookCover src={line.coverImageUrl} title={line.title} iconSize={14} className="w-8 shrink-0 rounded" />
          <div className="min-w-0">
            <p className="break-words font-semibold">{line.title}</p>
            <p className="break-words text-xs text-charcoal/60">
              {line.sku} · {FORMAT_LABELS[line.format]}
            </p>
            <p className="text-xs text-charcoal/60">In stock: {line.stock.toLocaleString()}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'quantity',
      header: 'Qty',
      className: 'text-right',
      render: (line) => field(line, 'quantity', 'Quantity', 'w-24'),
    },
    {
      key: 'cover',
      header: 'Cover price',
      className: 'text-right',
      render: (line) => field(line, 'cover', 'Cover price', 'w-32'),
    },
    {
      key: 'discount',
      header: 'Discount %',
      className: 'text-right',
      render: (line) => field(line, 'discount', 'Supplier discount', 'w-24'),
    },
    {
      key: 'cost',
      header: 'Unit cost',
      className: 'text-right',
      render: (line) => (
        <>
          {field(line, 'cost', 'Unit cost', 'w-32')}
          {line.manual && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onChange(line.variantId, { manual: false, cost: '' })}
              className="mt-1 text-xs font-semibold text-forest hover:underline"
            >
              Use calculated cost
            </button>
          )}
        </>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      className: 'whitespace-nowrap text-right tabular-nums font-semibold',
      render: (line) => formatCurrencyExact((unitCostOf(line) || 0) * (Number(line.quantity) || 0)),
    },
    {
      key: 'remove',
      header: <span className="sr-only">Remove</span>,
      className: 'w-10',
      render: (line) => (
        <button
          type="button"
          disabled={busy}
          onClick={() => onRemove(line.variantId)}
          aria-label={`Remove ${line.title}, ${line.sku}`}
          className={`${buttonClass.icon} hover:text-red-700`}
        >
          <Trash2 size={17} aria-hidden="true" />
        </button>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={lines}
      rowKey={(line) => line.variantId}
      loading={false}
      caption="Edition lines of the receipt, in VND"
      empty="No editions added yet."
    />
  );
}
