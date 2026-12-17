import { useCallback, useEffect, useMemo, useState } from "react";
import { moneyApi, type EntryFilters } from "@/lib/api/money";
import type { MoneyAccountRow, MoneyCategoryRow, EntryPage, BeneficiaryRow } from "@/types";
import { DEFAULT_PERIOD, PAGE_SIZE, type DirFilter, type SortBy, type SortDir } from "../types";

interface Filters {
  hasCustomRange: boolean;
  from?: string;
  to?: string;
  period?: string;
  dirFilter: DirFilter;
  categoryFilter: string[];
  accountFilter: string[];
  currencyFilter: string[];
  q: string;
  sortBy: SortBy;
  sortDir: SortDir;
  page: number;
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
    accountFilter,
    currencyFilter,
    q,
    sortBy,
    sortDir,
    page,
  } = filters;

  const [pageData, setPageData] = useState<EntryPage | null>(null);
  const [accounts, setAccounts] = useState<MoneyAccountRow[]>([]);
  const [categories, setCategories] = useState<MoneyCategoryRow[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<BeneficiaryRow[]>([]);
  const [loading, setLoading] = useState(true);

  // The API query for the current filters — also what an export downloads, so
  // the file always matches the table.
  const activeFilters = useMemo<EntryFilters>(
    () => ({
      ...(hasCustomRange ? { from, to } : { period: period ?? DEFAULT_PERIOD }),
      ...(dirFilter !== "ALL" && { direction: dirFilter }),
      ...(categoryFilter.length && { categoryIds: categoryFilter }),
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
      accountFilter,
      currencyFilter,
      q,
      sortBy,
      sortDir,
    ]
  );

  const loadEntries = useCallback(async () => {
    setLoading(true);
    try {
      setPageData((await moneyApi.listEntriesPage(activeFilters, page, PAGE_SIZE)) ?? null);
    } finally {
      setLoading(false);
    }
  }, [activeFilters, page]);

  const loadRefData = useCallback(async () => {
    const [acc, cat, ppl] = await Promise.all([
      moneyApi.listAccounts(),
      moneyApi.listCategories(),
      moneyApi.listBeneficiaries(),
    ]);
    setAccounts(acc ?? []);
    setCategories(cat ?? []);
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
    entries: pageData?.rows ?? [],
    total: pageData?.total ?? 0,
    page: pageData?.page ?? page,
    pageSize: pageData?.pageSize ?? PAGE_SIZE,
    // Server-side, over every matching entry: exact whatever page is shown.
    totalsByCurrency: pageData?.totalsByCurrency ?? [],
    accounts,
    categories,
    beneficiaries,
    loading,
    accountName,
    activeFilters,
    reload: loadEntries,
    reloadRefData: loadRefData,
  };
}
