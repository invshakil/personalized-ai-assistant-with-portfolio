// A person's payment statement: every payment to or from them and every loan
// discount, oldest first, with totals. Pure functions over the detail the People
// drawer already loads — unit-tested without a database.
import type {
  BeneficiaryDetail,
  MoneyEntryRow,
  ObligationDiscountRow,
  ObligationRow,
} from "@/types";

/** DISCOUNT: they let go of part of what I owe. FORGIVEN: I let go of part of what they owe. */
export type StatementLineKind = "PAID" | "RECEIVED" | "DISCOUNT" | "FORGIVEN";

export interface StatementLine {
  date: string; // ISO
  kind: StatementLineKind;
  account: string | null;
  details: string;
  amount: number;
  currency: string;
}

export interface StatementTotals {
  /** Σ paid to them, per currency (BDT first). */
  paid: { currency: string; amount: number }[];
  /** Σ they paid me, per currency (BDT first). */
  received: { currency: string; amount: number }[];
  /** Σ discounts on what I owe them, in BDT like the loans. */
  discounted: number;
  /** Σ of what they owed me that I forgave, in BDT. */
  forgiven: number;
  /** What I still owe them, and what they still owe me (BDT). */
  stillOwedByMe: number;
  stillOwedToMe: number;
}

const day = (iso: string) => iso.slice(0, 10);

/** "Due from 2024-01-01" — loans carry no name, so their start date tells them apart. */
function loanLabel(o: ObligationRow | undefined): string | null {
  if (!o) return null;
  const kind = o.type === "RECURRING" ? "Allowance" : o.direction === "OWED_BY_ME" ? "Due" : "Loan";
  return `${kind} from ${day(o.startDate)}`;
}

function paymentDetails(p: MoneyEntryRow, loans: Map<string, ObligationRow>): string {
  const parts = [
    p.obligationId ? loanLabel(loans.get(p.obligationId)) : null,
    p.description,
    p.notes,
  ].filter((x): x is string => !!x && x.trim() !== "");
  return parts.join(" · ") || "—";
}

function discountDetails(d: ObligationDiscountRow, loans: Map<string, ObligationRow>): string {
  const parts = [loanLabel(loans.get(d.obligationId)), d.notes].filter(
    (x): x is string => !!x && x.trim() !== ""
  );
  return parts.join(" · ") || "—";
}

/**
 * Payments and discounts in one list, oldest first. On the same day a payment
 * comes before the discount given with it, and same-day rows keep the order they
 * were entered in (inputs arrive newest first, so they are reversed before the
 * stable sort). Transfers are never tagged to a person, so only DEBIT (I paid)
 * and CREDIT (they paid) entries appear.
 */
export function personStatementLines(
  detail: Pick<BeneficiaryDetail, "payments" | "discounts" | "obligations">
): StatementLine[] {
  const loans = new Map(detail.obligations.map((o) => [o.id, o]));
  const lines: StatementLine[] = [];
  for (const p of [...detail.payments].reverse()) {
    if (p.direction === "TRANSFER") continue;
    lines.push({
      date: p.date,
      kind: p.direction === "DEBIT" ? "PAID" : "RECEIVED",
      account: p.accountName,
      details: paymentDetails(p, loans),
      amount: p.amount,
      currency: p.currency,
    });
  }
  for (const d of [...detail.discounts].reverse()) {
    lines.push({
      date: d.date,
      kind: loans.get(d.obligationId)?.direction === "OWED_TO_ME" ? "FORGIVEN" : "DISCOUNT",
      account: null,
      details: discountDetails(d, loans),
      amount: d.amount,
      currency: "BDT",
    });
  }
  const order: Record<StatementLineKind, number> = {
    PAID: 0,
    RECEIVED: 0,
    DISCOUNT: 1,
    FORGIVEN: 1,
  };
  return lines.sort(
    (a, b) => day(a.date).localeCompare(day(b.date)) || order[a.kind] - order[b.kind]
  );
}

const sum = (lines: StatementLine[]) =>
  Math.round(lines.reduce((s, l) => s + l.amount, 0) * 100) / 100;

function byCurrency(lines: StatementLine[]): { currency: string; amount: number }[] {
  const m = new Map<string, number>();
  for (const l of lines) m.set(l.currency, (m.get(l.currency) ?? 0) + l.amount);
  return [...m.entries()]
    .map(([currency, amount]) => ({ currency, amount: Math.round(amount * 100) / 100 }))
    .sort((a, b) =>
      a.currency === "BDT" ? -1 : b.currency === "BDT" ? 1 : a.currency.localeCompare(b.currency)
    );
}

/** Totals for the foot of the statement. Different currencies are never added together. */
export function personStatementTotals(
  lines: StatementLine[],
  detail: Pick<BeneficiaryDetail, "outstandingByMe" | "outstandingToMe">
): StatementTotals {
  return {
    paid: byCurrency(lines.filter((l) => l.kind === "PAID")),
    received: byCurrency(lines.filter((l) => l.kind === "RECEIVED")),
    discounted: sum(lines.filter((l) => l.kind === "DISCOUNT")),
    forgiven: sum(lines.filter((l) => l.kind === "FORGIVEN")),
    stillOwedByMe: detail.outstandingByMe,
    stillOwedToMe: detail.outstandingToMe,
  };
}
