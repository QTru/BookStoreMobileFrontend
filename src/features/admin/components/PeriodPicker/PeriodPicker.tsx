import { useId } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PERIOD_KINDS, type PeriodKind } from '@/features/admin/dashboard/period';
import type { usePeriod } from '@/features/admin/dashboard/usePeriod';

type Period = ReturnType<typeof usePeriod>;

const dateInput =
  'rounded-md border border-charcoal/20 bg-white px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-accent';

/**
 * Chooses what the dashboard shows: a day, week, month, quarter or year (with ‹ › to move to the previous or
 * next one) or a custom range of days.
 */
export default function PeriodPicker({ period }: { period: Period }) {
  const fromId = useId();
  const toId = useId();
  const { kind, label, range, error, todayIso, canNext } = period;

  return (
    <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3">
      <div role="radiogroup" aria-label="Period" className="flex rounded-lg bg-white p-1 ring-1 ring-charcoal/10">
        {PERIOD_KINDS.map((k) => (
          <button
            key={k.kind}
            type="button"
            role="radio"
            aria-checked={kind === k.kind}
            onClick={() => period.setKind(k.kind as PeriodKind)}
            className={`rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${
              kind === k.kind ? 'bg-forest text-paper' : 'text-charcoal/70 hover:bg-forest/5'
            }`}
          >
            {k.label}
          </button>
        ))}
      </div>

      {kind === 'custom' ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <label htmlFor={fromId} className="text-sm font-semibold text-charcoal/60">
            From
          </label>
          <input
            id={fromId}
            type="date"
            value={range.from}
            max={range.to < todayIso ? range.to : todayIso}
            onChange={(e) => e.target.value && period.setCustom({ from: e.target.value })}
            className={dateInput}
          />
          <label htmlFor={toId} className="text-sm font-semibold text-charcoal/60">
            to
          </label>
          <input
            id={toId}
            type="date"
            value={range.to}
            min={range.from}
            max={todayIso}
            onChange={(e) => e.target.value && period.setCustom({ to: e.target.value })}
            className={dateInput}
          />
        </div>
      ) : (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => period.step(-1)}
            aria-label={`Previous ${kind}`}
            className="rounded-md p-1.5 text-charcoal/70 ring-1 ring-charcoal/10 hover:bg-forest/5"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <span aria-live="polite" className="min-w-44 px-2 text-center text-sm font-semibold">
            {label}
          </span>
          <button
            type="button"
            onClick={() => period.step(1)}
            disabled={!canNext}
            aria-label={`Next ${kind}`}
            className="rounded-md p-1.5 text-charcoal/70 ring-1 ring-charcoal/10 hover:bg-forest/5 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          {canNext && (
            <button
              type="button"
              onClick={period.goToday}
              className="ml-1 rounded-md px-2 py-1.5 text-sm font-semibold text-forest hover:underline"
            >
              Current {kind}
            </button>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm font-semibold text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
