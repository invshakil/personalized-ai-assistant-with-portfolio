"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { Box, CircularProgress } from "@mui/material";
import PageHeader from "@/components/admin/PageHeader";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import type { SelectOption } from "@/components/admin/SearchableSelect";
import type { ExportFormat } from "@/components/admin/ExportMenuButton";
import { moneyApi } from "@/lib/api/money";
import { useConfirmDialog } from "@/hooks/useConfirmDialog";
import { MONEY_RANGE_LABELS, type MoneyRange } from "../format";
import { useEntryFilters } from "./hooks/useEntryFilters";
import { useEntryData } from "./hooks/useEntryData";
import { useEntryDrawer } from "./hooks/useEntryDrawer";
import { useTransferDrawer } from "../hooks/useTransferDrawer";
import { useEntryActions } from "./hooks/useEntryActions";
import { useCategoryBreakdown } from "./hooks/useCategoryBreakdown";
import type { CategoryBreakdownRow } from "@/types";
import type { DirFilter, LedgerView } from "./types";
import EntryHeaderActions from "./components/EntryHeaderActions";
import EntryFilters from "./components/EntryFilters";
import EntrySummary from "./components/EntrySummary";
import EntryTable from "./components/EntryTable";
import EntryPagination from "./components/EntryPagination";
import EntryViewToggle from "./components/EntryViewToggle";
import CategoryBreakdownView from "./components/CategoryBreakdownView";
import EntryDrawer from "./components/EntryDrawer";
import TransferDrawer from "../components/TransferDrawer";

export default function EntriesPage() {
  const searchParams = useSearchParams();
  const filters = useEntryFilters();
  const data = useEntryData(filters);
  const byCategory = filters.view === "categories";
  const breakdown = useCategoryBreakdown(data.activeFilters, byCategory);
  const confirm = useConfirmDialog();

  const reloadAll = async () => {
    breakdown.reload();
    await Promise.all([data.reload(), data.reloadRefData()]);
  };

  const entryDrawer = useEntryDrawer(
    data.accounts,
    data.categories,
    searchParams,
    filters.setParams,
    reloadAll
  );
  const transferDrawer = useTransferDrawer(reloadAll, data.accounts);
  const actions = useEntryActions(confirm, reloadAll);

  const categoryOptions = useMemo(() => {
    if (filters.dirFilter === "CREDIT") return data.categories.filter((c) => c.kind === "INCOME");
    if (filters.dirFilter === "DEBIT") return data.categories.filter((c) => c.kind === "EXPENSE");
    return data.categories;
  }, [data.categories, filters.dirFilter]);

  // Both drawers seed their dropdowns once, on open, and never re-seed. Opening
  // one before the accounts, categories or stored defaults have arrived produces
  // a form quietly missing its defaults, so the buttons wait for all three.
  const formsReady = !data.loading && entryDrawer.defaultsLoaded;

  const handleTypeChange = (next: DirFilter) => filters.onTypeChange(next, data.categories);
  // A row's category narrows to that category alone: a group left in place
  // would keep the whole group, since groups and categories add up.
  const handleCategoryClick = (categoryId: string) =>
    filters.setParams({ category: categoryId, group: undefined });
  const handleAccountClick = (accountId: string) => filters.setParams({ account: accountId });
  const handleViewChange = (next: LedgerView) =>
    filters.setParams({ view: next === "categories" ? next : undefined });
  // From a row in the report to exactly its entries in the history: that
  // category, in that currency, of that kind.
  const handleOpenCategory = (row: CategoryBreakdownRow) =>
    filters.setParams({
      view: undefined,
      category: row.categoryId,
      group: undefined,
      currency: row.currency,
      type: row.kind === "INCOME" ? "CREDIT" : "DEBIT",
    });
  const handlePageChange = (page: number) => {
    filters.setParams({ page: page === 1 ? undefined : String(page) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Export downloads the entries the filters pick, in the table's sort, in
  // either view: the By category report has no export of its own.
  const exportHrefFor = (format: ExportFormat) =>
    moneyApi.entriesExportUrl(data.activeFilters, format);

  const periodSelectOptions: SelectOption[] = [
    ...(Object.keys(MONEY_RANGE_LABELS) as MoneyRange[]).map((r) => ({
      value: r,
      label: MONEY_RANGE_LABELS[r],
    })),
    ...(filters.activePreset === "CUSTOM"
      ? [{ value: "CUSTOM", label: "Custom range", disabled: true }]
      : []),
  ];
  const typeSelectOptions: SelectOption[] = [
    { value: "ALL", label: "All types" },
    { value: "CREDIT", label: "Income" },
    { value: "DEBIT", label: "Expense" },
    { value: "TRANSFER", label: "Transfer" },
  ];
  const categorySelectOptions: SelectOption[] = categoryOptions.map((c) => ({
    value: c.id,
    label: c.name,
  }));
  const groupSelectOptions: SelectOption[] = data.groups.map((g) => ({
    value: g.id,
    label: g.name,
  }));
  const accountSelectOptions: SelectOption[] = data.accounts.map((a) => ({
    value: a.id,
    label: a.name,
  }));

  return (
    <Box>
      <PageHeader
        title="Ledger"
        subtitle="Every income, expense and transfer"
        actions={
          <EntryHeaderActions
            onOpenTransfer={transferDrawer.openTransfer}
            onOpenAdd={entryDrawer.openAdd}
            disabled={!formsReady}
            exportHrefFor={exportHrefFor}
            exportDisabled={data.loading || data.total === 0}
          />
        }
      />

      <EntryFilters
        activePreset={filters.activePreset}
        periodSelectOptions={periodSelectOptions}
        from={filters.from}
        to={filters.to}
        dirFilter={filters.dirFilter}
        typeSelectOptions={typeSelectOptions}
        groupFilter={filters.groupFilter}
        groupSelectOptions={groupSelectOptions}
        categoryFilter={filters.categoryFilter}
        categorySelectOptions={categorySelectOptions}
        accountFilter={filters.accountFilter}
        accountSelectOptions={accountSelectOptions}
        currencyFilter={filters.currencyFilter}
        searchInput={filters.searchInput}
        hasActiveFilters={filters.hasActiveFilters}
        setParams={filters.setParams}
        onPresetChange={filters.onPresetChange}
        onTypeChange={handleTypeChange}
        onSearchInputChange={filters.setSearchInput}
        onClearFilters={filters.clearFilters}
      />

      <EntryViewToggle view={filters.view} onChange={handleViewChange} />

      {!data.firstLoad && (
        <EntrySummary entriesCount={data.total} totalsByCurrency={data.totalsByCurrency} />
      )}

      {byCategory ? (
        <CategoryBreakdownView
          data={breakdown.data}
          loading={breakdown.loading}
          error={breakdown.error}
          onOpenCategory={handleOpenCategory}
        />
      ) : data.firstLoad ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress />
        </Box>
      ) : (
        <EntryTable
          loading={data.loading}
          entries={data.entries}
          hasActiveFilters={filters.hasActiveFilters}
          hasCustomRange={filters.hasCustomRange}
          sortBy={filters.sortBy}
          sortDir={filters.sortDir}
          accountName={data.accountName}
          onToggleSort={filters.toggleSort}
          onEdit={entryDrawer.openEdit}
          onDelete={actions.requestDelete}
          onTypeClick={handleTypeChange}
          onCategoryClick={handleCategoryClick}
          onAccountClick={handleAccountClick}
        />
      )}

      {!byCategory && !data.firstLoad && (
        <EntryPagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onPageChange={handlePageChange}
        />
      )}

      <EntryDrawer
        open={entryDrawer.drawerOpen}
        editing={entryDrawer.editing}
        form={entryDrawer.form}
        setForm={entryDrawer.setForm}
        accounts={data.accounts}
        formCategories={entryDrawer.formCategories}
        beneficiaries={data.beneficiaries}
        saving={entryDrawer.saving}
        error={entryDrawer.error}
        linkLoading={entryDrawer.linkLoading}
        linkObligationOptions={entryDrawer.linkObligationOptions}
        selectedObligation={entryDrawer.selectedObligation}
        onClose={entryDrawer.closeDrawer}
        onDirectionChange={entryDrawer.setDirection}
        onSave={entryDrawer.save}
      />

      <TransferDrawer
        open={transferDrawer.transferOpen}
        transfer={transferDrawer.transfer}
        setTransfer={transferDrawer.setTransfer}
        accounts={data.accounts}
        transferSaving={transferDrawer.transferSaving}
        transferError={transferDrawer.transferError}
        onClose={transferDrawer.closeTransfer}
        onSave={transferDrawer.saveTransfer}
      />

      <ConfirmDialog
        open={!!confirm.dialog}
        title={confirm.dialog?.title ?? ""}
        message={confirm.dialog?.message ?? ""}
        confirmLabel={confirm.dialog?.confirmLabel}
        confirmColor={confirm.dialog?.confirmColor}
        loading={confirm.loading}
        error={confirm.error}
        onConfirm={confirm.runConfirm}
        onClose={confirm.closeConfirm}
      />
    </Box>
  );
}
