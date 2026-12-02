import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Inbox } from 'lucide-react';
import type { SortItem } from '../../sorting';

export interface Column<T> {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  /** Extra classes for both the header and the cells (width, alignment, hide on mobile...). */
  className?: string;
  /** Makes the header clickable to sort by this key (as the server names it). */
  sortKey?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string | number;
  loading: boolean;
  /** Shown when there are no rows (after loading). */
  empty: ReactNode;
  caption: string;
  /** Rows refreshing in the background: dimmed, still readable. */
  fetching?: boolean;
  /** Current sort (several columns: the first matters most). */
  sort?: SortItem[];
  /** A sortable header was clicked. */
  onSort?: (key: string) => void;
}

function SortHeader({
  label,
  sortKey,
  sort,
  onSort,
}: {
  label: ReactNode;
  sortKey: string;
  sort: SortItem[];
  onSort: (key: string) => void;
}) {
  const index = sort.findIndex((s) => s.key === sortKey);
  const item = index === -1 ? null : sort[index];
  const Icon = !item ? ArrowUpDown : item.dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <button
      type="button"
      onClick={() => onSort(sortKey)}
      title={!item ? 'Sort ascending' : item.dir === 'asc' ? 'Sort descending' : 'Stop sorting by this column'}
      className={`group inline-flex items-center gap-1 uppercase tracking-wide hover:text-charcoal ${
        item ? 'text-forest' : ''
      }`}
    >
      {label}
      <Icon size={13} className={item ? '' : 'opacity-30 group-hover:opacity-70'} aria-hidden="true" />
      {item && sort.length > 1 && (
        <span className="rounded-full bg-forest px-1 text-[10px] leading-4 text-paper" aria-hidden="true">
          {index + 1}
        </span>
      )}
    </button>
  );
}

/**
 * Plain admin table: header row (sortable columns are buttons), skeleton rows while loading, an empty
 * state, and a horizontal scroll on narrow screens instead of squeezing the columns.
 */
export default function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading,
  empty,
  caption,
  fetching,
  sort = [],
  onSort,
}: DataTableProps<T>) {
  return (
    // relative: the screen-reader-only (absolute) header cells stay inside this box instead of widening the page.
    <div className="relative overflow-x-auto rounded-lg bg-white ring-1 ring-charcoal/10">
      <table className={`w-full min-w-[720px] text-left text-sm ${fetching ? 'opacity-60' : ''}`}>
        <caption className="sr-only">
          {caption}
          {onSort && '. Column headers with arrows sort the table; several columns can be sorted at once.'}
        </caption>
        <thead className="border-b border-charcoal/10 bg-charcoal/[0.03] text-xs uppercase tracking-wide text-charcoal/60">
          <tr>
            {columns.map((c) => {
              const item = c.sortKey ? sort.find((s) => s.key === c.sortKey) : undefined;
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={item ? (item.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                  className={`px-3 py-2.5 font-semibold ${c.className ?? ''}`}
                >
                  {c.sortKey && onSort ? (
                    <SortHeader label={c.header} sortKey={c.sortKey} sort={sort} onSort={onSort} />
                  ) : (
                    c.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-charcoal/10">
          {loading
            ? Array.from({ length: 6 }, (_, i) => (
                <tr key={i}>
                  {columns.map((c) => (
                    <td key={c.key} className="px-3 py-3">
                      <div className="h-4 animate-pulse rounded bg-charcoal/10" />
                    </td>
                  ))}
                </tr>
              ))
            : rows?.map((row) => (
                <tr key={rowKey(row)} className="align-middle hover:bg-forest/[0.03]">
                  {columns.map((c) => (
                    <td key={c.key} className={`px-3 py-2.5 ${c.className ?? ''}`}>
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
        </tbody>
      </table>
      {!loading && rows?.length === 0 && (
        <div className="flex flex-col items-center gap-2 px-4 py-12 text-center text-sm text-charcoal/60">
          <Inbox size={32} className="text-forest/40" />
          {empty}
        </div>
      )}
    </div>
  );
}
