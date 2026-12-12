import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { adminApi } from "@/lib/api/admin";
import { downloadUrl } from "@/lib/api/client";
import {
  isAfter,
  lastFullMonth,
  monthKey,
  monthLabel,
  monthOf,
  monthOptions,
  parseMonthKey,
} from "@/lib/briefMonth";
import type { MonthlyBrief } from "@/types";
import {
  briefHeadlines,
  briefTiles,
  categoryChanges,
  collectionRate,
  trendRows,
  trendSummary,
} from "@/lib/monthlyBriefModel";

/** The brief for the month in the URL (`?month=2026-11`), or the last full month. */
export function useMonthlyBrief() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const param = searchParams.get("month");
  const parsed = param ? parseMonthKey(param) : null;
  // A valid month from the URL is honoured even when it's older than the
  // picker's two years: it is added to the list, so picker and URL agree.
  const valid = parsed && parsed.year >= 2000 && !isAfter(parsed, monthOf(new Date()));
  const month = valid && param ? param : monthKey(lastFullMonth(new Date()));
  const options = useMemo(() => {
    const list = monthOptions(new Date());
    if (list.some((o) => o.value === month)) return list;
    const ref = parseMonthKey(month);
    return ref ? [...list, { value: month, label: monthLabel(ref) }] : list;
  }, [month]);

  const [data, setData] = useState<MonthlyBrief | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latest.current;
    setLoading(true);
    setError(null);
    try {
      const brief = await adminApi.getMonthlyBrief(month);
      if (request === latest.current) setData(brief);
    } catch (e: unknown) {
      if (request === latest.current) {
        setError(
          e instanceof Error ? `Couldn’t load the brief: ${e.message}` : "Couldn’t load the brief."
        );
      }
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    load();
  }, [load]);

  const setMonth = useCallback(
    (next: string) => router.replace(`${pathname}?month=${next}`, { scroll: false }),
    [router, pathname]
  );

  const view = useMemo(
    () =>
      data && {
        tiles: briefTiles(data),
        headlines: briefHeadlines(data),
        categories: categoryChanges(data),
        collectionRate: collectionRate(data),
        trend: trendRows(data),
        trendSummary: trendSummary(data),
      },
    [data]
  );

  return {
    month,
    setMonth,
    options,
    data,
    view,
    loading,
    error,
    reload: load,
    pdfHref: downloadUrl("/monthly-brief/pdf", { month }),
  };
}
