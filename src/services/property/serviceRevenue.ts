// What each add-on service billed over a period. Payments are one total per
// tenant per month, so a service's share isn't stored anywhere: it is rebuilt
// from the assignment history. A month is billed in full when the service and
// the tenant's stay overlap it; an external member isn't billed for the month
// they leave. This is an estimate: payment generation bills whatever services
// are active when it runs, so a fee change or a service ended mid-month can
// make an old bill differ from the figure here.
import { db } from "@/lib/db";
import { toNum } from "./_serializers";
import { PERIOD_TOKENS, resolveRange, type RangeInput } from "@/services/_shared/dateRange";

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

/** The last moment before `d`'s month began. */
const endOfPreviousMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, -1);

/** The longest period one report covers: 20 years. */
export const MAX_REPORT_MONTHS = 240;

const httpError = (message: string, status: number) =>
  Object.assign(new Error(message), { status });

/**
 * The first month a period starts in. A rolling "last N months" period is the N
 * calendar months up to and including this one, not N months back from today,
 * which would touch N + 1 calendar months.
 */
function periodStart(input: RangeInput, from: Date | null, now: Date): Date | null {
  const token = input.period ?? "";
  const known = !input.from && !input.to && (PERIOD_TOKENS as string[]).includes(token);
  const rolling = known && /^last_(\d+)_months$/.exec(token);
  if (rolling) return new Date(now.getFullYear(), now.getMonth() - Number(rolling[1]) + 1, 1);
  return from;
}

/** Billed revenue per service over a period; defaults to this year, never past this month. */
export async function getServiceRevenue(input: RangeInput = {}) {
  const range = resolveRange(input, "this_year");
  if ((range.from && isNaN(range.from.getTime())) || (range.to && isNaN(range.to.getTime()))) {
    throw httpError("From and To must be dates like 2026-01-31", 400);
  }
  const [services, rows] = await Promise.all([
    db.addOnService.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.tenantService.findMany({
      select: {
        serviceId: true,
        monthlyFee: true,
        startDate: true,
        endDate: true,
        tenant: {
          select: { isExternal: true, moveInDate: true, moveOutDate: true, leaseEndDate: true },
        },
      },
    }),
  ]);

  const now = new Date();
  const thisMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const firstStart = rows.reduce<Date | null>((min, r) => earliest(min, r.startDate), null);
  const to = range.to && range.to < thisMonthEnd ? range.to : thisMonthEnd;
  const oldest = new Date(to.getFullYear(), to.getMonth() - MAX_REPORT_MONTHS + 1, 1);
  const asked = periodStart(input, range.from, now);
  if (asked && asked < oldest) {
    throw httpError("Pick a period of 20 years or less", 400);
  }
  // "All time" starts at the first assignment, capped to the longest period.
  const fromAll = firstStart ? (firstStart > oldest ? firstStart : oldest) : now;
  const from = asked ?? fromAll;
  const months = from <= to ? monthsBetween(from, to) : [];

  const billed = billedByService(
    rows.map((r) => ({
      serviceId: r.serviceId,
      monthlyFee: toNum(r.monthlyFee),
      startDate: r.startDate,
      endDate: r.endDate,
      tenantFrom: r.tenant.moveInDate,
      tenantUntil: earliest(
        // An external member's bills from the month they leave are dropped.
        r.tenant.isExternal && r.tenant.moveOutDate
          ? endOfPreviousMonth(r.tenant.moveOutDate)
          : r.tenant.moveOutDate,
        r.tenant.leaseEndDate
      ),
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
