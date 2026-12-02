import type { ReactNode } from 'react';

export interface TooltipRow {
  label: string;
  value: ReactNode;
  color?: string;
}

/** The small card shown while hovering a chart: a title and one row per value. */
export function ChartTooltip({ title, rows }: { title?: ReactNode; rows: TooltipRow[] }) {
  return (
    <div className="rounded-md bg-white px-3 py-2 text-sm shadow-lg ring-1 ring-charcoal/15">
      {title && <p className="mb-1 font-semibold">{title}</p>}
      <ul className="space-y-0.5">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-charcoal/70">
              {r.color && (
                <span className="size-2.5 rounded-sm" style={{ backgroundColor: r.color }} aria-hidden="true" />
              )}
              {r.label}
            </span>
            <span className="font-semibold tabular-nums">{r.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Shown in place of a chart when the period has nothing to draw. */
export function ChartEmpty({ children = 'No data in this period.' }: { children?: ReactNode }) {
  return <p className="flex h-40 items-center justify-center text-sm text-charcoal/50">{children}</p>;
}
