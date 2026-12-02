import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export interface MultiOption {
  value: string;
  label: string;
  /** Indent level (sub-categories under their parent). */
  depth?: number;
}

/**
 * Filter where several values can be picked at once ("any of"): a button showing what is picked and
 * a checkbox list. Nothing picked = all.
 */
export function MultiSelect({
  label,
  values,
  onChange,
  options,
  hint,
}: {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  options: MultiOption[];
  /** Shown at the top of the list, e.g. "A category includes its sub-categories". */
  hint?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const tree = options.some((o) => o.depth);
  const picked = options.filter((o) => values.includes(o.value));
  const summary = picked.length === 0 ? 'All' : picked.length === 1 ? picked[0].label : `${picked.length} selected`;
  const toggle = (value: string) =>
    onChange(values.includes(value) ? values.filter((v) => v !== value) : [...values, value]);

  return (
    <div ref={ref} className="relative flex items-center gap-1.5">
      <span className="whitespace-nowrap text-xs font-semibold text-charcoal/60" id={`${listId}-label`}>
        {label}
      </span>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={`${listId}-label ${listId}-value`}
        className={`flex max-w-48 items-center gap-1 rounded-md border bg-white px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent ${
          picked.length ? 'border-forest/60 font-semibold text-forest' : 'border-charcoal/20'
        }`}
      >
        <span id={`${listId}-value`} className="truncate">
          {summary}
        </span>
        <ChevronDown size={14} className="shrink-0" aria-hidden="true" />
      </button>
      {open && (
        <div
          id={listId}
          role="group"
          aria-labelledby={`${listId}-label`}
          className="absolute left-0 top-full z-30 mt-1 w-64 rounded-lg bg-white py-1 text-sm shadow-xl ring-1 ring-charcoal/10"
        >
          <div className="flex items-center justify-between border-b border-charcoal/10 px-3 py-1.5 text-xs">
            <span className="text-charcoal/50">{values.length ? `${values.length} selected` : 'Any'}</span>
            {values.length > 0 && (
              <button type="button" onClick={() => onChange([])} className="font-semibold text-forest hover:underline">
                Clear
              </button>
            )}
          </div>
          {hint && <p className="px-3 pt-1.5 text-[11px] text-charcoal/50">{hint}</p>}
          <ul className="max-h-72 overflow-y-auto py-1">
            {options.map((o) => {
              const checked = values.includes(o.value);
              return (
                <li key={o.value}>
                  <label
                    className="flex cursor-pointer items-center gap-2 px-3 py-1.5 hover:bg-forest/5 focus-within:bg-forest/10"
                    style={{ paddingLeft: `${0.75 + (o.depth ?? 0) * 1.25}rem` }}
                  >
                    <input type="checkbox" checked={checked} onChange={() => toggle(o.value)} className="sr-only" />
                    <span
                      aria-hidden="true"
                      className={`flex size-4 shrink-0 items-center justify-center rounded border ${
                        checked ? 'border-forest bg-forest text-paper' : 'border-charcoal/30'
                      }`}
                    >
                      {checked && <Check size={12} strokeWidth={3} />}
                    </span>
                    <span className={tree && !o.depth ? 'font-semibold' : ''}>{o.label}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Search box that reports its value 300 ms after typing stops (and at once on Enter or clear). */
export function SearchInput({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
}) {
  const [text, setText] = useState(value);
  const [prev, setPrev] = useState(value);
  // The URL changed from outside (Back, a link): show it.
  if (value !== prev) {
    setPrev(value);
    setText(value);
  }

  useEffect(() => {
    if (text === value) return;
    const timer = window.setTimeout(() => onChange(text.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [text, value, onChange]);

  return (
    <div className="relative w-full sm:w-72">
      <label className="sr-only" htmlFor="admin-search">
        {label}
      </label>
      <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-charcoal/40" />
      <input
        id="admin-search"
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') onChange(text.trim());
        }}
        placeholder={placeholder}
        className="w-full rounded-md border border-charcoal/20 bg-white py-2 pl-9 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-accent [&::-webkit-search-cancel-button]:hidden"
      />
      {text && (
        <button
          type="button"
          onClick={() => {
            setText('');
            onChange('');
          }}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-charcoal/40 hover:text-charcoal"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

/** Compact labelled select for list filters. */
export function FilterSelect<V extends string>({
  label,
  value,
  onChange,
  options,
  selectClassName = '',
}: {
  label: string;
  value: V;
  onChange: (value: V) => void;
  options: { value: V; label: string }[];
  /** Extra classes for the select itself, e.g. "max-w-48" when the options are long names. */
  selectClassName?: string;
}) {
  const id = useId();
  return (
    <div className="flex items-center gap-1.5">
      <label htmlFor={id} className="whitespace-nowrap text-xs font-semibold text-charcoal/60">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as V)}
        className={`rounded-md border bg-white px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent ${
          value ? 'border-forest/60 font-semibold text-forest' : 'border-charcoal/20'
        } ${selectClassName}`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

const dateInputClass =
  'rounded-md border border-charcoal/20 bg-white px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-accent';

/** From / to dates (yyyy-MM-dd, both inclusive) of a list; each limits the other so the range cannot invert. */
export function DateRange({
  from,
  to,
  onChange,
}: {
  from: string;
  to: string;
  onChange: (range: { from: string; to: string }) => void;
}) {
  const fromId = useId();
  const toId = useId();
  return (
    <div role="group" aria-label="Date range" className="flex items-center gap-1.5">
      <label htmlFor={fromId} className="text-xs font-semibold text-charcoal/60">
        From
      </label>
      <input
        id={fromId}
        type="date"
        value={from}
        max={to || undefined}
        onChange={(event) => onChange({ from: event.target.value, to })}
        className={dateInputClass}
      />
      <label htmlFor={toId} className="text-xs font-semibold text-charcoal/60">
        to
      </label>
      <input
        id={toId}
        type="date"
        value={to}
        min={from || undefined}
        onChange={(event) => onChange({ from, to: event.target.value })}
        className={dateInputClass}
      />
    </div>
  );
}

/** Search and filters above a list; "Clear filters" when any is set. */
export function Toolbar({ children, active, onClear }: { children: ReactNode; active: boolean; onClear: () => void }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-white p-3 ring-1 ring-charcoal/10">
      {children}
      {active && (
        <button
          type="button"
          onClick={onClear}
          className="ml-auto text-sm font-semibold text-charcoal/60 underline hover:text-accent"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}

/** "Showing 21–40 of 220 books". */
export function ResultCount({ page, size, total, noun }: { page: number; size: number; total: number; noun: string }) {
  if (total === 0) return null;
  const from = (page - 1) * size + 1;
  const to = Math.min(page * size, total);
  return (
    <p className="mb-2 text-xs text-charcoal/60" aria-live="polite">
      Showing {from}–{to} of {total} {noun}
    </p>
  );
}
