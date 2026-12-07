// What happens to a tenant's services and bills when they leave, and when they
// come back. Every way a tenant can leave (deactivate, lease expiry, handover
// during payment generation, move-out settlement) goes through `closeOutTenant`,
// so a past tenant never keeps an active service or an unpaid bill they don't owe.
import { db, type DbClient } from "@/lib/db";

/**
 * End every service the tenant still has, as of `endDate`. A service that
 * already had an earlier end date keeps it.
 */
export async function endTenantServices(
  tenantId: string,
  endDate: Date,
  client: DbClient = db
): Promise<number> {
  const moved = await client.tenantService.updateMany({
    where: { tenantId, isActive: true, OR: [{ endDate: null }, { endDate: { gt: endDate } }] },
    data: { isActive: false, endDate },
  });
  const kept = await client.tenantService.updateMany({
    where: { tenantId, isActive: true },
    data: { isActive: false },
  });
  return moved.count + kept.count;
}

/**
 * Re-open the services that ended when the tenant left on `leftOn`, for a
 * tenant who is made active again. Services that ended on another date were
 * ended on purpose and stay ended.
 */
export async function reopenTenantServices(
  tenantId: string,
  leftOn: Date,
  client: DbClient = db
): Promise<number> {
  const { count } = await client.tenantService.updateMany({
    where: { tenantId, isActive: false, endDate: leftOn },
    data: { isActive: true, endDate: null },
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

/**
 * A tenant has left on `leftOn`: end their services, and for an external
 * member drop their untouched bills from the month they left. An external
 * member isn't billed for the month they leave; a resident still owes it.
 */
export async function closeOutTenant(
  tenant: { id: string; isExternal: boolean },
  leftOn: Date,
  client: DbClient = db
): Promise<void> {
  await endTenantServices(tenant.id, leftOn, client);
  if (tenant.isExternal) {
    await removeUnpaidBillsFrom(tenant.id, leftOn.getMonth() + 1, leftOn.getFullYear(), client);
  }
}
