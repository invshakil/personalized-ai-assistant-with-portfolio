import fs from "fs/promises";
import path from "path";
import { db } from "@/lib/db";

const httpError = (message: string, status: number) =>
  Object.assign(new Error(message), { status });

/**
 * Permanently delete a past external member: their bills, services, charges,
 * vouchers, rent changes, documents and the member. Refused while they are
 * active, for a resident tenant, and when any bill has money recorded on it,
 * because deleting that would change income history.
 */
export async function deleteExternalMember(id: string) {
  const name = await db.$transaction(async (tx) => {
    const member = await tx.tenant.findUnique({
      where: { id },
      select: { name: true, isExternal: true, isActive: true },
    });
    if (!member) throw httpError("Member not found", 404);
    if (!member.isExternal) throw httpError("Only external members can be deleted", 400);
    if (member.isActive) throw httpError("Mark the member as past before deleting them", 400);

    const billsWithMoney = await tx.payment.count({
      where: {
        tenantId: id,
        OR: [
          { amountPaid: { gt: 0 } },
          { advanceApplied: { gt: 0 } },
          { transactions: { some: {} } },
        ],
      },
    });
    if (billsWithMoney > 0) {
      throw httpError(
        `${member.name} has ${billsWithMoney} bill${billsWithMoney === 1 ? "" : "s"} with money recorded, ` +
          "so deleting them would change your income history. Keep them as a past member instead.",
        400
      );
    }

    // Payment transactions and documents cascade with their parents.
    await tx.payment.deleteMany({ where: { tenantId: id } });
    await tx.tenantService.deleteMany({ where: { tenantId: id } });
    await tx.oneOffCharge.deleteMany({ where: { tenantId: id } });
    await tx.voucher.deleteMany({ where: { tenantId: id } });
    await tx.rentChange.deleteMany({ where: { tenantId: id } });
    await tx.tenant.delete({ where: { id } });
    return member.name;
  });

  // Uploaded files live outside the database. The row is gone either way, so a
  // missing folder is fine.
  await fs.rm(path.join(process.cwd(), "uploads", "tenants", id), {
    recursive: true,
    force: true,
  });

  return { deleted: true, name };
}
