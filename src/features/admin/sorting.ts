// Multi-column sort of the admin tables, kept in the URL as "title:asc,orders:desc" (the first column
// clicked matters most). Clicking a header cycles that column: not sorted -> ascending -> descending ->
// not sorted, keeping the other sorted columns.

export interface SortItem {
  key: string;
  dir: 'asc' | 'desc';
}

export function parseSort(value: string): SortItem[] {
  return value
    .split(',')
    .map((part) => part.trim().split(':'))
    .filter(([key]) => !!key)
    .map(([key, dir]) => ({ key, dir: dir === 'desc' ? 'desc' : 'asc' }));
}

export const formatSort = (items: SortItem[]) => items.map((i) => `${i.key}:${i.dir}`).join(',');

export function toggleSort(items: SortItem[], key: string): SortItem[] {
  const current = items.find((i) => i.key === key);
  if (!current) return [...items, { key, dir: 'asc' }];
  if (current.dir === 'asc') return items.map((i) => (i.key === key ? { key, dir: 'desc' } : i));
  return items.filter((i) => i.key !== key);
}

/** Sorts rows already in the browser (small lists such as categories) the same way the server does. */
export function sortRows<T>(rows: T[], items: SortItem[], value: (row: T, key: string) => string | number | null) {
  if (items.length === 0) return rows;
  return [...rows].sort((a, b) => {
    for (const { key, dir } of items) {
      const x = value(a, key);
      const y = value(b, key);
      if (x === y) continue;
      if (x === null) return 1; // empty values last, whatever the direction
      if (y === null) return -1;
      const order = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'vi');
      if (order !== 0) return dir === 'asc' ? order : -order;
    }
    return 0;
  });
}

/** Comma-separated multi-select values in the URL. */
export const splitList = (value: string) => (value ? value.split(',').filter(Boolean) : []);
export const joinList = (values: string[]) => values.join(',');
