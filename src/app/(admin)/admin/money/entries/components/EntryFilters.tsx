import FilterBar from "@/components/admin/FilterBar";
import SearchableSelect, { type SelectOption } from "@/components/admin/SearchableSelect";
import type { MoneyRange } from "../../format";
import type { DirFilter } from "../types";
import EntryDateRangeFields from "./EntryDateRangeFields";
import EntryMultiFilters from "./EntryMultiFilters";
import EntrySearchField from "./EntrySearchField";
import ClearFiltersButton from "./ClearFiltersButton";

interface EntryFiltersProps {
  activePreset: MoneyRange | "CUSTOM";
  periodSelectOptions: SelectOption[];
  from?: string;
  to?: string;
  dirFilter: DirFilter;
  typeSelectOptions: SelectOption[];
  groupFilter: string[];
  groupSelectOptions: SelectOption[];
  categoryFilter: string[];
  categorySelectOptions: SelectOption[];
  accountFilter: string[];
  accountSelectOptions: SelectOption[];
  currencyFilter: string[];
  searchInput: string;
  hasActiveFilters: boolean;
  setParams: (patch: Record<string, string | undefined>) => void;
  onPresetChange: (preset: MoneyRange) => void;
  onTypeChange: (next: DirFilter) => void;
  onSearchInputChange: (v: string) => void;
  onClearFilters: () => void;
}

export default function EntryFilters(props: EntryFiltersProps) {
  return (
    <FilterBar>
      <SearchableSelect
        label="Period"
        value={props.activePreset}
        options={props.periodSelectOptions}
        onChange={(v) => props.onPresetChange(v as MoneyRange)}
        sx={{ minWidth: 170 }}
      />
      <EntryDateRangeFields from={props.from} to={props.to} setParams={props.setParams} />
      <SearchableSelect
        label="Type"
        value={props.dirFilter}
        options={props.typeSelectOptions}
        onChange={(v) => props.onTypeChange(v as DirFilter)}
        sx={{ minWidth: 140 }}
      />
      <EntryMultiFilters
        dirFilter={props.dirFilter}
        groupFilter={props.groupFilter}
        groupSelectOptions={props.groupSelectOptions}
        categoryFilter={props.categoryFilter}
        categorySelectOptions={props.categorySelectOptions}
        accountFilter={props.accountFilter}
        accountSelectOptions={props.accountSelectOptions}
        currencyFilter={props.currencyFilter}
        setParams={props.setParams}
      />
      <EntrySearchField value={props.searchInput} onChange={props.onSearchInputChange} />
      {props.hasActiveFilters && <ClearFiltersButton onClear={props.onClearFilters} />}
    </FilterBar>
  );
}
