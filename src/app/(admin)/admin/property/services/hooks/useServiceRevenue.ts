import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { propertyApi } from "@/lib/api/property";
import type { ServiceRevenueReport } from "@/types";
import { SERVICE_PERIODS } from "../types";

export const DEFAULT_PERIOD = "this_year";

/** Billed revenue per service over a period. The period lives in the URL. */
export function useServiceRevenue() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const from = searchParams.get("from") ?? undefined;
  const to = searchParams.get("to") ?? undefined;
  const asked = searchParams.get("period");
  // An unknown token in the URL falls back to the default, as the server does.
  const preset = SERVICE_PERIODS.find((p) => p.value === asked)?.value ?? DEFAULT_PERIOD;
  const period = from || to ? undefined : preset;

  const [report, setReport] = useState<ServiceRevenueReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /** Merge a patch into the URL query; undefined or "" removes the key. */
  const setParams = useCallback(
    (patch: Record<string, string | undefined>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (v === undefined || v === "") next.delete(k);
        else next.set(k, v);
      }
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [searchParams, pathname, router]
  );

  // Each date keystroke starts a request; only the latest one may land.
  const latest = useRef(0);
  const load = useCallback(async () => {
    const request = ++latest.current;
    setLoading(true);
    setError(null);
    try {
      const next = await propertyApi.serviceRevenue({ period, from, to });
      if (request === latest.current) setReport(next);
    } catch (e: unknown) {
      if (request === latest.current) {
        setError(e instanceof Error ? e.message : "Could not load service revenue");
      }
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, [period, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  return { report, loading, error, period, from, to, setParams, reload: load };
}
