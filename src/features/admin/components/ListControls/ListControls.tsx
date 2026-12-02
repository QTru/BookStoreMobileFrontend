import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react-native';
import Modal from '@/components/common/Modal/Modal';
import Button from '@/components/common/Button/Button';
import Checkbox from '@/components/common/Checkbox/Checkbox';
import SelectField from '@/components/common/SelectField/SelectField';
import { FieldShell, inputStyle } from '@/components/common/FormField/FormField';
import DateField from '@/features/admin/components/DateField/DateField';
import { formatSort, parseSort } from '@/features/admin/sorting';
import { colors } from '@/styles/colors';

export interface MultiOption {
  value: string;
  label: string;
  /** Indent level (sub-categories under their parent). */
  depth?: number;
}

/**
 * Filter where several values can be picked at once ("any of"): a field showing what is picked that opens a
 * bottom sheet with a checkbox list. Nothing picked = all.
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
  const tree = options.some((o) => o.depth);
  const picked = options.filter((o) => values.includes(o.value));
  const summary = picked.length === 0 ? 'All' : picked.length === 1 ? picked[0]!.label : `${picked.length} selected`;
  const toggle = (value: string) => onChange(values.includes(value) ? values.filter((v) => v !== value) : [...values, value]);

  return (
    <FieldShell label={label}>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${summary}`}
        style={[inputStyle(null), { flexDirection: 'row', alignItems: 'center', gap: 8 }, picked.length ? { borderColor: colors.forest40 } : null]}
      >
        <Text numberOfLines={1} style={{ flex: 1, fontSize: 15, color: picked.length ? colors.forest : colors.charcoal, fontWeight: picked.length ? '600' : '400' }}>
          {summary}
        </Text>
        <ChevronDown size={16} color={colors.charcoal50} />
      </Pressable>
      <Modal open={open} title={label} description={hint} onClose={() => setOpen(false)} variant="sheet">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ fontSize: 12, color: colors.charcoal50 }}>{values.length ? `${values.length} selected` : 'Any'}</Text>
          {values.length > 0 && (
            <Pressable onPress={() => onChange([])} accessibilityRole="button" hitSlop={8}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: colors.forest }}>Clear</Text>
            </Pressable>
          )}
        </View>
        <View style={{ gap: 2 }}>
          {options.map((o) => (
            <View key={o.value} style={{ paddingLeft: (o.depth ?? 0) * 20, paddingVertical: 6 }}>
              <Checkbox checked={values.includes(o.value)} onChange={() => toggle(o.value)}>
                <Text style={{ fontSize: 15, color: colors.charcoal, fontWeight: tree && !o.depth ? '700' : '400' }}>{o.label}</Text>
              </Checkbox>
            </View>
          ))}
        </View>
        <Button fullWidth onPress={() => setOpen(false)}>
          Done
        </Button>
      </Modal>
    </FieldShell>
  );
}

/** Search box that reports its value 300 ms after typing stops (and at once on submit or clear). */
export function SearchInput({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  /** Accessibility label. */
  label: string;
}) {
  const [text, setText] = useState(value);
  const [prev, setPrev] = useState(value);
  // The params changed from outside (Back, a link): show them.
  if (value !== prev) {
    setPrev(value);
    setText(value);
  }

  useEffect(() => {
    if (text === value) return;
    const timer = setTimeout(() => onChange(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text, value, onChange]);

  return (
    <View style={{ flex: 1, justifyContent: 'center' }}>
      <Search size={16} color={colors.charcoal50} style={{ position: 'absolute', left: 12, zIndex: 1 }} />
      <TextInput
        value={text}
        onChangeText={setText}
        onSubmitEditing={() => onChange(text.trim())}
        placeholder={placeholder}
        placeholderTextColor={colors.charcoal50}
        accessibilityLabel={label}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        style={[inputStyle(null), { paddingLeft: 34, paddingRight: 34, paddingVertical: 9 }]}
      />
      {text !== '' && (
        <Pressable
          onPress={() => {
            setText('');
            onChange('');
          }}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          hitSlop={8}
          style={{ position: 'absolute', right: 10 }}
        >
          <X size={16} color={colors.charcoal50} />
        </Pressable>
      )}
    </View>
  );
}

/** Labelled select for list filters (opens a bottom sheet). Include an "All" option with value ''. */
export function FilterSelect<V extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: V;
  onChange: (value: V) => void;
  options: { value: V; label: string }[];
}) {
  return <SelectField label={label} value={value} options={options} onValueChange={(v) => onChange(v as V)} />;
}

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
  return (
    <View style={{ gap: 12 }}>
      <DateField label="From" value={from} max={to || undefined} clearable onChange={(v) => onChange({ from: v, to })} />
      <DateField label="To" value={to} min={from || undefined} clearable onChange={(v) => onChange({ from, to: v })} />
    </View>
  );
}

export interface SortOption {
  /** The key as the server names it (e.g. "title", "stock"). */
  key: string;
  label: string;
}

/**
 * Sort picker: a button showing the current sort that opens a sheet. Tapping a key sorts ascending, again
 * descending, again clears it. One sort key at a time on mobile; the value is the same "key:dir" string the server
 * takes (see sorting.ts), so `value`/`onChange` plug straight into useListParams' `sort`.
 */
export function SortControl({
  options,
  value,
  onChange,
}: {
  options: SortOption[];
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = parseSort(value)[0];
  const currentLabel = current ? options.find((o) => o.key === current.key)?.label : undefined;
  const Icon = !current ? ArrowUpDown : current.dir === 'asc' ? ArrowUp : ArrowDown;

  const pick = (key: string) => {
    if (!current || current.key !== key) onChange(formatSort([{ key, dir: 'asc' }]));
    else if (current.dir === 'asc') onChange(formatSort([{ key, dir: 'desc' }]));
    else onChange('');
  };

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={currentLabel ? `Sort: ${currentLabel} ${current!.dir === 'asc' ? 'ascending' : 'descending'}` : 'Sort'}
        style={[chip(!!current)]}
      >
        <Icon size={16} color={current ? colors.forest : colors.charcoal70} />
        <Text style={{ fontSize: 14, fontWeight: '600', color: current ? colors.forest : colors.charcoal70 }}>Sort</Text>
      </Pressable>
      <Modal open={open} title="Sort by" description="Tap again to reverse, once more to clear." onClose={() => setOpen(false)} variant="sheet">
        <View>
          {options.map((o) => {
            const active = current?.key === o.key;
            const RowIcon = !active ? null : current!.dir === 'asc' ? ArrowUp : ArrowDown;
            return (
              <Pressable
                key={o.key}
                onPress={() => pick(o.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.charcoal10 }}
              >
                <Text style={{ flex: 1, fontSize: 15, fontWeight: active ? '700' : '400', color: active ? colors.forest : colors.charcoal }}>{o.label}</Text>
                {RowIcon && <RowIcon size={16} color={colors.forest} />}
              </Pressable>
            );
          })}
        </View>
        <Button fullWidth onPress={() => setOpen(false)}>
          Done
        </Button>
      </Modal>
    </>
  );
}

const chip = (active: boolean) =>
  ({
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: active ? colors.forest40 : colors.charcoal20,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    paddingVertical: 10,
  }) as const;

/**
 * Search, sort and filters above a list, sized for a phone: one row with the search box, a Sort button and a
 * Filters button (with the number of active filters); the filters themselves open in a bottom sheet.
 *
 * ```tsx
 * <ListControls
 *   search={{ value: values.q, onChange: (q) => update({ q }), placeholder: 'Search books' }}
 *   sort={{ options: [{ key: 'title', label: 'Title' }], value: values.sort, onChange: (sort) => update({ sort }) }}
 *   filterCount={(values.status ? 1 : 0) + ...}
 *   onClear={() => update({ q: '', status: '', ... })}
 *   filters={<FilterSelect ... />}
 * />
 * ```
 */
export default function ListControls({
  search,
  sort,
  filters,
  filterCount = 0,
  onClear,
}: {
  search?: { value: string; onChange: (value: string) => void; placeholder: string; label?: string };
  sort?: { options: SortOption[]; value: string; onChange: (value: string) => void };
  /** Filter controls (FilterSelect, MultiSelect, DateRange, ...), shown in the Filters sheet. Omit for none. */
  filters?: ReactNode;
  /** How many filters are set (not counting the search text); shown on the Filters button. */
  filterCount?: number;
  /** "Clear filters": resets search and filters (not shown when nothing is active). */
  onClear?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const active = filterCount > 0 || !!search?.value;

  return (
    <View style={{ gap: 8, marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {search && <SearchInput value={search.value} onChange={search.onChange} placeholder={search.placeholder} label={search.label ?? search.placeholder} />}
        {sort && <SortControl {...sort} />}
        {filters && (
          <Pressable
            onPress={() => setOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={filterCount ? `Filters, ${filterCount} active` : 'Filters'}
            style={chip(filterCount > 0)}
          >
            <SlidersHorizontal size={16} color={filterCount ? colors.forest : colors.charcoal70} />
            <Text style={{ fontSize: 14, fontWeight: '600', color: filterCount ? colors.forest : colors.charcoal70 }}>
              {filterCount ? `Filters (${filterCount})` : 'Filters'}
            </Text>
          </Pressable>
        )}
      </View>
      {active && onClear && (
        <Pressable onPress={onClear} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'flex-end' }}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: colors.charcoal60, textDecorationLine: 'underline' }}>Clear filters</Text>
        </Pressable>
      )}
      {filters && (
        <Modal open={open} title="Filters" onClose={() => setOpen(false)} variant="sheet">
          <View style={{ gap: 14 }}>{filters}</View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {onClear && (
              <Button variant="outline" style={{ flex: 1 }} onPress={onClear}>
                Clear
              </Button>
            )}
            <Button style={{ flex: 1 }} onPress={() => setOpen(false)}>
              Show results
            </Button>
          </View>
        </Modal>
      )}
    </View>
  );
}

/** "Showing 21–40 of 220 books". */
export function ResultCount({ page, size, total, noun }: { page: number; size: number; total: number; noun: string }) {
  if (total === 0) return null;
  const from = (page - 1) * size + 1;
  const to = Math.min(page * size, total);
  return (
    <Text accessibilityLiveRegion="polite" style={{ fontSize: 12, color: colors.charcoal60 }}>
      Showing {from}–{to} of {total} {noun}
    </Text>
  );
}
