import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { moneyApi, type EntryFilters } from "@/lib/api/money";
import type {
  MoneyAccountRow,
  MoneyCategoryRow,
  MoneyCategoryGroupRow,
  EntryPage,
  BeneficiaryRow,
} from "@/types";
import { DEFAULT_PERIOD, PAGE_SIZE, type DirFilter, type SortBy, type SortDir } from "../types";

interface Filters {
  hasCustomRange: boolean;
  from?: string;
  to?: string;
  period?: string;
  dirFilter: DirFilter;
  categoryFilter: string[];
  groupFilter: string[];
  accountFilter: string[];
  currencyFilter: string[];
  q: string;
  sortBy: SortBy;
  sortDir: SortDir;
  page: number;
  setParams: (patch: Record<string, string | undefined>) => void;
}

/**
 * Fetches one page of ledger entries (filtered), with the count and totals over
 * every match, plus reference data (accounts/categories/beneficiaries).
 */
export function useEntryData(filters: Filters) {
  const {
    hasCustomRange,
    from,
    to,
    period,
    dirFilter,
    categoryFilter,
    groupFilter,
    accountFilter,
    currencyFilter,
    q,
    sortBy,
    sortDir,
    page,
    setParams,
  } = filters;

  const [pageData, setPageData] = useState<EntryPage | null>(null);
  const [accounts, setAccounts] = useState<MoneyAccountRow[]>([]);
  const [categories, setCategories] = useState<MoneyCategoryRow[]>([]);
  const [groups, setGroups] = useState<MoneyCategoryGroupRow[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<BeneficiaryRow[]>([]);
  const [loading, setLoading] = useState(true);

  // The API query for the current filters — also what an export downloads, so
  // the file always matches the table.
  const activeFilters = useMemo<EntryFilters>(
    () => ({
      ...(hasCustomRange ? { from, to } : { period: period ?? DEFAULT_PERIOD }),
      ...(dirFilter !== "ALL" && { direction: dirFilter }),
      ...(categoryFilter.length && { categoryIds: categoryFilter }),
      ...(groupFilter.length && { groupIds: groupFilter }),
      ...(accountFilter.length && { accountIds: accountFilter }),
      ...(currencyFilter.length && { currencies: currencyFilter }),
      ...(q && { q }),
      sortBy,
      sortDir,
    }),
    [
      hasCustomRange,
      from,
      to,
      period,
      dirFilter,
      categoryFilter,
      groupFilter,
      accountFilter,
      currencyFilter,
      q,
      sortBy,
      sortDir,
    ]
  );

  // Only the latest request may land: clicking page 2 then page 3 quickly must
  // not leave page 2's rows on screen under a ?page=3 URL.
  const latestRequest = useRef(0);
  const loadEntries = useCallback(async () => {
    const id = ++latestRequest.current;
    setLoading(true);
    try {
      const next = await moneyApi.listEntriesPage(activeFilters, page, PAGE_SIZE);
      if (id === latestRequest.current) setPageData(next ?? null);
    } finally {
      if (id === latestRequest.current) setLoading(false);
    }
  }, [activeFilters, page]);

  // The server serves the last page for a page past the end (a typed URL, or
  // the last row of the last page deleted): bring the URL in line with it.
  const servedPage = pageData?.page;
  useEffect(() => {
    if (servedPage !== undefined && servedPage !== page) {
      setParams({ page: servedPage === 1 ? undefined : String(servedPage) });
    }
  }, [servedPage, page, setParams]);

  const loadRefData = useCallback(async () => {
    const [acc, cat, grp, ppl] = await Promise.all([
      moneyApi.listAccounts(),
      moneyApi.listCategories(),
      moneyApi.listCategoryGroups(),
      moneyApi.listBeneficiaries(),
    ]);
    setAccounts(acc ?? []);
    setCategories(cat ?? []);
    setGroups(grp ?? []);
    setBeneficiaries(ppl ?? []);
  }, []);

  useEffect(() => {
    loadRefData();
  }, [loadRefData]);
  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  const accountName = useCallback(
    (id: string | null) => accounts.find((a) => a.id === id)?.name ?? "—",
    [accounts]
  );

  return {
    /** True until the first page arrives; later loads keep the old rows on screen. */
    firstLoad: loading && !pageData,
    entries: pageData?.rows ?? [],
    total: pageData?.total ?? 0,
    page: pageData?.page ?? page,
    pageSize: pageData?.pageSize ?? PAGE_SIZE,
    // Server-side, over every matching entry: exact whatever page is shown.
    totalsByCurrency: pageData?.totalsByCurrency ?? [],
    accounts,
    categories,
    groups,
    beneficiaries,
    loading,
    accountName,
    activeFilters,
    reload: loadEntries,
    reloadRefData: loadRefData,
  };
}
