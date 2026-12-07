// What each add-on service billed over a period. Payments are one total per
// tenant per month, so a service's share isn't stored anywhere: it is rebuilt
// from the assignment history with the same rule payment generation uses. A
// month is billed in full when the service and the tenant overlap it.
import { db } from "@/lib/db";
import { toNum } from "./_serializers";
import { resolveRange, type RangeInput } from "@/services/_shared/dateRange";

export interface BillableAssignment {
  serviceId: string;
  monthlyFee: number;
  startDate: Date;
  endDate: Date | null;
  /** When the tenant arrived. */
  tenantFrom: Date;
  /** When the tenant left or the lease ended, whichever came first; null if neither. */
  tenantUntil: Date | null;
}

export interface BillingMonth {
  year: number;
  month: number; // 1–12
}

/** Every calendar month from `from`'s month to `to`'s month, inclusive. */
export function monthsBetween(from: Date, to: Date): BillingMonth[] {
  const months: BillingMonth[] = [];
  let y = from.getFullYear();
  let m = from.getMonth();
  while (y < to.getFullYear() || (y === to.getFullYear() && m <= to.getMonth())) {
    months.push({ year: y, month: m + 1 });
    m++;
    if (m === 12) {
      m = 0;
      y++;
    }
  }
  return months;
}

const overlaps = (start: Date, end: Date | null, monthStart: Date, monthEnd: Date) =>
  start <= monthEnd && (end === null || end >= monthStart);

/** Billed amount per service per month: serviceId → one number per month in `months`. */
export function billedByService(
  assignments: BillableAssignment[],
  months: BillingMonth[]
): Map<string, number[]> {
  const result = new Map<string, number[]>();
  for (const a of assignments) {
    const row = result.get(a.serviceId) ?? months.map(() => 0);
    months.forEach(({ year, month }, i) => {
      const monthStart = new Date(year, month - 1, 1);
      const monthEnd = new Date(year, month, 0, 23, 59, 59, 999);
      if (
        overlaps(a.startDate, a.endDate, monthStart, monthEnd) &&
        overlaps(a.tenantFrom, a.tenantUntil, monthStart, monthEnd)
      ) {
        row[i] = Math.round((row[i] + a.monthlyFee) * 100) / 100;
      }
    });
    result.set(a.serviceId, row);
  }
  return result;
}

const monthKey = ({ year, month }: BillingMonth) => `${year}-${String(month).padStart(2, "0")}`;

const earliest = (a: Date | null, b: Date | null) => (a && b ? (a < b ? a : b) : (a ?? b));

/** Billed revenue per service over a period; defaults to this year, never past this month. */
export async function getServiceRevenue(input: RangeInput = {}) {
  const range = resolveRange(input, "this_year");
  const [services, rows] = await Promise.all([
    db.addOnService.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.tenantService.findMany({
      select: {
        serviceId: true,
        monthlyFee: true,
        startDate: true,
        endDate: true,
        tenant: { select: { moveInDate: true, moveOutDate: true, leaseEndDate: true } },
      },
    }),
  ]);

  const now = new Date();
  const thisMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const firstStart = rows.reduce<Date | null>((min, r) => earliest(min, r.startDate), null);
  const from = range.from ?? firstStart ?? now;
  const to = range.to && range.to < thisMonthEnd ? range.to : thisMonthEnd;
  const months = from <= to ? monthsBetween(from, to) : [];

  const billed = billedByService(
    rows.map((r) => ({
      serviceId: r.serviceId,
      monthlyFee: toNum(r.monthlyFee),
      startDate: r.startDate,
      endDate: r.endDate,
      tenantFrom: r.tenant.moveInDate,
      tenantUntil: earliest(r.tenant.moveOutDate, r.tenant.leaseEndDate),
    })),
    months
  );

  const byService = services.map((s) => {
    const byMonth = billed.get(s.id) ?? months.map(() => 0);
    const total = Math.round(byMonth.reduce((sum, n) => sum + n, 0) * 100) / 100;
    return { id: s.id, name: s.name, total, byMonth };
  });

  return {
    label: range.label,
    months: months.map(monthKey),
    services: byService,
    total: Math.round(byService.reduce((sum, s) => sum + s.total, 0) * 100) / 100,
  };
}
