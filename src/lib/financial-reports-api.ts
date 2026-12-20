import { API_URL } from "@/lib/api";

const BASE = `${API_URL}/hospital/financial-reports`;
const ACCOUNT_BASE = `${API_URL}/hospital/accounts`;

export type DateRange = { fromDate?: string; toDate?: string };
export type AccountType = "asset" | "liability" | "equity" | "income" | "expense";

export interface ReportSummary {
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  totalIncome: number;
  totalExpenses: number;
  netProfit: number;
  accountCount: number;
}
export interface TrialBalanceRow {
  accountId: string;
  code: string;
  name: string;
  type: AccountType;
  group?: string;
  debit: number;
  credit: number;
  closingDebit: number;
  closingCredit: number;
}
export interface TrialBalanceReport {
  rows: TrialBalanceRow[];
  totals: {
    debit: number;
    credit: number;
    closingDebit: number;
    closingCredit: number;
    difference: number;
  };
  period: DateRange;
}
export interface PLRow {
  accountId: string;
  code: string;
  name: string;
  group?: string;
  type: "income" | "expense";
  amount: number;
}
export interface ProfitAndLossReport {
  income: PLRow[];
  expenses: PLRow[];
  totalIncome: number;
  totalExpenses: number;
  netProfit: number;
  period: DateRange;
}
export interface BalanceSheetRow {
  accountId: string;
  code: string;
  name: string;
  group?: string;
  type: "asset" | "liability" | "equity";
  balance: number;
}
export interface BalanceSheetReport {
  assets: BalanceSheetRow[];
  liabilities: BalanceSheetRow[];
  equity: BalanceSheetRow[];
  currentPeriodProfit: number;
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  totalLiabilitiesAndEquity: number;
  difference: number;
  period: DateRange;
}
export interface CashFlowRow {
  date: string;
  reference: string;
  narration: string;
  inflow: number;
  outflow: number;
  net: number;
}
export interface CashFlowReport {
  cashAccounts: Array<{ _id: string; code: string; name: string }>;
  rows: CashFlowRow[];
  totalInflow: number;
  totalOutflow: number;
  netCashFlow: number;
  note: string;
  period: DateRange;
}
export interface LedgerEntry {
  journalId: string;
  date: string;
  reference: string;
  narration: string;
  description: string;
  debit: number;
  credit: number;
  runningBalance: number;
}
export interface GeneralLedgerReport {
  account: { _id: string; code: string; name: string; type: AccountType };
  openingBalance: number;
  entries: LedgerEntry[];
  closingBalance: number;
  period: DateRange;
}
export interface ReportAccount {
  _id: string;
  code: string;
  name: string;
  type: AccountType;
  group?: string;
  status?: string;
}

type Envelope<T> = { success: boolean; message?: string; data: T };

function getToken() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("pharmaos_token") || "";
}
async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    cache: "no-store",
  });
  const result = (await response.json().catch(() => ({}))) as Partial<Envelope<T>>;
  if (!response.ok || result.success === false) {
    throw new Error(result.message || `Request failed (${response.status})`);
  }
  return result.data as T;
}
function query(params: DateRange = {}) {
  const search = new URLSearchParams();
  if (params.fromDate) search.set("fromDate", params.fromDate);
  if (params.toDate) search.set("toDate", params.toDate);
  const value = search.toString();
  return value ? `?${value}` : "";
}
export const money = (value: number | undefined) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
export const dateLabel = (value?: string) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

export const getReportSummary = (range: DateRange = {}) =>
  request<ReportSummary>(`/summary${query(range)}`);
export const getTrialBalanceReport = (range: DateRange = {}) =>
  request<TrialBalanceReport>(`/trial-balance${query(range)}`);
export const getProfitAndLossReport = (range: DateRange = {}) =>
  request<ProfitAndLossReport>(`/profit-and-loss${query(range)}`);
export const getBalanceSheetReport = (range: DateRange = {}) =>
  request<BalanceSheetReport>(`/balance-sheet${query(range)}`);
export const getCashFlowReport = (range: DateRange = {}) =>
  request<CashFlowReport>(`/cash-flow${query(range)}`);
export const getGeneralLedgerReport = (accountId: string, range: DateRange = {}) =>
  request<GeneralLedgerReport>(`/general-ledger/${encodeURIComponent(accountId)}${query(range)}`);

export async function getReportAccounts(): Promise<ReportAccount[]> {
  const response = await fetch(`${ACCOUNT_BASE}/accounts?status=active`, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
    cache: "no-store",
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.success === false) {
    throw new Error(result.message || `Unable to load accounts (${response.status})`);
  }
  return Array.isArray(result.data) ? result.data : [];
}
