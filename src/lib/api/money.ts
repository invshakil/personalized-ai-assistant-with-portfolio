// Typed client for the Money Manager API. Components call these instead of
// inlining fetch + URLs. Returns the unwrapped `data` payload; throws on error.
import { apiGet, apiPost, apiPut, apiDelete, apiUpload, downloadUrl } from "./client";
import type {
  MoneyAccountRow,
  MoneyAccountType,
  AccountTypeRow,
  MoneyCategoryRow,
  MoneyCategoryGroupRow,
  MoneyCategoryKind,
  MoneyEntryRow,
  EntryPage,
  CategoryBreakdown,
  MoneyEntryDirection,
  MoneyEntryMethod,
  BeneficiaryRow,
  BeneficiaryDetail,
  ObligationRow,
  ObligationDiscountRow,
  ObligationType,
  ObligationDirection,
  ObligationStatus,
  MoneyDashboardData,
  FxRateResult,
} from "@/types";

export interface AccountPayload {
  name: string;
  accountTypeId: string;
  currency?: string;
  openingBalance?: number;
  creditLimit?: number | null;
  isActive?: boolean;
  /** Make this the account pickers pre-select for its type (clears the type's previous default). */
  isTypeDefault?: boolean;
  /** Sort this account first in every picker and list. */
  isPinned?: boolean;
  notes?: string | null;
}

export interface AccountTypePayload {
  name: string;
  kind: MoneyAccountType;
}

export interface CategoryPayload {
  name: string;
  kind: MoneyCategoryKind;
  isActive?: boolean;
}

export interface MergeCategoryPayload {
  /** The category that keeps the entries. */
  targetId: string;
  /** Delete the emptied duplicate afterwards. Defaults to true server-side. */
  deleteSource?: boolean;
}

export interface MergeCategoryResult {
  movedEntries: number;
  sourceDeleted: boolean;
  sourceName: string;
  targetName: string;
}

export interface EntryPayload {
  date: string;
  direction: "CREDIT" | "DEBIT";
  amount: number;
  categoryId: string;
  accountId?: string | null;
  beneficiaryId?: string | null;
  obligationId?: string | null;
  description?: string | null;
  notes?: string | null;
  /** How a CREDIT arrived (cash/bank transfer/etc.); CREDIT-only. */
  method?: MoneyEntryMethod | null;
  /** Fee the account charges for this entry — booked as a separate linked expense. 0/null removes it on update. */
  fee?: number | null;
}

export interface TransferPayload {
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  date: string;
  description?: string | null;
  notes?: string | null;
  /** Destination amount (destination currency) — required for a cross-currency transfer. */
  toAmount?: number;
  /** Fee charged by the source (source currency) — booked as a separate expense. */
  fee?: number;
}

export interface ObligationPayload {
  type: ObligationType;
  direction?: ObligationDirection;
  amount: number;
  frequency?: string | null;
  startDate: string;
  endDate?: string | null;
  status?: ObligationStatus;
  notes?: string | null;
}

export interface PaymentPayload {
  amount: number;
  date: string;
  obligationId?: string | null;
  direction?: "DEBIT" | "CREDIT";
  accountId?: string | null;
  categoryId?: string | null;
  description?: string | null;
  notes?: string | null;
  /** Fee the account charges for the payment — booked as a separate linked expense. */
  fee?: number | null;
  /** Discount on the chosen loan, given with this payment (no money moves for it). */
  discount?: number | null;
}

export interface DiscountPayload {
  obligationId: string;
  amount: number;
  date: string;
  notes?: string | null;
}

export interface CategoryGroupPayload {
  name: string;
  categoryIds: string[];
}

export interface EntryFilters {
  period?: string;
  from?: string;
  to?: string;
  categoryIds?: string[];
  /** Category groups; a union with `categoryIds`. */
  groupIds?: string[];
  accountIds?: string[];
  beneficiaryId?: string;
  currencies?: string[];
  /** Case-insensitive description search. */
  q?: string;
  direction?: MoneyEntryDirection;
  sortBy?: "date" | "amount" | "category";
  sortDir?: "asc" | "desc";
  limit?: number;
}

export interface RangeParams {
  period?: string;
  from?: string;
  to?: string;
}

// CSV import shapes
export interface ImportMapping {
  date: string;
  amount: string;
  direction?: string;
  defaultDirection?: "CREDIT" | "DEBIT";
  category?: string;
  defaultCategory?: string;
  account?: string;
  defaultAccountId?: string;
  description?: string;
  notes?: string;
  /** Preview-only: ask the AI to suggest categories for uncategorised rows. */
  aiCategorize?: boolean;
  /** Commit-only: the reviewed suggestions the preview returned. */
  aiCategories?: Record<string, string>;
}

export interface ImportPreviewRow {
  rowNumber: number;
  date: string | null;
  direction: "CREDIT" | "DEBIT" | null;
  amount: number | null;
  categoryName: string | null;
  categorySource: "column" | "ai" | "default" | null;
  categoryConfidence: number | null;
  accountName: string | null;
  description: string | null;
  notes: string | null;
  duplicate: boolean;
  error: string | null;
}

export interface ImportPreviewResult {
  headers: string[];
  totalRows: number;
  validRows: number;
  duplicateRows: number;
  errorRows: number;
  newCategories: string[];
  rows: ImportPreviewRow[];
  aiSuggestedRows: number;
  aiCategories: Record<string, string>;
}

export interface ImportBatchRow {
  id: string;
  fileName: string;
  rowCount: number;
  importedAt: string;
  currentEntryCount: number;
}

function qs(params: Record<string, string | string[] | number | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === "") continue;
    if (Array.isArray(v)) {
      if (v.length > 0) sp.set(k, v.join(","));
    } else {
      sp.set(k, String(v));
    }
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export const moneyApi = {
  // FX rate (BDT per 1 unit of `from`) — prefill for foreign transfers
  getFxRate: (from: string) => apiGet<FxRateResult>(`/fx-rate${qs({ from })}`),

  // Dashboard
  dashboard: (params: RangeParams = {}) =>
    apiGet<MoneyDashboardData>(`/money/dashboard${qs({ ...params })}`),

  // Accounts
  listAccounts: () => apiGet<MoneyAccountRow[]>("/money/accounts"),
  createAccount: (body: AccountPayload) => apiPost<MoneyAccountRow>("/money/accounts", body),
  updateAccount: (id: string, body: Partial<AccountPayload>) =>
    apiPut<MoneyAccountRow>(`/money/accounts/${id}`, body),
  deleteAccount: (id: string) =>
    apiDelete<{ deleted: boolean; error?: string }>(`/money/accounts/${id}`),

  // Account types
  listAccountTypes: () => apiGet<AccountTypeRow[]>("/money/account-types"),
  createAccountType: (body: AccountTypePayload) =>
    apiPost<AccountTypeRow>("/money/account-types", body),
  updateAccountType: (
    id: string,
    body: Partial<Pick<AccountTypeRow, "name" | "isActive" | "sortOrder">>
  ) => apiPut<AccountTypeRow>(`/money/account-types/${id}`, body),
  deleteAccountType: (id: string) =>
    apiDelete<{ deleted: boolean; error?: string }>(`/money/account-types/${id}`),

  // Categories
  listCategories: (kind?: MoneyCategoryKind) =>
    apiGet<MoneyCategoryRow[]>(`/money/categories${qs({ kind })}`),
  createCategory: (body: CategoryPayload) => apiPost<MoneyCategoryRow>("/money/categories", body),
  updateCategory: (id: string, body: Partial<CategoryPayload>) =>
    apiPut<MoneyCategoryRow>(`/money/categories/${id}`, body),
  deleteCategory: (id: string) =>
    apiDelete<{ deleted: boolean; error?: string }>(`/money/categories/${id}`),
  // Category groups
  listCategoryGroups: () => apiGet<MoneyCategoryGroupRow[]>("/money/category-groups"),
  createCategoryGroup: (body: CategoryGroupPayload) =>
    apiPost<MoneyCategoryGroupRow>("/money/category-groups", body),
  updateCategoryGroup: (id: string, body: Partial<CategoryGroupPayload>) =>
    apiPut<MoneyCategoryGroupRow>(`/money/category-groups/${id}`, body),
  deleteCategoryGroup: (id: string) =>
    apiDelete<{ deleted: boolean }>(`/money/category-groups/${id}`),
  /** Fold `id` (the duplicate) into `targetId`, moving all of its entries across. */
  mergeCategory: (id: string, body: MergeCategoryPayload) =>
    apiPost<MergeCategoryResult>(`/money/categories/${id}/merge`, body),

  // Entries (ledger)
  listEntries: (filters: EntryFilters = {}) =>
    apiGet<MoneyEntryRow[]>(`/money/entries${qs({ ...filters })}`),
  /** One page of the ledger, with the count and totals over every matching entry. */
  listEntriesPage: (filters: EntryFilters, page: number, pageSize: number) =>
    apiGet<EntryPage>(`/money/entries${qs({ ...filters, page, pageSize })}`),
  /** The filtered ledger summed per category, in sections per picked group. */
  entriesByCategory: (filters: EntryFilters) =>
    apiGet<CategoryBreakdown>(`/money/entries/by-category${qs({ ...filters })}`),
  /** Download URL for the filtered ledger as CSV or PDF (open with window.open). */
  entriesExportUrl: (filters: EntryFilters, format: "csv" | "pdf") =>
    downloadUrl("/money/entries/export", { ...filters, format }),
  createEntry: (body: EntryPayload) => apiPost<MoneyEntryRow>("/money/entries", body),
  updateEntry: (id: string, body: Partial<EntryPayload>) =>
    apiPut<MoneyEntryRow>(`/money/entries/${id}`, body),
  deleteEntry: (id: string) => apiDelete<{ deleted: boolean }>(`/money/entries/${id}`),

  // Transfers
  transfer: (body: TransferPayload) => apiPost<MoneyEntryRow>("/money/transfers", body),

  // Beneficiaries + obligations + payments
  listBeneficiaries: () => apiGet<BeneficiaryRow[]>("/money/beneficiaries"),
  getBeneficiary: (id: string) => apiGet<BeneficiaryDetail>(`/money/beneficiaries/${id}`),
  createBeneficiary: (body: {
    name: string;
    relationship?: string | null;
    phone?: string | null;
    notes?: string | null;
  }) => apiPost<BeneficiaryRow>("/money/beneficiaries", body),
  updateBeneficiary: (
    id: string,
    body: Partial<{
      name: string;
      relationship: string | null;
      phone: string | null;
      isActive: boolean;
      notes: string | null;
    }>
  ) => apiPut<BeneficiaryRow>(`/money/beneficiaries/${id}`, body),
  deleteBeneficiary: (id: string) =>
    apiDelete<{ deleted: boolean; error?: string }>(`/money/beneficiaries/${id}`),
  createObligation: (beneficiaryId: string, body: ObligationPayload) =>
    apiPost<ObligationRow>(`/money/beneficiaries/${beneficiaryId}/obligations`, body),
  updateObligation: (
    beneficiaryId: string,
    obligationId: string,
    body: Partial<ObligationPayload>
  ) =>
    apiPut<ObligationRow>(
      `/money/beneficiaries/${beneficiaryId}/obligations/${obligationId}`,
      body
    ),
  deleteObligation: (beneficiaryId: string, obligationId: string) =>
    apiDelete<{ deleted: boolean }>(
      `/money/beneficiaries/${beneficiaryId}/obligations/${obligationId}`
    ),
  recordPayment: (beneficiaryId: string, body: PaymentPayload) =>
    apiPost<MoneyEntryRow>(`/money/beneficiaries/${beneficiaryId}/payments`, body),
  applyDiscount: (beneficiaryId: string, body: DiscountPayload) =>
    apiPost<ObligationDiscountRow>(`/money/beneficiaries/${beneficiaryId}/discounts`, body),
  deleteDiscount: (beneficiaryId: string, discountId: string) =>
    apiDelete<{ deleted: boolean }>(
      `/money/beneficiaries/${beneficiaryId}/discounts/${discountId}`
    ),
  /** Download URL for this person's payment statement PDF (open with window.open). */
  personStatementUrl: (beneficiaryId: string) =>
    downloadUrl(`/money/beneficiaries/${beneficiaryId}/statement`),

  // CSV import
  previewImport: (file: File, mapping: ImportMapping) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("mapping", JSON.stringify(mapping));
    return apiUpload<ImportPreviewResult>("/money/import/preview", fd);
  },
  commitImport: (file: File, mapping: ImportMapping, includeDuplicates = false) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("mapping", JSON.stringify(mapping));
    fd.append("includeDuplicates", String(includeDuplicates));
    return apiUpload<{ batchId: string; imported: number; skipped: number }>(
      "/money/import/commit",
      fd
    );
  },
  listImportBatches: () => apiGet<ImportBatchRow[]>("/money/import/batches"),
  deleteImportBatch: (id: string) =>
    apiDelete<{ deleted: boolean; removedEntries: number }>(`/money/import/batches/${id}`),
};
