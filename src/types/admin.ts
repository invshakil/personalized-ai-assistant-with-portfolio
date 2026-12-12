// Admin surface — shared types (assistant chat, dashboard overview, database
// backups, theme preferences). Re-exported through the @/types barrel.

// ── Assistant chat ──
export interface Message {
  role: "user" | "assistant";
  content: string;
}

// ── Overview (dashboard) ──
interface OverviewMoney {
  income: number;
  costs: number; // salaries + expenses
  salaries: number;
  expenses: number;
  net: number;
}

export interface AdminOverview {
  monthLabel: string; // "June 2026"
  fiscalYear: string; // "2025-2026"
  finance: {
    month: OverviewMoney;
    fiscalYear: OverviewMoney;
    subscriptionRunRate: number; // current-month effective ৳/mo
    subscriptionCount: number;
  };
  property: {
    collected: number;
    expected: number;
    expenses: number;
    net: number;
    occupiedUnits: number;
    totalUnits: number;
    overdueCount: number;
    totalDue: number;
    topDue: {
      tenantName: string;
      unitNumber: string | null;
      totalDue: number;
      monthsUnpaid: number;
      alert: "OVERDUE" | "PENDING";
    }[];
  };
  money: {
    income: number; // this month, ledger CREDIT into INCOME categories
    expense: number; // this month, ledger DEBIT from EXPENSE categories
    savings: number; // income - expense
    savingsRate: number; // 0..1
    cashPosition: number; // sum of non-CC account balances
    cardDebt: number; // |sum of CC account negative balances|
    owedByMe: number; // money you owe people
    owedToMe: number; // money people owe you
    topCategory: { id: string; name: string; total: number } | null;
  };
}

// ── Database backups ──
export type BackupFrequency = "off" | "daily" | "weekly";

export interface AdminBackupSettings {
  frequency: BackupFrequency;
  retentionCount: number;
  lastRunAt: string | null;
  lastStatus: "ok" | "error" | null;
  lastError: string | null;
  driveConnected: boolean;
  driveEmail: string | null;
}

export interface AdminBackupRecord {
  id: string;
  filename: string;
  sizeBytes: number;
  location: "local" | "local+drive" | "drive";
  driveFileId: string | null;
  trigger: "manual" | "scheduled";
  status: "ok" | "error";
  error: string | null;
  createdAt: string;
}

export interface AdminBackupState {
  settings: AdminBackupSettings;
  records: AdminBackupRecord[];
  driveConfigured: boolean; // OAuth client env present
  backupDir: string; // absolute server path where dumps live (for restore command)
  databaseName: string; // target DB name (for restore command)
}

// ── Theme preferences ──
export type ThemeMode = "light" | "dark" | "system";
export type CardShadow = "none" | "soft" | "elevated";
export type Density = "compact" | "comfortable";

export interface AdminThemeSettings {
  mode: ThemeMode;
  primaryColor: string;
  cardShadow: CardShadow;
  cardBorder: boolean;
  borderRadius: number;
  density: Density;
  fontSize: number;
}

// ── Application log (/admin/logs) ──
export type LogLevelName = "INFO" | "WARN" | "ERROR";
export type LogSortBy = "createdAt" | "level" | "source";

export interface LogRow {
  id: string;
  level: LogLevelName;
  source: string;
  message: string;
  context: unknown;
  createdAt: string;
}

export interface LogPage {
  rows: LogRow[];
  total: number;
  page: number;
  pageSize: number;
  /** Distinct sources present in the log, for the filter dropdown. */
  sources: string[];
}

// ── Monthly brief (/admin/reports/monthly) ──
export interface BriefBusinessMonth {
  income: number; // realized BDT
  costs: number; // salaries + expenses
  net: number;
}

export interface BriefPropertyMonth {
  collected: number; // cash that came in, as the property report's "Rent collected"
  advance: number; // rent covered from tenants' advances
  expenses: number;
  net: number; // collected + advance − expenses
}

export interface BriefMoneyMonth {
  income: number;
  expense: number;
  savings: number;
  savingsRate: number; // savings / income, 0 when no income
}

export interface BriefCategory {
  categoryId: string;
  name: string;
  total: number; // this month, BDT
  previous: number; // the month before, BDT
}

/**
 * Three figures for one month: the month itself, the one before, a year before.
 * A month with nothing recorded is null, so it is never compared as a zero.
 */
export interface BriefCompare<T> {
  current: T;
  previous: T | null;
  lastYear: T | null;
}

export interface BriefTrendPoint {
  period: string; // "2026-11"
  business: number;
  property: number;
  savings: number;
}

export interface MonthlyBrief {
  month: string; // "2026-11"
  monthLabel: string; // "November 2026"
  previousLabel: string; // "October 2026"
  lastYearLabel: string; // "November 2025"
  isCurrentMonth: boolean;
  business: BriefCompare<BriefBusinessMonth> & {
    topClient: { name: string; income: number } | null;
  };
  property: BriefCompare<BriefPropertyMonth> & {
    expected: number; // rent billed this month, including carried arrears
    owed: number; // unpaid on each tenant's latest bill up to this month
    tenantsOwing: number;
    occupiedUnits: number;
    totalUnits: number;
  };
  money: BriefCompare<BriefMoneyMonth> & {
    categories: BriefCategory[]; // largest this month first
    biggestChange: BriefCategory | null; // largest rise or fall from the month before
  };
  balances: { cash: number; cardDebt: number; asOf: string };
  trend: BriefTrendPoint[]; // six months, oldest first, ending with this month
}
