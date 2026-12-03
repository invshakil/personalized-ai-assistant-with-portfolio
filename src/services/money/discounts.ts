// Money Manager — loan discounts. A discount lets go of part of a loan's balance
// without any money moving: the shop takes 500 less, or I forgive a friend the
// last 500. It is not a ledger entry, so no account, category or savings figure
// changes. A loan's balance is:
//   outstanding = principal − Σ(repayments in the loan's direction) − Σ(discounts)
// A discount can be given on its own or together with a payment (paymentEntryId);
// deleting that payment deletes the discount with it (FK cascade).
import { db, type DbClient } from "@/lib/db";
import { toIso, toNum } from "./_serializers";
import type { ObligationDiscountRow } from "@/types";

/** Leftover below half a paisa is rounding, not money still owed. */
const ROUNDING = 0.005;

/** Pure: why a discount of `amount` can't come off a loan with `outstanding` left, or null if it can. */
export function discountProblem(amount: number, outstanding: number): string | null {
  if (!Number.isFinite(amount) || amount <= 0) return "Discount must be greater than zero";
  if (outstanding <= ROUNDING) return "Nothing is left on this loan to discount";
  if (amount > outstanding + ROUNDING) {
    return `Discount can't be more than what's left on the loan (${outstanding.toFixed(2)})`;
  }
  return null;
}

/** Round to the paisa: amounts are Decimal(12,2), but JS subtraction leaves float dust. */
export function toPaisa(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Pure: a loan's balance after repayments and discounts, to the paisa (negative = overpaid). */
export function loanOutstanding(principal: number, repaid: number, discounted: number): number {
  return toPaisa(principal - repaid - discounted);
}

/** Map of obligationId → Σ discount amount. */
export async function obligationDiscountTotals(
  client: DbClient = db
): Promise<Map<string, number>> {
  const rows = await client.obligationDiscount.groupBy({
    by: ["obligationId"],
    _sum: { amount: true },
  });
  return new Map(rows.map((r) => [r.obligationId, toNum(r._sum.amount)]));
}

type DiscountRecord = {
  id: string;
  obligationId: string;
  amount: { toNumber(): number } | number;
  date: Date;
  notes: string | null;
  paymentEntryId: string | null;
};

function serializeDiscount(d: DiscountRecord): ObligationDiscountRow {
  return {
    id: d.id,
    obligationId: d.obligationId,
    amount: toNum(d.amount),
    date: toIso(d.date)!,
    notes: d.notes,
    paymentEntryId: d.paymentEntryId,
  };
}

/** Every discount on this person's loans, newest first. */
export async function getDiscounts(beneficiaryId: string): Promise<ObligationDiscountRow[]> {
  const rows = await db.obligationDiscount.findMany({
    where: { obligation: { beneficiaryId } },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });
  return rows.map(serializeDiscount);
}

export interface ApplyDiscountInput {
  beneficiaryId: string;
  obligationId: string;
  amount: number;
  date: string;
  notes?: string | null;
  /** The payment this discount was given with, if any. */
  paymentEntryId?: string | null;
}

/**
 * Take `amount` off a loan's balance. Only a loan of this person can be
 * discounted, and never by more than is left on it. Pass the transaction client
 * when the discount is saved together with a payment, so the payment counts.
 * The loan row is locked while the balance is checked and the discount saved,
 * so two discounts at once can't both fit into the same balance.
 */
export async function applyDiscount(
  input: ApplyDiscountInput,
  client: DbClient = db
): Promise<ObligationDiscountRow> {
  if (client === db) return db.$transaction((tx) => applyDiscount(input, tx));

  await client.$queryRaw`SELECT "id" FROM "BeneficiaryObligation" WHERE "id" = ${input.obligationId} FOR UPDATE`;
  const loan = await client.beneficiaryObligation.findUnique({
    where: { id: input.obligationId },
    select: { beneficiaryId: true, type: true, direction: true, amount: true },
  });
  if (!loan || loan.beneficiaryId !== input.beneficiaryId) {
    throw new Error("That loan doesn't belong to this person");
  }
  if (loan.type !== "LOAN") throw new Error("Only a loan or due can be discounted");

  const [repaid, discounted] = await Promise.all([
    client.moneyEntry.aggregate({
      where: {
        obligationId: input.obligationId,
        direction: loan.direction === "OWED_BY_ME" ? "DEBIT" : "CREDIT",
      },
      _sum: { amount: true },
    }),
    client.obligationDiscount.aggregate({
      where: { obligationId: input.obligationId },
      _sum: { amount: true },
    }),
  ]);
  const outstanding = loanOutstanding(
    toNum(loan.amount),
    toNum(repaid._sum.amount),
    toNum(discounted._sum.amount)
  );
  const problem = discountProblem(input.amount, outstanding);
  if (problem) throw new Error(problem);

  const created = await client.obligationDiscount.create({
    data: {
      obligationId: input.obligationId,
      amount: input.amount,
      date: new Date(input.date),
      notes: input.notes?.trim() || null,
      paymentEntryId: input.paymentEntryId ?? null,
    },
  });
  return serializeDiscount(created);
}

/** Undo a discount: the loan's balance goes back up by its amount. */
export async function deleteDiscount(beneficiaryId: string, id: string) {
  const found = await db.obligationDiscount.findFirst({
    where: { id, obligation: { beneficiaryId } },
    select: { id: true },
  });
  if (!found) {
    throw Object.assign(new Error("Discount not found for this person"), { status: 404 });
  }
  await db.obligationDiscount.delete({ where: { id } });
  return { deleted: true };
}
