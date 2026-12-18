// Money Manager — accounts (cash, bank, mobile wallet, credit card). Balances
// are derived purely from the ledger:
//   balance = openingBalance + Σ(CREDIT) − Σ(DEBIT) − Σ(TRANSFER-out) + Σ(TRANSFER-in)
// Asset accounts: positive = money held. Credit card: negative = owed;
// availableCredit = creditLimit + balance. Nothing is stored as a running total.
import { db, type DbClient } from "@/lib/db";
import { MoneyAccountType } from "@prisma/client";
import { toNum } from "./_serializers";
import { resolveAccountType } from "./accountTypes";
import type { MoneyAccountRow } from "@/types";

interface Flows {
  credit: number;
  debit: number;
  transferOut: number;
  transferIn: number;
}

/**
 * Build a per-account flow map from the whole ledger (single grouped scan), or
 * from the entries dated on or before `asOf` when it is given.
 */
async function accountFlows(asOf?: Date): Promise<Map<string, Flows>> {
  const dated = asOf ? { date: { lte: asOf } } : {};
  const [byDir, transfersIn] = await Promise.all([
    db.moneyEntry.groupBy({
      by: ["accountId", "direction"],
      where: { accountId: { not: null }, ...dated },
      _sum: { amount: true },
    }),
    db.moneyEntry.groupBy({
      by: ["transferAccountId"],
      where: { direction: "TRANSFER", transferAccountId: { not: null }, ...dated },
      // Transfer-in is the DESTINATION-currency amount (toAmount), which equals
      // `amount` for same-currency transfers (and for all backfilled legacy rows).
      _sum: { toAmount: true },
    }),
  ]);

  const map = new Map<string, Flows>();
  const get = (id: string) =>
    map.get(id) ?? map.set(id, { credit: 0, debit: 0, transferOut: 0, transferIn: 0 }).get(id)!;

  for (const r of byDir) {
    if (!r.accountId) continue;
    const f = get(r.accountId);
    const amt = toNum(r._sum.amount);
    if (r.direction === "CREDIT") f.credit += amt;
    else if (r.direction === "DEBIT") f.debit += amt;
    else f.transferOut += amt; // TRANSFER leaving the source account (source currency)
  }
  for (const r of transfersIn) {
    if (!r.transferAccountId) continue;
    get(r.transferAccountId).transferIn += toNum(r._sum.toAmount);
  }
  return map;
}

function balanceOf(openingBalance: number, f: Flows | undefined): number {
  if (!f) return openingBalance;
  return openingBalance + f.credit - f.debit - f.transferOut + f.transferIn;
}

/**
 * Every account with its ledger balance. With `asOf`, the balance counting only
 * entries dated on or before it, for the accounts that existed by then: created
 * by that date, or with entries dated by then (opening balances are often
 * back-dated, so the creation date alone would drop real accounts).
 */
export async function listAccountsWithBalances(asOf?: Date): Promise<MoneyAccountRow[]> {
  const [accounts, flows] = await Promise.all([
    db.moneyAccount.findMany({
      // Pinned first within active and within inactive: every list and picker
      // that takes this order shows the accounts you use most at the top.
      orderBy: [{ isActive: "desc" }, { isPinned: "desc" }, { name: "asc" }],
      include: {
        _count: { select: { entries: true } },
        accountType: { select: { name: true, isActive: true, sortOrder: true } },
      },
    }),
    accountFlows(asOf),
  ]);

  const existed = (a: (typeof accounts)[number]) => !asOf || a.createdAt <= asOf || flows.has(a.id);

  return accounts.filter(existed).map((a) => {
    const opening = toNum(a.openingBalance);
    const balance = balanceOf(opening, flows.get(a.id));
    const limit = a.creditLimit == null ? null : toNum(a.creditLimit);
    return {
      id: a.id,
      name: a.name,
      type: a.type,
      accountTypeId: a.accountTypeId,
      accountTypeName: a.accountType.name,
      accountTypeActive: a.accountType.isActive,
      accountTypeSortOrder: a.accountType.sortOrder,
      currency: a.currency,
      openingBalance: opening,
      creditLimit: limit,
      isActive: a.isActive,
      isTypeDefault: a.isTypeDefault,
      isPinned: a.isPinned,
      notes: a.notes,
      balance,
      availableCredit: a.type === "CREDIT_CARD" && limit != null ? limit + balance : null,
      entryCount: a._count.entries,
    };
  });
}

/**
 * Single-account balance (used by tools/CLI). Pass `client` to read inside the
 * caller's transaction, so a balance check and the write it guards see one state.
 */
export async function getAccountBalance(id: string, client: DbClient = db): Promise<number> {
  const account = await client.moneyAccount.findUnique({
    where: { id },
    select: { openingBalance: true },
  });
  if (!account) throw new Error("Account not found");

  const [byDir, transferIn] = await Promise.all([
    client.moneyEntry.groupBy({
      by: ["direction"],
      where: { accountId: id },
      _sum: { amount: true },
    }),
    client.moneyEntry.aggregate({
      where: { direction: "TRANSFER", transferAccountId: id },
      _sum: { toAmount: true },
    }),
  ]);

  let balance = toNum(account.openingBalance);
  for (const r of byDir) {
    const amt = toNum(r._sum.amount);
    if (r.direction === "CREDIT") balance += amt;
    else balance -= amt; // DEBIT and TRANSFER-out both reduce the source
  }
  balance += toNum(transferIn._sum.toAmount); // arrives in this account's currency
  return balance;
}

export interface CreateAccountInput {
  name: string;
  /** The account type. Takes precedence over `type`. */
  accountTypeId?: string | null;
  /** A bare kind — resolves to the first active type of that kind. */
  type?: MoneyAccountType | null;
  currency?: string;
  openingBalance?: number;
  creditLimit?: number | null;
  isActive?: boolean;
  /** Pickers pre-select this account whenever its type is chosen. One per type. */
  isTypeDefault?: boolean;
  /** Sort first in every picker and list. */
  isPinned?: boolean;
  notes?: string | null;
}

/**
 * Keep "default for its type" unique: before an account becomes the default,
 * drop the flag from every other account under that type.
 */
async function clearTypeDefault(tx: DbClient, accountTypeId: string, exceptId?: string) {
  await tx.moneyAccount.updateMany({
    where: { accountTypeId, isTypeDefault: true, ...(exceptId && { id: { not: exceptId } }) },
    data: { isTypeDefault: false },
  });
}

export async function createAccount(input: CreateAccountInput) {
  const t = await resolveAccountType({ accountTypeId: input.accountTypeId, kind: input.type });
  return db.$transaction(async (tx) => {
    if (input.isTypeDefault) await clearTypeDefault(tx, t.id);
    return tx.moneyAccount.create({
      data: {
        name: input.name,
        type: t.kind,
        accountTypeId: t.id,
        currency: (input.currency ?? "BDT").toUpperCase(),
        openingBalance: input.openingBalance ?? 0,
        creditLimit: t.kind === "CREDIT_CARD" ? (input.creditLimit ?? null) : null,
        isActive: input.isActive ?? true,
        isTypeDefault: input.isTypeDefault ?? false,
        isPinned: input.isPinned === true,
        notes: input.notes ?? null,
      },
    });
  });
}

export interface UpdateAccountInput {
  name?: string;
  accountTypeId?: string;
  /** A bare kind — ignored when `accountTypeId` is given. */
  type?: MoneyAccountType;
  currency?: string;
  openingBalance?: number;
  creditLimit?: number | null;
  isActive?: boolean;
  /** Pickers pre-select this account whenever its type is chosen. One per type. */
  isTypeDefault?: boolean;
  /** Sort first in every picker and list. Ordering only. */
  isPinned?: boolean;
  notes?: string | null;
}

export async function updateAccount(id: string, input: UpdateAccountInput) {
  // Changing currency once entries exist would desync the denormalized
  // MoneyEntry.currency and mix units in the balance — block it.
  if (input.currency) {
    const account = await db.moneyAccount.findUnique({
      where: { id },
      select: { currency: true },
    });
    const nextCurrency = input.currency.toUpperCase();
    if (account && account.currency !== nextCurrency) {
      const entryCount = await db.moneyEntry.count({
        where: { OR: [{ accountId: id }, { transferAccountId: id }] },
      });
      if (entryCount > 0) {
        throw new Error(
          "Cannot change an account's currency once it has ledger entries. Create a new account instead."
        );
      }
    }
  }

  // Re-typing: only to an active type, and the kind snapshot follows the type.
  // Leaving the type as it is never trips the archive check, so an account
  // under an archived type can still be renamed or deactivated.
  let retype: { accountTypeId: string; type: MoneyAccountType } | null = null;
  if (input.accountTypeId || input.type) {
    const current = await db.moneyAccount.findUnique({
      where: { id },
      select: { accountTypeId: true, type: true },
    });
    const unchanged = input.accountTypeId
      ? current?.accountTypeId === input.accountTypeId
      : current?.type === input.type;
    if (!unchanged) {
      const t = await resolveAccountType({ accountTypeId: input.accountTypeId, kind: input.type });
      retype = { accountTypeId: t.id, type: t.kind };
    }
  }

  return db.$transaction(async (tx) => {
    if (input.isTypeDefault) {
      const typeId =
        retype?.accountTypeId ??
        (
          await tx.moneyAccount.findUniqueOrThrow({
            where: { id },
            select: { accountTypeId: true },
          })
        ).accountTypeId;
      await clearTypeDefault(tx, typeId, id);
    }
    return tx.moneyAccount.update({
      where: { id },
      data: {
        ...(input.name && { name: input.name }),
        ...retype,
        ...(input.currency && { currency: input.currency.toUpperCase() }),
        ...(input.openingBalance != null && { openingBalance: input.openingBalance }),
        ...(input.creditLimit !== undefined && { creditLimit: input.creditLimit }),
        ...(input.isActive != null && { isActive: input.isActive }),
        // A re-typed account cannot carry its old type's default across.
        ...(input.isTypeDefault != null
          ? { isTypeDefault: input.isTypeDefault }
          : retype && { isTypeDefault: false }),
        // Only a real boolean: the route passes the request body through.
        ...(typeof input.isPinned === "boolean" && { isPinned: input.isPinned }),
        ...(input.notes !== undefined && { notes: input.notes }),
      },
    });
  });
}

export async function deleteAccount(id: string) {
  const count = await db.moneyEntry.count({
    where: { OR: [{ accountId: id }, { transferAccountId: id }] },
  });
  if (count > 0) {
    return {
      deleted: false,
      error: `Account is referenced by ${count} entry(ies); deactivate it instead.`,
    };
  }
  await db.moneyAccount.delete({ where: { id } });
  return { deleted: true };
}
