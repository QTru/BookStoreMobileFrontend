import { Check } from 'lucide-react';

export interface StatusChipOption<V extends string> {
  value: V;
  label: string;
  /** How many rows have this status (shown when the page knows it). */
  count?: number;
}

const chipClass = (active: boolean) =>
  `flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors ${
    active ? 'bg-forest text-paper' : 'bg-white text-charcoal/70 ring-1 ring-charcoal/10 hover:bg-forest/5'
  }`;

const countClass = (active: boolean) => `rounded-full px-1.5 text-xs ${active ? 'bg-paper/20' : 'bg-charcoal/10'}`;

/**
 * A row of status chips above a list. Several can be on at once ("any of"); "All" clears them. The picked
 * statuses are the page's filter, so they come in as `selected` and go out through `onChange`.
 */
export default function StatusChips<V extends string>({
  label,
  options,
  selected,
  onChange,
  totalCount,
}: {
  label: string;
  options: StatusChipOption<V>[];
  selected: V[];
  onChange: (selected: V[]) => void;
  /** The count shown on "All". */
  totalCount?: number;
}) {
  const none = selected.length === 0;
  const toggle = (value: V) =>
    onChange(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]);

  return (
    <div role="group" aria-label={label} className="mb-3 flex gap-1 overflow-x-auto pb-1">
      <button type="button" aria-pressed={none} onClick={() => onChange([])} className={chipClass(none)}>
        All {totalCount !== undefined && <span className={countClass(none)}>{totalCount}</span>}
      </button>
      {options.map((option) => {
        const active = selected.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => toggle(option.value)}
            className={chipClass(active)}
          >
            {active && <Check size={14} aria-hidden="true" />}
            {option.label}
            {option.count !== undefined && <span className={countClass(active)}>{option.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
