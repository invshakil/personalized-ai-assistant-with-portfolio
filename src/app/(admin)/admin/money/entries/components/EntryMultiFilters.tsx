import MultiSearchableSelect from "@/components/admin/MultiSearchableSelect";
import CurrencyMultiSelect from "@/components/admin/CurrencyMultiSelect";
import type { SelectOption } from "@/components/admin/SearchableSelect";
import type { DirFilter } from "../types";

interface EntryMultiFiltersProps {
  dirFilter: DirFilter;
  groupFilter: string[];
  groupSelectOptions: SelectOption[];
  categoryFilter: string[];
  categorySelectOptions: SelectOption[];
  accountFilter: string[];
  accountSelectOptions: SelectOption[];
  currencyFilter: string[];
  setParams: (patch: Record<string, string | undefined>) => void;
}

export default function EntryMultiFilters({
  dirFilter,
  groupFilter,
  groupSelectOptions,
  categoryFilter,
  categorySelectOptions,
  accountFilter,
  accountSelectOptions,
  currencyFilter,
  setParams,
}: EntryMultiFiltersProps) {
  return (
    <>
      {/* A group picks all of its categories; any categories picked below are added.
          Shown while a group is set even if none are left, so it can be cleared. */}
      {(groupSelectOptions.length > 0 || groupFilter.length > 0) && (
        <MultiSearchableSelect
          label="Group"
          value={groupFilter}
          options={groupSelectOptions}
          disabled={dirFilter === "TRANSFER"}
          onChange={(ids) => setParams({ group: ids.length ? ids.join(",") : undefined })}
          sx={{ minWidth: 160 }}
        />
      )}
      <MultiSearchableSelect
        label="Category"
        value={categoryFilter}
        options={categorySelectOptions}
        disabled={dirFilter === "TRANSFER"}
        onChange={(ids) => setParams({ category: ids.length ? ids.join(",") : undefined })}
        sx={{ minWidth: 180 }}
      />
      <MultiSearchableSelect
        label="Account"
        value={accountFilter}
        options={accountSelectOptions}
        onChange={(ids) => setParams({ account: ids.length ? ids.join(",") : undefined })}
        sx={{ minWidth: 160 }}
      />
      <CurrencyMultiSelect
        value={currencyFilter}
        onChange={(ids) => setParams({ currency: ids.length ? ids.join(",") : undefined })}
        sx={{ minWidth: 140 }}
      />
    </>
  );
}
