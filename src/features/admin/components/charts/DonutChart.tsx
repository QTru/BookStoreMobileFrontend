import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { ChartEmpty } from './ChartTooltip';

export interface Slice {
  key: string;
  label: string;
  value: number;
  color: string;
  /** Where the legend entry goes when clicked (optional). */
  to?: string;
}

/**
 * A donut with its legend beside it. The legend names every slice with its figure (colour is never the only
 * clue) and its entries can link to the matching list. Hovering a slice or hovering / focusing its
 * legend entry highlights both; details stay in the legend so the centre is always readable.
 * Slices start at 12 o'clock and run clockwise from largest to smallest, matching the legend.
 */
export default function DonutChart({
  slices,
  format,
  centre,
  unit,
  ariaLabel,
}: {
  slices: Slice[];
  /** How a slice value is written in the legend. */
  format: (value: number) => string;
  /** Text in the hole (e.g. the total). */
  centre?: ReactNode;
  /** Accessible label for the values in the legend, e.g. "Orders". */
  unit?: string;
  ariaLabel: string;
}) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [focusedKey, setFocusedKey] = useState<string | null>(null);
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  if (total === 0) return <ChartEmpty />;
  // Sort a copy: keep each slice's colour / link and leave the caller's data untouched.
  // Equal values retain their input order; zero-value entries stay at the end of the legend.
  const ordered = [...slices].sort((a, b) => b.value - a.value);
  const drawn = ordered.filter((s) => s.value > 0);
  const selectedKey = hoveredKey ?? focusedKey;
  // A refetch can remove the highlighted slice while the pointer / focus stays where it was.
  const activeKey = drawn.some((s) => s.key === selectedKey) ? selectedKey : null;

  return (
    <div className="grid h-full items-center justify-items-center gap-5 sm:grid-cols-2">
      <div className="relative size-48 shrink-0" role="img" aria-label={ariaLabel}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={drawn}
              dataKey="value"
              nameKey="label"
              startAngle={90}
              endAngle={-270}
              innerRadius="62%"
              outerRadius="100%"
              paddingAngle={drawn.length > 1 ? 1.5 : 0}
              stroke="none"
              isAnimationActive={false}
              onMouseEnter={(_slice: unknown, index: number) => setHoveredKey(drawn[index]?.key ?? null)}
              onMouseLeave={() => setHoveredKey(null)}
            >
              {drawn.map((s) => (
                <Cell key={s.key} fill={s.color} opacity={activeKey !== null && activeKey !== s.key ? 0.35 : 1} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        {centre && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            {centre}
          </div>
        )}
      </div>
      <ul className="w-full max-w-60 min-w-0 space-y-1 text-sm sm:w-52 sm:justify-self-center">
        {ordered.map((s) => {
          const highlighted = activeKey === s.key;
          const rowClass = `flex items-center gap-2 rounded px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            highlighted ? 'bg-forest/10' : 'hover:bg-charcoal/5'
          }`;
          const row = (
            <>
              <span className="size-3 shrink-0 rounded-sm" style={{ backgroundColor: s.color }} aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className={`block truncate ${highlighted ? 'text-forest' : 'text-charcoal/80'}`}>{s.label}</span>
                <span className="block text-xs tabular-nums text-charcoal/60">
                  <span className="font-semibold text-charcoal">{format(s.value)}</span> ·{' '}
                  {((s.value / total) * 100).toFixed(1)}%
                </span>
              </span>
            </>
          );
          return (
            <li
              key={s.key}
              onMouseEnter={() => setHoveredKey(s.key)}
              onMouseLeave={() => setHoveredKey(null)}
              onFocus={() => setFocusedKey(s.key)}
              onBlur={() => setFocusedKey(null)}
            >
              {s.to ? (
                <Link to={s.to} className={rowClass} title={s.label}>
                  {row}
                  {unit && <span className="sr-only">{unit}</span>}
                </Link>
              ) : (
                <div tabIndex={0} className={rowClass} title={s.label}>
                  {row}
                  {unit && <span className="sr-only">{unit}</span>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
