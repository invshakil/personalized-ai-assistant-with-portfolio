// What happens to a tenant's services and bills when they leave. Every way a
// tenant can leave (deactivate, lease expiry, handover during payment generation,
// move-out settlement) goes through these, so a past tenant never keeps an active
// service or an unpaid bill they don't owe.
import { db, type DbClient } from "@/lib/db";

/** End every service the tenant still has, as of `endDate`. */
export async function endTenantServices(
  tenantId: string,
  endDate: Date,
  client: DbClient = db
): Promise<number> {
  const { count } = await client.tenantService.updateMany({
    where: { tenantId, isActive: true },
    data: { isActive: false, endDate },
  });
  return count;
}

/**
 * Delete the tenant's untouched bills from (`month`, `year`) on: PENDING, with
 * nothing paid, no advance applied and no transaction recorded. A bill with any
 * money on it is kept, so income history never changes.
 */
export async function removeUnpaidBillsFrom(
  tenantId: string,
  month: number,
  year: number,
  client: DbClient = db
): Promise<number> {
  const { count } = await client.payment.deleteMany({
    where: {
      tenantId,
      status: "PENDING",
      amountPaid: 0,
      advanceApplied: 0,
      transactions: { none: {} },
      OR: [{ year: { gt: year } }, { year, month: { gte: month } }],
    },
  });
  return count;
}
