import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * List filters kept in the URL (so a filtered list can be bookmarked, shared, or come back to with
 * Back). Values equal to their default are left out of the URL. Changing any filter other than the
 * page goes back to page 1. `page` is 1-based in the URL.
 */
export function useListParams<T extends Record<string, string>>(defaults: T) {
  const [searchParams, setSearchParams] = useSearchParams();

  const values = useMemo(() => {
    const out = { ...defaults };
    for (const key of Object.keys(defaults) as (keyof T)[]) {
      const value = searchParams.get(key as string);
      if (value !== null) out[key] = value as T[keyof T];
    }
    return out;
    // defaults is a literal at the call site: its content, not its identity, matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const update = useCallback(
    (patch: Partial<T> & { page?: number }) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(patch)) {
            if (key === 'page') continue;
            if (value === undefined || value === defaults[key]) next.delete(key);
            else next.set(key, String(value));
          }
          if (patch.page && patch.page > 1) next.set('page', String(patch.page));
          else next.delete('page');
          return next;
        },
        { replace: true },
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setSearchParams],
  );

  return { values, page, update };
}
