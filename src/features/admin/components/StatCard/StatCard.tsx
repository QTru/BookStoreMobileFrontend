import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from 'lucide-react';

/** Change against the previous period: null when there is nothing to compare with. */
function change(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / previous) * 100;
}

function Delta({ current, previous, hint }: { current: number; previous: number; hint: string }) {
  const pct = change(current, previous);
  if (pct === null) {
    return (
      <p className="mt-1 text-xs text-charcoal/50" title={hint}>
        New · none before
      </p>
    );
  }
  // one decimal for small changes, whole numbers (with thousands separators) for big ones
  const rounded = Math.abs(pct) >= 100 ? Math.round(pct) : Math.round(pct * 10) / 10;
  const Icon = rounded > 0 ? ArrowUpRight : rounded < 0 ? ArrowDownRight : Minus;
  const tone = rounded > 0 ? 'text-forest' : rounded < 0 ? 'text-red-600' : 'text-charcoal/50';
  return (
    <p className={`mt-1 flex items-center gap-0.5 text-xs font-semibold ${tone}`} title={hint}>
      <Icon size={14} aria-hidden="true" />
      {Math.abs(rounded).toLocaleString('en')}%<span className="ml-1 font-normal text-charcoal/50">vs before</span>
    </p>
  );
}

/** A figure with its label, optionally compared with the previous period, optionally a link. */
export default function StatCard({
  icon: Icon,
  label,
  value,
  to,
  tone = 'text-forest',
  compare,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  to?: string;
  tone?: string;
  compare?: { current: number; previous: number; hint: string };
}) {
  const body = (
    <>
      <Icon size={20} className={tone} aria-hidden="true" />
      <p className="mt-2 text-xl font-bold tabular-nums sm:text-2xl">{value}</p>
      <p className="text-xs text-charcoal/60">{label}</p>
      {compare && <Delta {...compare} />}
    </>
  );
  const box = 'rounded-lg bg-white p-4 ring-1 ring-charcoal/10';
  return to ? (
    <Link to={to} className={`${box} transition-shadow hover:shadow-md`}>
      {body}
    </Link>
  ) : (
    <div className={box}>{body}</div>
  );
}
