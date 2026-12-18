import { useCallback, useEffect, useRef, useState } from "react";
import { moneyApi, type EntryFilters } from "@/lib/api/money";
import type { CategoryBreakdown } from "@/types";

/**
 * The "By category" view's data: the Ledger's current filters summed per
 * category. Fetches only while the view is shown; only the latest request may
 * land, so quick filter changes never leave an older answer on screen.
 */
export function useCategoryBreakdown(filters: EntryFilters, enabled: boolean) {
  const [data, setData] = useState<CategoryBreakdown | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);
  // Bumped after an entry is saved or deleted, so the totals refetch.
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (!enabled) return;
    const id = ++latest.current;
    setLoading(true);
    setError(null);
    moneyApi
      .entriesByCategory(filters)
      .then((res) => {
        if (id === latest.current) setData(res ?? null);
      })
      .catch((e: unknown) => {
        if (id === latest.current) setError(e instanceof Error ? e.message : "Could not load");
      })
      .finally(() => {
        if (id === latest.current) setLoading(false);
      });
  }, [filters, enabled, version]);

  return { data, loading, error, reload };
}
