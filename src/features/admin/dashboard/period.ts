/**
 * Periods of the dashboard statistics: a day, a week (Monday first), a month, a quarter, a year, or a custom
 * range. A period is an anchor date plus a kind; days are plain "yyyy-MM-dd" strings in the browser's time zone.
 */
export type PeriodKind = 'day' | 'week' | 'month' | 'quarter' | 'year' | 'custom';

export const PERIOD_KINDS: { kind: PeriodKind; label: string }[] = [
  { kind: 'day', label: 'Day' },
  { kind: 'week', label: 'Week' },
  { kind: 'month', label: 'Month' },
  { kind: 'quarter', label: 'Quarter' },
  { kind: 'year', label: 'Year' },
  { kind: 'custom', label: 'Custom' },
];

/** The server answers at most this many days (AdminStatsService.MAX_DAYS). */
export const MAX_RANGE_DAYS = 366;

export interface DayRange {
  from: string;
  to: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function toIso(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "2026-11-25" -> local date; null for anything else (including 2026-02-31). */
export function parseIso(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return toIso(d) === s ? d : null;
}

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const monthStart = (y: number, m: number) => new Date(y, m, 1);
const monthEnd = (y: number, m: number) => new Date(y, m + 1, 0);

export function daysBetween(from: string, to: string): number {
  const a = parseIso(from);
  const b = parseIso(to);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86_400_000) + 1;
}

/** Monday of the week of d. */
function mondayOf(d: Date): Date {
  return addDays(d, -((d.getDay() + 6) % 7));
}

/** The calendar period of the kind that contains the anchor (custom: the anchor day). */
export function periodRange(kind: PeriodKind, anchor: Date): DayRange {
  const y = anchor.getFullYear();
  const m = anchor.getMonth();
  switch (kind) {
    case 'week': {
      const monday = mondayOf(anchor);
      return { from: toIso(monday), to: toIso(addDays(monday, 6)) };
    }
    case 'month':
      return { from: toIso(monthStart(y, m)), to: toIso(monthEnd(y, m)) };
    case 'quarter': {
      const first = m - (m % 3);
      return { from: toIso(monthStart(y, first)), to: toIso(monthEnd(y, first + 2)) };
    }
    case 'year':
      return { from: toIso(monthStart(y, 0)), to: toIso(monthEnd(y, 11)) };
    default:
      return { from: toIso(anchor), to: toIso(anchor) };
  }
}

/** Move the anchor by whole periods (negative = earlier). */
export function shiftAnchor(kind: PeriodKind, anchor: Date, steps: number): Date {
  const y = anchor.getFullYear();
  const m = anchor.getMonth();
  switch (kind) {
    case 'week':
      return addDays(anchor, 7 * steps);
    case 'month':
      return monthStart(y, m + steps);
    case 'quarter':
      return monthStart(y, m - (m % 3) + 3 * steps);
    case 'year':
      return monthStart(y + steps, 0);
    default:
      return addDays(anchor, steps);
  }
}

/** The days to ask the server for: the period, but never past today (the future has no sales). */
export function effectiveRange(range: DayRange, today: Date): DayRange {
  const t = toIso(today);
  return { from: range.from, to: range.to > t ? t : range.to };
}

/** The period of equal length right before the range (what the server compares against). */
export function previousRange(range: DayRange): DayRange {
  const from = parseIso(range.from);
  if (!from) return range;
  const days = daysBetween(range.from, range.to);
  const to = addDays(from, -1);
  return { from: toIso(addDays(to, -(days - 1))), to: toIso(to) };
}

/** ISO 8601 week number (the week with the year's first Thursday is week 1). */
function isoWeek(d: Date): number {
  const thursday = addDays(mondayOf(d), 3);
  const firstThursday = mondayOf(new Date(thursday.getFullYear(), 0, 4));
  return 1 + Math.round((mondayOf(thursday).getTime() - firstThursday.getTime()) / (7 * 86_400_000));
}

const dayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const dayMonthYear = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const weekdayDate = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const monthYear = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' });

export function formatDay(iso: string): string {
  const d = parseIso(iso);
  return d ? dayMonthYear.format(d) : iso;
}

/** "Wed 25 Nov 2026", "Week 48 · 23 Nov – 29 Nov 2026", "November 2026", "Q4 2026", "2026". */
export function periodLabel(kind: PeriodKind, anchor: Date): string {
  const range = periodRange(kind, anchor);
  const from = parseIso(range.from)!;
  const to = parseIso(range.to)!;
  switch (kind) {
    case 'day':
      return weekdayDate.format(anchor);
    case 'week':
      return `Week ${isoWeek(from)} · ${dayMonth.format(from)} – ${dayMonthYear.format(to)}`;
    case 'month':
      return monthYear.format(anchor);
    case 'quarter':
      return `Q${Math.floor(anchor.getMonth() / 3) + 1} ${anchor.getFullYear()}`;
    case 'year':
      return String(anchor.getFullYear());
    default:
      return `${dayMonthYear.format(from)} – ${dayMonthYear.format(to)}`;
  }
}

/** Short label of a chart point; the bucket tells what one point stands for. */
export function pointLabel(at: string, bucket: 'HOUR' | 'DAY' | 'WEEK' | 'MONTH'): string {
  if (bucket === 'HOUR') return `${at.slice(11, 13)}:00`;
  const d = parseIso(at.slice(0, 10));
  if (!d) return at;
  if (bucket === 'MONTH') return new Intl.DateTimeFormat('en-GB', { month: 'short', year: '2-digit' }).format(d);
  return dayMonth.format(d);
}

/** Longer label for tooltips ("Week of 23 Nov 2026", "November 2026", "14:00 – 15:00"). */
export function pointTitle(at: string, bucket: 'HOUR' | 'DAY' | 'WEEK' | 'MONTH'): string {
  const d = parseIso(at.slice(0, 10));
  if (!d) return at;
  switch (bucket) {
    case 'HOUR': {
      const h = Number(at.slice(11, 13));
      return `${dayMonthYear.format(d)}, ${pad(h)}:00 – ${pad((h + 1) % 24)}:00`;
    }
    case 'WEEK':
      return `Week of ${dayMonthYear.format(d)}`;
    case 'MONTH':
      return monthYear.format(d);
    default:
      return weekdayDate.format(d);
  }
}
