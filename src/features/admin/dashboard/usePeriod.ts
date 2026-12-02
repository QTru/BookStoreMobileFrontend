import { useCallback, useState } from 'react';
import { useListParams } from '@/features/admin/hooks/useListParams';
import {
  MAX_RANGE_DAYS,
  PERIOD_KINDS,
  daysBetween,
  effectiveRange,
  parseIso,
  periodLabel,
  periodRange,
  shiftAnchor,
  toIso,
  type DayRange,
  type PeriodKind,
} from './period';

const DEFAULTS = { range: 'month', date: '', from: '', to: '' };

const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

/**
 * The period chosen on the dashboard, kept in the URL: ?range=quarter&date=2026-08-15, or
 * ?range=custom&from=2026-10-01&to=2026-11-20. No params means the current month.
 */
export function usePeriod() {
  const { values, update } = useListParams(DEFAULTS);
  const [today] = useState(startOfToday);

  const kind: PeriodKind = PERIOD_KINDS.some((k) => k.kind === values.range) ? (values.range as PeriodKind) : 'month';
  const parsedAnchor = parseIso(values.date);
  const anchor = parsedAnchor && parsedAnchor <= today ? parsedAnchor : today;

  let range: DayRange;
  let error: string | null = null;
  if (kind === 'custom') {
    const from = parseIso(values.from) ? values.from : toIso(new Date(today.getFullYear(), today.getMonth(), 1));
    const to = parseIso(values.to) ? values.to : toIso(today);
    range = { from, to };
    if (from > to) error = 'The start date is after the end date.';
    else if (daysBetween(from, to) > MAX_RANGE_DAYS) error = `Pick at most ${MAX_RANGE_DAYS} days.`;
  } else {
    range = periodRange(kind, anchor);
  }

  const nextStart = kind === 'custom' ? null : periodRange(kind, shiftAnchor(kind, anchor, 1)).from;
  const canNext = nextStart !== null && nextStart <= toIso(today);

  const setKind = useCallback(
    (next: PeriodKind) => {
      if (next === 'custom') {
        const shown = effectiveRange(range, today);
        update({ range: next, date: '', from: shown.from, to: shown.to });
      } else {
        // keep the day being looked at: the end of a custom range, otherwise the current anchor
        const keep = kind === 'custom' ? parseIso(effectiveRange(range, today).to) : anchor;
        update({ range: next, date: keep && toIso(keep) !== toIso(today) ? toIso(keep) : '', from: '', to: '' });
      }
    },
    [anchor, kind, range, today, update],
  );

  const step = useCallback(
    (steps: number) => {
      const moved = shiftAnchor(kind, anchor, steps);
      update({ date: toIso(moved) === toIso(today) ? '' : toIso(moved) });
    },
    [anchor, kind, today, update],
  );

  return {
    kind,
    label: kind === 'custom' ? '' : periodLabel(kind, anchor),
    /** The calendar period (may end in the future). */
    range,
    /** What to ask the server: the period up to today; null while a custom range is invalid. */
    query: error ? null : effectiveRange(range, today),
    error,
    todayIso: toIso(today),
    canNext,
    /** True when the period includes today, so its end is cut at today. */
    isOngoing: range.to > toIso(today),
    setKind,
    step,
    setCustom: (patch: Partial<DayRange>) => update({ from: patch.from ?? range.from, to: patch.to ?? range.to }),
    goToday: () => update({ date: '' }),
  };
}
