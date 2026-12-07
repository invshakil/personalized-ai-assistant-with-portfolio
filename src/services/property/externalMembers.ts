import fs from "fs/promises";
import path from "path";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { toNum } from "./_serializers";

const httpError = (message: string, status: number) =>
  Object.assign(new Error(message), { status });

/** A bill with no money on it: no cash, no advance, no transaction. Pending or overdue alike. */
const UNTOUCHED_BILL = {
  amountPaid: 0,
  advanceApplied: 0,
  transactions: { none: {} },
} as const;

/**
 * Permanently delete a past external member: their bills, services, charges,
 * vouchers, rent changes, documents and the member. Refused while they are
 * active, for a resident tenant, while they hold an unsettled advance, and when
 * any bill has money recorded on it, because deleting that would change income
 * history.
 */
export async function deleteExternalMember(id: string) {
  const name = await db.$transaction(async (tx) => {
    const member = await tx.tenant.findUnique({
      where: { id },
      select: {
        name: true,
        isExternal: true,
        isActive: true,
        advancePaid: true,
        advanceAmount: true,
        advanceSettled: true,
      },
    });
    if (!member) throw httpError("Member not found", 404);
    if (!member.isExternal) throw httpError("Only external members can be deleted", 400);
    if (member.isActive) throw httpError("Mark the member as past before deleting them", 400);
    if (member.advancePaid && toNum(member.advanceAmount) > 0 && !member.advanceSettled) {
      throw httpError(
        `${member.name} still has an advance on record that hasn't been settled. ` +
          "Settle it before deleting them, or keep them as a past member.",
        400
      );
    }

    // Delete the untouched bills first, then refuse if any bill is left. The
    // untouched rule is checked by the delete itself, so a payment recorded
    // meanwhile keeps its bill and the whole delete is rolled back.
    await tx.payment.deleteMany({ where: { tenantId: id, ...UNTOUCHED_BILL } });
    const billsWithMoney = await tx.payment.count({ where: { tenantId: id } });
    if (billsWithMoney > 0) {
      throw httpError(
        `${member.name} has ${billsWithMoney} bill${billsWithMoney === 1 ? "" : "s"} with money recorded, ` +
          "so deleting them would change your income history. Keep them as a past member instead.",
        400
      );
    }

    // Documents cascade with the tenant.
    await tx.tenantService.deleteMany({ where: { tenantId: id } });
    await tx.oneOffCharge.deleteMany({ where: { tenantId: id } });
    await tx.voucher.deleteMany({ where: { tenantId: id } });
    await tx.rentChange.deleteMany({ where: { tenantId: id } });
    await tx.tenant.delete({ where: { id } });
    return member.name;
  });

  // Uploaded files live outside the database. The member is already gone, so a
  // failure here is logged rather than reported as a failed delete.
  let filesRemoved = true;
  try {
    await fs.rm(path.join(process.cwd(), "uploads", "tenants", id), {
      recursive: true,
      force: true,
    });
  } catch (error) {
    filesRemoved = false;
    logger.error("property", "Could not remove a deleted member's uploaded files", {
      tenantId: id,
      error,
    });
  }

  return { deleted: true, name, filesRemoved };
}
