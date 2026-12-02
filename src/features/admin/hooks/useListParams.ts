import { useCallback, useMemo } from 'react';
import { router, useLocalSearchParams } from 'expo-router';

/**
 * List filters kept in the route params (same idea as the web URL: Back returns to the filtered list). Values equal
 * to their default are left out. Changing any filter other than the page goes back to page 1. `page` is 1-based.
 * Same API as the web hook: `const { values, page, update } = useListParams({ q: '', status: '' })`.
 */
export function useListParams<T extends Record<string, string>>(defaults: T) {
  const raw = useLocalSearchParams();
  // Route params get a new object on every render; key on their content instead.
  const key = JSON.stringify(raw);

  const { values, page } = useMemo(() => {
    const params = JSON.parse(key) as Record<string, string | string[] | undefined>;
    const read = (name: string) => {
      const value = params[name];
      return Array.isArray(value) ? value[0] : value;
    };
    const out = { ...defaults };
    for (const name of Object.keys(defaults) as (keyof T)[]) {
      const value = read(name as string);
      if (value !== undefined) out[name] = value as T[keyof T];
    }
    return { values: out, page: Math.max(1, Number(read('page')) || 1) };
    // defaults is a literal at the call site: its content, not its identity, matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const update = useCallback(
    (patch: Partial<T> & { page?: number }) => {
      const next: Record<string, string | undefined> = {};
      for (const [name, value] of Object.entries(patch)) {
        if (name === 'page') continue;
        next[name] = value === undefined || value === defaults[name] ? undefined : String(value);
      }
      next.page = patch.page && patch.page > 1 ? String(patch.page) : undefined;
      router.setParams(next);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return { values, page, update };
}
