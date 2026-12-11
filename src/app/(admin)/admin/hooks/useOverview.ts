import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { adminApi } from "@/lib/api/admin";
import { aiApi } from "@/lib/api/ai";
import type { AdminOverview } from "@/types";
import type { UsageSummary } from "@/services/ai/types";
import { attentionItems, overviewTiles } from "../overviewModel";

function greetingFor(hour: number): string {
  if (hour < 5) return "Good evening";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** The Overview's data: the summary, AI usage, and what to show from them. */
export function useOverview() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [usage, setUsage] = useState<UsageSummary | null>(null);
  const [usageLoaded, setUsageLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Set on the client only, so the server render and the first client render match.
  const [greeting, setGreeting] = useState("Welcome back");
  const latest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latest.current;
    setLoading(true);
    setError(null);
    setGreeting(greetingFor(new Date().getHours()));
    // AI usage is a side panel: its failure must not hide the overview.
    const usageRequest = aiApi
      .getUsage()
      .then((u) => request === latest.current && setUsage(u))
      .catch(() => request === latest.current && setUsage(null))
      .finally(() => request === latest.current && setUsageLoaded(true));
    try {
      const overview = await adminApi.getOverview();
      if (request === latest.current) setData(overview);
    } catch (e: unknown) {
      if (request === latest.current) {
        setError(e instanceof Error ? e.message : "Couldn't load your overview");
      }
    } finally {
      if (request === latest.current) setLoading(false);
    }
    await usageRequest;
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const tiles = useMemo(() => (data ? overviewTiles(data) : []), [data]);
  const attention = useMemo(() => (data ? attentionItems(data, usage) : []), [data, usage]);

  return { data, usage, usageLoaded, loading, error, greeting, tiles, attention, reload: load };
}
