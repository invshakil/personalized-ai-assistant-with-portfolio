// Money Manager — the personal cash-flow ledger. A single table holds every
// flow: income (CREDIT), expenses/payments (DEBIT), and account-to-account
// moves (TRANSFER). Payments to people are DEBIT entries tagged with a
// beneficiaryId (and obligationId for loan repayments). Account balances and
// the savings number are derived from these rows — see accounts.ts / dashboard.ts.
import { db, type DbClient } from "@/lib/db";
import { MoneyEntryDirection, MoneyEntrySource, Prisma, type TripCategory } from "@prisma/client";
import { resolveRange, dateColumnWhere, type RangeInput } from "@/services/_shared/dateRange";
import { getFxRateToBdt } from "@/services/_shared/fx";
import { ensureCategory } from "./categories";
import { toNum, toIso } from "./_serializers";
import type { EntryCurrencyTotal, EntryPage, MoneyEntryRow, MoneyEntryMethod } from "@/types";

const ENTRY_INCLUDE = {
  category: { select: { name: true, kind: true } },
  account: { select: { name: true, type: true, accountType: { select: { name: true } } } },
  transferAccount: { select: { name: true } },
  beneficiary: { select: { name: true } },
  // Fee entries booked against this entry (a transfer's or a payment's charge).
  transferFees: { select: { amount: true } },
} satisfies Prisma.MoneyEntryInclude;

type EntryWithRelations = Prisma.MoneyEntryGetPayload<{ include: typeof ENTRY_INCLUDE }>;

function serializeEntry(e: EntryWithRelations): MoneyEntryRow {
  return {
    id: e.id,
    date: toIso(e.date)!,
    direction: e.direction,
    amount: toNum(e.amount),
    currency: e.currency,
    toAmount: e.toAmount == null ? null : toNum(e.toAmount),
    fxRate: e.fxRate == null ? null : toNum(e.fxRate),
    categoryId: e.categoryId,
    categoryName: e.category?.name ?? null,
    categoryKind: e.category?.kind ?? null,
    accountId: e.accountId,
    accountName: e.account?.name ?? null,
    accountType: e.account?.type ?? null,
    accountTypeName: e.account?.accountType.name ?? null,
    transferAccountId: e.transferAccountId,
    transferAccountName: e.transferAccount?.name ?? null,
    beneficiaryId: e.beneficiaryId,
    beneficiaryName: e.beneficiary?.name ?? null,
    obligationId: e.obligationId,
    description: e.description,
    notes: e.notes,
    method: e.method,
    source: e.source,
    tripId: e.tripId,
    tripCategory: e.tripCategory,
    fee: e.transferFees.reduce((sum, f) => sum + toNum(f.amount), 0),
    feeForEntryId: e.feeForTransferId,
  };
}

/**
 * Book the charge an account levies for moving money out — a bank transfer
 * fee, a mobile-wallet cash-out charge — as its own EXPENSE DEBIT on the same
 * account, linked to the parent entry (TRANSFER or DEBIT/CREDIT) so deleting
 * the parent cascades the fee away. The parent keeps the amount the other side
 * actually received; the account is debited `amount + fee`.
 */
async function createFeeEntry(
  tx: DbClient,
  parent: {
    id: string;
    date: Date;
    accountId: string | null;
    currency: string;
    description: string | null;
  },
  fee: number
) {
  const feeCategoryId = await ensureCategory("Transfer Fee", "EXPENSE", tx);
  return tx.moneyEntry.create({
    data: {
      date: parent.date,
      direction: MoneyEntryDirection.DEBIT,
      amount: fee,
      currency: parent.currency,
      categoryId: feeCategoryId,
      accountId: parent.accountId,
      feeForTransferId: parent.id,
      description: parent.description ? `Transfer fee — ${parent.description}` : "Transfer fee",
      source: MoneyEntrySource.MANUAL,
    },
  });
}

function assertFee(fee: number | null | undefined): number {
  const n = fee ?? 0;
  if (!Number.isFinite(n) || n < 0) throw new Error("fee must be a finite, non-negative number");
  return n;
}

export type EntrySortBy = "date" | "amount" | "category";
export type EntrySortDir = "asc" | "desc";

export interface GetEntriesOpts extends RangeInput {
  categoryIds?: string[];
  /**
   * Category groups: entries in any category of these groups. Together with
   * `categoryIds` it is a union: the groups' categories plus the ones named.
   */
  groupIds?: string[];
  accountIds?: string[];
  direction?: MoneyEntryDirection;
  beneficiaryId?: string;
  /** Filter to entries belonging to a specific trip. */
  tripId?: string;
  /** Filter to entries in a specific currency (BDT | USD | EUR | …). */
  currencies?: string[];
  /** Case-insensitive search over the description field. */
  q?: string;
  sortBy?: EntrySortBy;
  sortDir?: EntrySortDir;
  limit?: number;
}

/** Map a sort selection to a Prisma orderBy; date always falls back to createdAt. */
function entryOrderBy(
  sortBy: EntrySortBy = "date",
  dir: EntrySortDir = "desc"
): Prisma.MoneyEntryOrderByWithRelationInput[] {
  switch (sortBy) {
    // `id` last, so rows that tie on every other key keep one fixed order and
    // a page boundary never shows a row twice or skips one.
    case "amount":
      return [{ amount: dir }, { date: "desc" }, { id: "asc" }];
    case "category":
      return [{ category: { name: dir } }, { date: "desc" }, { id: "asc" }];
    case "date":
    default:
      return [{ date: dir }, { createdAt: dir }, { id: "asc" }];
  }
}

/** The Prisma filter for a set of Ledger options. Shared by the list, the page and the totals. */
export function entryWhere(opts: GetEntriesOpts): Prisma.MoneyEntryWhereInput {
  const range = resolveRange(opts, "all");
  // Two OR clauses (categories/groups, and from/into accounts) must both hold.
  const and: Prisma.MoneyEntryWhereInput[] = [];
  const byCategory: Prisma.MoneyEntryWhereInput[] = [
    ...(opts.categoryIds?.length ? [{ categoryId: { in: opts.categoryIds } }] : []),
    ...(opts.groupIds?.length
      ? [{ category: { groups: { some: { id: { in: opts.groupIds } } } } }]
      : []),
  ];
  if (byCategory.length) and.push({ OR: byCategory });
  if (opts.accountIds?.length) {
    and.push({
      OR: [{ accountId: { in: opts.accountIds } }, { transferAccountId: { in: opts.accountIds } }],
    });
  }
  return {
    ...dateColumnWhere(range),
    ...(and.length && { AND: and }),
    ...(opts.direction && { direction: opts.direction }),
    ...(opts.beneficiaryId && { beneficiaryId: opts.beneficiaryId }),
    ...(opts.tripId && { tripId: opts.tripId }),
    ...(opts.currencies?.length && { currency: { in: opts.currencies } }),
    ...(opts.q && { description: { contains: opts.q, mode: "insensitive" } }),
  };
}

export async function getEntries(opts: GetEntriesOpts = {}): Promise<MoneyEntryRow[]> {
  const entries = await db.moneyEntry.findMany({
    where: entryWhere(opts),
    orderBy: entryOrderBy(opts.sortBy, opts.sortDir),
    include: ENTRY_INCLUDE,
    ...(opts.limit && { take: opts.limit }),
  });
  return entries.map(serializeEntry);
}

export const ENTRY_PAGE_SIZE = 100;
export const MAX_ENTRY_PAGE_SIZE = 500;

export interface EntryPageOpts {
  /** 1-based. Past the last page serves the last page. */
  page?: number;
  pageSize?: number;
}

/** One sum row from the totals query: a currency × direction pair. */
export interface EntrySumRow {
  currency: string;
  direction: MoneyEntryDirection;
  amount: number;
}

/**
 * Fold currency × direction sums into income/expense/net per currency.
 * Transfers move money between your own accounts, so they are neither. BDT
 * first, then the rest alphabetically.
 */
export function foldCurrencyTotals(rows: EntrySumRow[]): EntryCurrencyTotal[] {
  const m = new Map<string, { income: number; expense: number }>();
  for (const r of rows) {
    if (r.direction === MoneyEntryDirection.TRANSFER) continue;
    const t = m.get(r.currency) ?? { income: 0, expense: 0 };
    if (r.direction === MoneyEntryDirection.CREDIT) t.income += r.amount;
    else t.expense += r.amount;
    m.set(r.currency, t);
  }
  return [...m.entries()]
    .map(([currency, v]) => ({ currency, ...v, net: v.income - v.expense }))
    .sort((a, b) =>
      a.currency === "BDT" ? -1 : b.currency === "BDT" ? 1 : a.currency.localeCompare(b.currency)
    );
}

/**
 * One page of the Ledger. The count and the totals cover every matching entry,
 * so the summary above the table is exact whatever page is shown. `limit` is
 * ignored here: the page size is the limit.
 */
export async function getEntriesPage(
  opts: GetEntriesOpts = {},
  { page = 1, pageSize = ENTRY_PAGE_SIZE }: EntryPageOpts = {}
): Promise<EntryPage> {
  const size = Math.min(Math.max(Math.trunc(pageSize) || ENTRY_PAGE_SIZE, 1), MAX_ENTRY_PAGE_SIZE);
  const where = entryWhere(opts);
  const [total, sums] = await Promise.all([
    db.moneyEntry.count({ where }),
    db.moneyEntry.groupBy({ by: ["currency", "direction"], where, _sum: { amount: true } }),
  ]);
  const lastPage = Math.max(Math.ceil(total / size), 1);
  const current = Math.min(Math.max(Math.trunc(page) || 1, 1), lastPage);
  const rows = await db.moneyEntry.findMany({
    where,
    orderBy: entryOrderBy(opts.sortBy, opts.sortDir),
    include: ENTRY_INCLUDE,
    skip: (current - 1) * size,
    take: size,
  });
  return {
    rows: rows.map(serializeEntry),
    total,
    page: current,
    pageSize: size,
    totalsByCurrency: foldCurrencyTotals(
      sums.map((s) => ({
        currency: s.currency,
        direction: s.direction,
        amount: toNum(s._sum.amount ?? 0),
      }))
    ),
  };
}

export async function getEntry(id: string): Promise<MoneyEntryRow | null> {
  const e = await db.moneyEntry.findUnique({ where: { id }, include: ENTRY_INCLUDE });
  return e ? serializeEntry(e) : null;
}

/** A CREDIT must point at an INCOME category, a DEBIT at an EXPENSE category. */
async function assertCategoryMatchesDirection(
  categoryId: string,
  direction: "CREDIT" | "DEBIT",
  client: DbClient = db
): Promise<void> {
  const cat = await client.moneyCategory.findUnique({
    where: { id: categoryId },
    select: { kind: true },
  });
  if (!cat) throw new Error("Category not found");
  const expected = direction === "CREDIT" ? "INCOME" : "EXPENSE";
  if (cat.kind !== expected) {
    throw new Error(`A ${direction} entry needs an ${expected} category, not ${cat.kind}.`);
  }
}

/** method only makes sense on a CREDIT (money in / deposit) entry. */
function assertMethodAllowed(method: MoneyEntryMethod | null | undefined, direction: string) {
  if (method && direction !== "CREDIT") {
    throw new Error("method can only be set on a CREDIT (income/deposit) entry");
  }
}

/** The currency an account holds (BDT when no account / not found). */
async function accountCurrency(
  accountId: string | null | undefined,
  client: DbClient = db
): Promise<string> {
  if (!accountId) return "BDT";
  const acct = await client.moneyAccount.findUnique({
    where: { id: accountId },
    select: { currency: true },
  });
  return acct?.currency ?? "BDT";
}

/**
 * Capture the BDT-per-unit rate for a foreign currency: caller override wins,
 * else the live/cached rate, else 1 (so a missing feed never blocks a write).
 */
async function resolveEntryFxRate(currency: string, override?: number): Promise<number> {
  if (currency === "BDT") return 1;
  if (override && override > 0) return override;
  const live = await getFxRateToBdt(currency);
  return live.rate > 0 ? live.rate : 1;
}

export interface CreateEntryInput {
  date: string;
  direction: "CREDIT" | "DEBIT";
  /** Amount in the account's currency. */
  amount: number;
  categoryId: string;
  accountId?: string | null;
  beneficiaryId?: string | null;
  obligationId?: string | null;
  description?: string | null;
  notes?: string | null;
  /** How a CREDIT arrived (cash/bank transfer/etc.); CREDIT-only. */
  method?: MoneyEntryMethod | null;
  source?: MoneyEntrySource;
  /**
   * Currency of this entry. Defaults to the account's currency; only the
   * cross-domain bridge passes it explicitly. Must match the account currency.
   */
  currency?: string;
  /** Override the captured BDT rate (else live/cached, else 1). */
  fxRate?: number;
  /** Tag this entry to a trip (Trip Expense Manager). */
  tripId?: string | null;
  /** Trip budget bucket for a trip-tagged expense. */
  tripCategory?: TripCategory | null;
  /**
   * Charge the account levies for this entry (e.g. a bank's transfer fee when
   * paying someone), in the account's currency. Booked as a separate EXPENSE
   * DEBIT on the same account and linked to this entry, so the payee's amount
   * stays exact while the account is debited `amount + fee`.
   */
  fee?: number | null;
}

/**
 * Write a ledger entry. Pass `client` to enlist the write in the caller's
 * transaction, so a later failure in that transaction rolls this entry back too.
 */
export async function createEntry(
  input: CreateEntryInput,
  client: DbClient = db
): Promise<MoneyEntryRow> {
  if (!Number.isFinite(input.amount) || input.amount <= 0)
    throw new Error("amount must be a finite number greater than 0");
  await assertCategoryMatchesDirection(input.categoryId, input.direction, client);
  assertMethodAllowed(input.method, input.direction);

  const acctCurrency = await accountCurrency(input.accountId, client);
  const currency = (input.currency ?? acctCurrency).toUpperCase();
  if (input.accountId && currency !== acctCurrency) {
    throw new Error(`Entry currency ${currency} does not match account currency ${acctCurrency}`);
  }
  const fxRate = await resolveEntryFxRate(currency, input.fxRate);
  const fee = assertFee(input.fee);

  const run = async (tx: DbClient) => {
    const e = await tx.moneyEntry.create({
      data: {
        date: new Date(input.date),
        direction: input.direction,
        amount: input.amount,
        currency,
        fxRate,
        categoryId: input.categoryId,
        accountId: input.accountId ?? null,
        beneficiaryId: input.beneficiaryId ?? null,
        obligationId: input.obligationId ?? null,
        description: input.description ?? null,
        notes: input.notes ?? null,
        method: input.method ?? null,
        source: input.source ?? MoneyEntrySource.MANUAL,
        tripId: input.tripId ?? null,
        tripCategory: input.tripCategory ?? null,
      },
      include: ENTRY_INCLUDE,
    });
    if (fee > 0) {
      await createFeeEntry(tx, e, fee);
      return { ...e, transferFees: [{ amount: new Prisma.Decimal(fee) }] };
    }
    return e;
  };

  // The entry and its fee are one unit of work. A caller already inside a
  // transaction (recordPayment, the cross-domain bridge) joins it; otherwise a
  // fee opens one so a failed fee write cannot leave a half-booked payment.
  const e = client !== db || fee === 0 ? await run(client) : await db.$transaction(run);
  return serializeEntry(e);
}

export interface UpdateEntryInput {
  date?: string;
  direction?: "CREDIT" | "DEBIT";
  amount?: number;
  categoryId?: string;
  accountId?: string | null;
  beneficiaryId?: string | null;
  obligationId?: string | null;
  description?: string | null;
  notes?: string | null;
  /** How a CREDIT arrived (cash/bank transfer/etc.); CREDIT-only. */
  method?: MoneyEntryMethod | null;
  /** Re-tag to a trip (or null to untag). */
  tripId?: string | null;
  /** Change the trip budget bucket. */
  tripCategory?: TripCategory | null;
  /**
   * Replace the linked fee: a positive number upserts the fee entry, 0/null
   * removes it, undefined leaves it untouched.
   */
  fee?: number | null;
}

export async function updateEntry(id: string, input: UpdateEntryInput): Promise<MoneyEntryRow> {
  const current = await db.moneyEntry.findUnique({
    where: { id },
    select: {
      direction: true,
      categoryId: true,
      beneficiaryId: true,
      obligationId: true,
      _count: { select: { loanDiscounts: true } },
    },
  });
  if (!current) throw new Error("Entry not found");
  // A discount given with this payment belongs to the loan the payment pays. Moving
  // the payment to another loan, person or direction would leave it behind.
  const relinks =
    (input.obligationId !== undefined && input.obligationId !== current.obligationId) ||
    (input.beneficiaryId !== undefined && input.beneficiaryId !== current.beneficiaryId) ||
    (input.direction !== undefined && input.direction !== current.direction);
  if (relinks && current._count.loanDiscounts > 0) {
    throw new Error(
      "This payment has a discount given with it. Remove the discount in the person's payment history first, or delete the payment and record it again."
    );
  }
  if (current.direction === "TRANSFER") {
    throw new Error("Transfers cannot be edited as ledger entries; delete and re-create.");
  }
  if (input.amount != null && (!Number.isFinite(input.amount) || input.amount <= 0))
    throw new Error("amount must be a finite number greater than 0");

  const nextDirection = input.direction ?? (current.direction as "CREDIT" | "DEBIT");
  const nextCategoryId = input.categoryId ?? current.categoryId;
  if ((input.direction || input.categoryId) && nextCategoryId) {
    await assertCategoryMatchesDirection(nextCategoryId, nextDirection);
  }
  if (input.method) assertMethodAllowed(input.method, nextDirection);
  const explicitFee = input.fee === undefined ? undefined : assertFee(input.fee);
  // A partial update (the AI tool, any PUT without `fee`) that moves the
  // entry to another account or date must take the existing fee with it, or
  // the fee would stay booked against the old account.
  const feeMoves = explicitFee === undefined && (!!input.date || input.accountId !== undefined);

  const e = await db.$transaction(async (tx) => {
    let fee = explicitFee;
    if (feeMoves) {
      const existing = await tx.moneyEntry.aggregate({
        where: { feeForTransferId: id },
        _sum: { amount: true },
      });
      const sum = toNum(existing._sum.amount);
      if (sum > 0) fee = sum;
    }
    const updated = await tx.moneyEntry.update({
      where: { id },
      data: {
        ...(input.date && { date: new Date(input.date) }),
        ...(input.direction && { direction: input.direction }),
        ...(input.amount != null && { amount: input.amount }),
        ...(input.categoryId && { categoryId: input.categoryId }),
        ...(input.accountId !== undefined && { accountId: input.accountId }),
        ...(input.beneficiaryId !== undefined && { beneficiaryId: input.beneficiaryId }),
        ...(input.obligationId !== undefined && { obligationId: input.obligationId }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.notes !== undefined && { notes: input.notes }),
        ...(input.method !== undefined && { method: input.method }),
        ...(input.tripId !== undefined && { tripId: input.tripId }),
        ...(input.tripCategory !== undefined && { tripCategory: input.tripCategory }),
      },
      include: ENTRY_INCLUDE,
    });
    if (fee === undefined) return updated;

    // Rebuild the fee from the parent's current date/account so an edited
    // payment never leaves its fee on the old account or date.
    await tx.moneyEntry.deleteMany({ where: { feeForTransferId: id } });
    if (fee > 0) {
      await createFeeEntry(tx, updated, fee);
      return { ...updated, transferFees: [{ amount: new Prisma.Decimal(fee) }] };
    }
    return { ...updated, transferFees: [] };
  });
  return serializeEntry(e);
}

export async function deleteEntry(id: string) {
  // A conversion/exchange transfer is one half of a pair: earnings were realized
  // or re-denominated against it. Deleting it here would put the money back while
  // leaving those earnings settled — it has to be undone from Earnings instead.
  const settled = await db.earning.count({
    where: { OR: [{ transferEntryId: id }, { exchangeEntryId: id }] },
  });
  if (settled > 0) {
    throw new Error(
      `This transfer converted ${settled} earning${settled === 1 ? "" : "s"}. Reverse it from ` +
        `Financial Tracker → Earnings (the ↺ action on one of them) so the income is restored too.`
    );
  }
  await db.moneyEntry.delete({ where: { id } });
  return { deleted: true };
}

// ─── Transfers ───────────────────────────────────────────────────────────────

export interface RecordTransferInput {
  fromAccountId: string;
  toAccountId: string;
  /** Amount leaving the source, in the source account's currency. */
  amount: number;
  date: string;
  description?: string | null;
  notes?: string | null;
  /**
   * Amount arriving at the destination, in the DESTINATION currency. Required
   * for a cross-currency transfer; ignored (set = amount) for same-currency.
   */
  toAmount?: number;
  /**
   * Fee the source charges to move the money (e.g. a mobile-wallet cash-out
   * charge), in the SOURCE account's currency. Booked as a separate EXPENSE
   * DEBIT on the source account and linked to this transfer, so the source is
   * debited `amount + fee` while the destination still receives `toAmount`.
   */
  fee?: number;
  /** Tag this transfer to a trip (e.g. a BDT→local trip-wallet conversion). */
  tripId?: string | null;
}

/**
 * Move money between two accounts (e.g. bank → cash withdrawal, or paying a
 * credit-card bill bank → card). Recorded as ONE TRANSFER entry with no category;
 * excluded from income/expense/savings. The source loses `amount` (source
 * currency); the destination gains `toAmount` (destination currency). For a
 * same-currency transfer toAmount == amount and fxRate = 1; for a cross-currency
 * transfer the caller supplies toAmount and fxRate = toAmount / amount is stored.
 *
 * When `fee` > 0 the source is charged an extra EXPENSE DEBIT (in the source
 * currency) linked to the transfer; the transfer + fee are written atomically
 * and deleting the transfer cascades the fee away.
 */
export async function recordTransfer(
  input: RecordTransferInput,
  client?: DbClient
): Promise<MoneyEntryRow> {
  if (!Number.isFinite(input.amount) || input.amount <= 0)
    throw new Error("amount must be a finite number greater than 0");
  if (input.fromAccountId === input.toAccountId) {
    throw new Error("Transfer source and destination must be different accounts");
  }
  const fee = input.fee ?? 0;
  if (!Number.isFinite(fee) || fee < 0)
    throw new Error("fee must be a finite, non-negative number");

  const [from, to] = await Promise.all([
    db.moneyAccount.findUnique({ where: { id: input.fromAccountId }, select: { currency: true } }),
    db.moneyAccount.findUnique({ where: { id: input.toAccountId }, select: { currency: true } }),
  ]);
  if (!from || !to) throw new Error("Transfer account not found");

  const crossCurrency = from.currency !== to.currency;
  let toAmount = input.amount;
  let fxRate = 1;
  if (crossCurrency) {
    if (input.toAmount == null || !Number.isFinite(input.toAmount) || input.toAmount <= 0) {
      throw new Error(
        `Cross-currency transfer (${from.currency} → ${to.currency}) requires a positive destination amount`
      );
    }
    toAmount = input.toAmount;
    fxRate = Math.round((toAmount / input.amount) * 1e6) / 1e6;
  }

  // The transfer, its fee entry, and the fee category are one unit of work. When
  // the caller already has a transaction open (e.g. convertEarnings), join it
  // rather than nesting — Prisma has no nested interactive transactions.
  const run = async (tx: DbClient) => {
    const transfer = await tx.moneyEntry.create({
      data: {
        date: new Date(input.date),
        direction: MoneyEntryDirection.TRANSFER,
        amount: input.amount,
        currency: from.currency,
        toAmount,
        fxRate,
        categoryId: null,
        accountId: input.fromAccountId,
        transferAccountId: input.toAccountId,
        description: input.description ?? null,
        notes: input.notes ?? null,
        source: MoneyEntrySource.MANUAL,
        tripId: input.tripId ?? null,
      },
      include: ENTRY_INCLUDE,
    });

    if (fee > 0) {
      await createFeeEntry(tx, transfer, fee);
      return { ...transfer, transferFees: [{ amount: new Prisma.Decimal(fee) }] };
    }

    return transfer;
  };

  const e = client ? await run(client) : await db.$transaction(run);
  return serializeEntry(e);
}
