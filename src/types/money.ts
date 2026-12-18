// Money Manager (personal finance) — shared types. Re-exported through @/types.
// These are the JSON-safe DTO shapes returned by src/services/money/* and
// consumed by the client API, AI tools, and admin UI. Mirrors src/types/property.ts.
import type { TripCategory } from "./trip";

// ─── Enums (string-literal unions mirroring the Prisma enums) ────────────────

export type MoneyEntryDirection = "CREDIT" | "DEBIT" | "TRANSFER";
export type MoneyAccountType = "CASH" | "BANK" | "MOBILE_WALLET" | "CREDIT_CARD" | "OTHER";
export type MoneyCategoryKind = "INCOME" | "EXPENSE";
export type ObligationType = "RECURRING" | "LOAN";
export type ObligationDirection = "OWED_TO_ME" | "OWED_BY_ME";
export type ObligationStatus = "ACTIVE" | "CLOSED" | "CANCELLED";
export type MoneyEntrySource = "MANUAL" | "IMPORTED";
export type MoneyEntryMethod = "CASH" | "BANK_TRANSFER" | "MOBILE_BANKING" | "CHEQUE" | "OTHER";

// ─── Accounts ────────────────────────────────────────────────────────────────

export interface MoneyAccountRow {
  id: string;
  name: string;
  type: MoneyAccountType; // the kind — drives behaviour (credit card, trip posting)
  accountTypeId: string;
  accountTypeName: string;
  accountTypeActive: boolean; // false = its type is archived; hidden from pickers
  accountTypeSortOrder: number;
  currency: string; // BDT | USD | EUR — balance is in this currency
  openingBalance: number;
  creditLimit: number | null;
  isActive: boolean;
  isTypeDefault: boolean; // pickers pre-select this account when its type is chosen (one per type)
  isPinned: boolean; // sorts first in every picker and list; ordering only
  notes: string | null;
  // Computed (service layer):
  balance: number; // openingBalance + Σ credits − Σ debits ± transfers (in `currency`)
  availableCredit: number | null; // CREDIT_CARD only = creditLimit + balance
  entryCount: number;
}

// ─── Account types ───────────────────────────────────────────────────────────

/** A user-managed account type. `kind` is fixed at creation. */
export interface AccountTypeRow {
  id: string;
  name: string;
  kind: MoneyAccountType;
  isActive: boolean;
  sortOrder: number;
  accountCount: number;
}

// ─── Categories ──────────────────────────────────────────────────────────────

export interface MoneyCategoryRow {
  id: string;
  name: string;
  kind: MoneyCategoryKind;
  isActive: boolean;
  entryCount: number;
}

/** A named set of categories for Ledger filters and reports. */
export interface MoneyCategoryGroupRow {
  id: string;
  name: string;
  categoryIds: string[];
}

// ─── Ledger entries ────────────────────────────────────────────────────────--

export interface MoneyEntryRow {
  id: string;
  date: string; // ISO
  direction: MoneyEntryDirection;
  amount: number; // in `currency` (source account currency for TRANSFER)
  currency: string;
  toAmount: number | null; // TRANSFER: amount arriving at destination, in dest currency
  fxRate: number | null; // BDT per 1 unit of `currency` (null treated as 1)
  categoryId: string | null; // null for TRANSFER
  categoryName: string | null;
  categoryKind: MoneyCategoryKind | null;
  accountId: string | null;
  accountName: string | null;
  accountType: MoneyAccountType | null; // for the trip settlement split (cash/bank vs card)
  accountTypeName: string | null; // the account's named type — how the money moved
  transferAccountId: string | null;
  transferAccountName: string | null;
  beneficiaryId: string | null;
  beneficiaryName: string | null;
  obligationId: string | null;
  description: string | null;
  notes: string | null;
  method: MoneyEntryMethod | null; // LEGACY: how a CREDIT arrived. No longer set from the UI — the account's type says it; kept for old rows
  source: MoneyEntrySource;
  tripId: string | null; // set when this entry belongs to a trip
  tripCategory: TripCategory | null; // budget bucket for a trip-tagged expense
  fee: number; // total of the fee entries linked to this entry (0 when none), in `currency`
  feeForEntryId: string | null; // set on a fee entry: the TRANSFER/DEBIT/CREDIT it was charged for
}

/** Income, expense and net for one currency (transfers excluded): you can't add $ to ৳. */
export interface EntryCurrencyTotal {
  currency: string;
  income: number;
  expense: number;
  net: number;
}

/** One page of the Ledger, with totals over every matching entry, not just this page. */
export interface EntryPage {
  rows: MoneyEntryRow[];
  /** How many entries match the filters, across all pages. */
  total: number;
  /** The page served (1-based), clamped to the last page. */
  page: number;
  pageSize: number;
  totalsByCurrency: EntryCurrencyTotal[];
}

/** One category's totals in one currency, for the Ledger's "By category" view. */
export interface CategoryBreakdownRow {
  categoryId: string;
  name: string;
  kind: MoneyCategoryKind;
  currency: string;
  income: number;
  expense: number;
  /** Entries counted. */
  count: number;
  firstDate: string | null; // ISO
  lastDate: string | null; // ISO
  /** Share of its section's total for the same kind and currency, 0–1. */
  share: number;
}

/** A picked group (or "All categories" / "Other categories") with its subtotal. */
export interface CategoryBreakdownSection {
  groupId: string | null;
  name: string;
  rows: CategoryBreakdownRow[];
  totalsByCurrency: EntryCurrencyTotal[];
}

export interface CategoryBreakdown {
  sections: CategoryBreakdownSection[];
  /** Over every matching entry once, even when a category shows in two sections. */
  totalsByCurrency: EntryCurrencyTotal[];
  entryCount: number;
}

// ─── People you pay (beneficiaries + obligations) ──────────────────────────────

export interface ObligationRow {
  id: string;
  beneficiaryId: string;
  type: ObligationType;
  direction: ObligationDirection;
  amount: number; // recurring: per-period; loan: principal
  frequency: string | null;
  startDate: string; // ISO
  endDate: string | null; // ISO; null = ongoing
  status: ObligationStatus;
  notes: string | null;
  // Computed:
  totalPaid: number; // Σ of tagged repayment entries
  totalDiscounted: number; // Σ of discounts on this loan (no money moved)
  outstanding: number; // LOAN: amount − totalPaid − totalDiscounted (may be negative = overpaid); RECURRING: 0
}

/** Part of a loan's balance let go without money moving. Not a ledger entry. */
export interface ObligationDiscountRow {
  id: string;
  obligationId: string;
  amount: number; // BDT
  date: string; // ISO
  notes: string | null;
  paymentEntryId: string | null; // the payment it was given with, if any
}

export interface BeneficiaryRow {
  id: string;
  name: string;
  relationship: string | null;
  phone: string | null;
  isActive: boolean;
  notes: string | null;
  // Computed:
  obligationCount: number;
  totalPaid: number; // lifetime paid to this person
  outstandingByMe: number; // Σ open OWED_BY_ME loan balances
  outstandingToMe: number; // Σ open OWED_TO_ME loan balances
}

export interface BeneficiaryDetail extends BeneficiaryRow {
  obligations: ObligationRow[];
  payments: MoneyEntryRow[]; // entries tagged with this beneficiary, newest first
  discounts: ObligationDiscountRow[]; // discounts on this person's loans, newest first
}

// ─── Dashboard ─────────────────────────────────────────────────────────────--

export interface SavingsPoint {
  period: string; // "YYYY-MM"
  income: number;
  expense: number;
  savings: number;
}

export interface ExpenseCategorySlice {
  categoryId: string;
  name: string;
  total: number;
}

export interface VenturePoint {
  period: string; // "YYYY-MM"
  propertyNet: number; // read-only context (not summed into savings)
  businessNet: number;
  recordedIncome: number; // ledger income credits recorded that month, for comparison
}

export interface AccountBalanceSummary {
  id: string;
  name: string;
  type: MoneyAccountType;
  accountTypeName: string;
  currency: string;
  balance: number; // in `currency`
  creditLimit: number | null;
  availableCredit: number | null;
}

/** Per-currency asset-balance breakdown (for the combined-total panel). */
export interface CurrencyBalance {
  currency: string;
  native: number; // sum of asset-account balances in this currency
  rate: number | null; // BDT per 1 unit (null = no rate available)
  bdt: number; // native × rate (0 when rate unavailable)
}

export interface MoneyDashboardData {
  range: string; // human label
  totals: {
    income: number;
    expense: number;
    savings: number;
    savingsRate: number; // 0–1 (savings / income); 0 when income is 0
  };
  savings: SavingsPoint[]; // calendar-month series, oldest first
  expenseByCategory: ExpenseCategorySlice[]; // largest first
  accounts: AccountBalanceSummary[];
  cashPosition: number; // Σ asset-account balances in BDT (foreign converted at latest rate)
  cardDebt: number; // Σ owed across credit cards, in BDT (positive number)
  balancesByCurrency: CurrencyBalance[]; // per-currency asset breakdown (native + BDT)
  fxAsOf: string | null; // ISO timestamp of the latest FX rate used (null = all BDT)
  peopleOwed: {
    owedByMe: number; // total I still owe
    owedToMe: number; // total still owed to me
  };
  venture: VenturePoint[]; // read-only context panel
}
