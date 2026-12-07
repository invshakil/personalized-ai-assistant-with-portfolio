export type ServiceEntry = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  assignedCount: number;
  tenants: {
    id: string;
    tenantId: string;
    tenantCode: string | null;
    tenantName: string;
    /** Hasn't moved in yet: listed, but not billed or counted. */
    scheduled: boolean;
    monthlyFee: number;
    startDate: string;
    endDate: string | null;
  }[];
};

export type TenantOption = { id: string; tenantCode: string | null; name: string };

export function fmt(n: number) {
  return `৳${n.toLocaleString()}`;
}

/** What the service brings in a month from tenants here now. */
export function serviceRevenue(s: ServiceEntry) {
  return s.tenants.reduce((sum, t) => (t.scheduled ? sum : sum + t.monthlyFee), 0);
}

/** The revenue period presets, in the order the Period menu lists them. */
export const SERVICE_PERIODS = [
  { value: "this_month", label: "This month" },
  { value: "last_3_months", label: "Last 3 months" },
  { value: "last_6_months", label: "Last 6 months" },
  { value: "last_12_months", label: "Last 12 months" },
  { value: "last_24_months", label: "Last 24 months" },
  { value: "this_year", label: "This year" },
  { value: "last_year", label: "Last year" },
  { value: "this_fiscal_year", label: "This fiscal year" },
  { value: "last_fiscal_year", label: "Last fiscal year" },
  { value: "all", label: "All time" },
];
