import { Button } from "@mui/material";
import FilterBar from "@/components/admin/FilterBar";
import MultiSearchableSelect from "@/components/admin/MultiSearchableSelect";
import SearchableSelect, { type SelectOption } from "@/components/admin/SearchableSelect";

interface PaymentFiltersProps {
  now: Date;
  month: number | "all";
  year: number;
  isAllMonths: boolean;
  unitFilter: string[];
  tenantFilter: string[];
  unitOptions: SelectOption[];
  tenantOptions: SelectOption[];
  monthOptions: SelectOption[];
  yearOptions: SelectOption[];
  hasActiveFilters: boolean;
  setParams: (patch: Record<string, string | undefined>) => void;
}

export default function PaymentFilters({
  now,
  month,
  year,
  isAllMonths,
  unitFilter,
  tenantFilter,
  unitOptions,
  tenantOptions,
  monthOptions,
  yearOptions,
  hasActiveFilters,
  setParams,
}: PaymentFiltersProps) {
  return (
    <FilterBar>
      <SearchableSelect
        label="Month"
        value={isAllMonths ? "all" : String(month)}
        options={monthOptions}
        onChange={(v) => setParams({ month: v === String(now.getMonth() + 1) ? undefined : v })}
        sx={{ minWidth: 150 }}
      />
      <SearchableSelect
        label="Year"
        value={String(year)}
        options={yearOptions}
        disabled={isAllMonths}
        onChange={(v) => setParams({ year: v === String(now.getFullYear()) ? undefined : v })}
        sx={{ minWidth: 110 }}
      />
      <MultiSearchableSelect
        label="Unit"
        value={unitFilter}
        options={unitOptions}
        onChange={(v) => setParams({ unit: v.length ? v.join(",") : undefined })}
        sx={{ minWidth: 150 }}
      />
      <MultiSearchableSelect
        label="Tenant"
        value={tenantFilter}
        options={tenantOptions}
        onChange={(v) => setParams({ tenant: v.length ? v.join(",") : undefined })}
        sx={{ minWidth: 170 }}
      />
      {hasActiveFilters && (
        <Button
          size="small"
          color="inherit"
          onClick={() => setParams({ unit: undefined, tenant: undefined, month: undefined })}
        >
          Clear
        </Button>
      )}
    </FilterBar>
  );
}
