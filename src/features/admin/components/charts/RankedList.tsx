import { Link } from 'react-router-dom';
import { ChartEmpty } from './ChartTooltip';
import { CHART } from './chartTheme';

export interface RankedItem {
  key: string | number;
  label: string;
  /** Second line under the label. */
  detail?: string;
  value: number;
  /** The figure written at the end of the bar. */
  display: string;
  to?: string;
}

/**
 * A ranking drawn as bars: long names (book titles) get a full line each, which a chart axis could not give them,
 * and every row can link to its page.
 */
export default function RankedList({ items, color = CHART.revenue }: { items: RankedItem[]; color?: string }) {
  if (items.length === 0) return <ChartEmpty />;
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ol className="space-y-3">
      {items.map((item, index) => {
        const head = (
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="w-4 shrink-0 text-right text-xs tabular-nums text-charcoal/40">{index + 1}</span>
              <span className="truncate font-semibold group-hover:text-accent">{item.label}</span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums">{item.display}</span>
          </div>
        );
        const bar = (
          <div className="mt-1 flex items-center gap-2 pl-6">
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-charcoal/5">
              <span
                className="block h-full rounded-full"
                style={{ width: `${(item.value / max) * 100}%`, backgroundColor: color }}
              />
            </span>
            {item.detail && <span className="shrink-0 text-xs text-charcoal/50">{item.detail}</span>}
          </div>
        );
        return (
          <li key={item.key}>
            {item.to ? (
              <Link to={item.to} className="group block">
                {head}
                {bar}
              </Link>
            ) : (
              <div className="group">
                {head}
                {bar}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
