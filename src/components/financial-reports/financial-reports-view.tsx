"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  Activity, AlertCircle, ArrowDownRight, ArrowUpRight, Download,
  FileBarChart, Loader2, RefreshCw, Scale, Search, Wallet,
} from "lucide-react";
import FinancialReportsShell from "./financial-reports-shell";
import {
  dateLabel, getBalanceSheetReport, getCashFlowReport, getGeneralLedgerReport,
  getProfitAndLossReport, getReportAccounts, getReportSummary, getTrialBalanceReport,
  money, type BalanceSheetReport, type CashFlowReport, type DateRange,
  type GeneralLedgerReport, type ProfitAndLossReport, type ReportAccount,
  type ReportSummary, type TrialBalanceReport,
} from "@/lib/financial-reports-api";

type ReportTab = "overview" | "trial-balance" | "profit-and-loss" | "balance-sheet" | "cash-flow" | "general-ledger";

const tabs: Array<{ id: ReportTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "trial-balance", label: "Trial balance" },
  { id: "profit-and-loss", label: "Profit & loss" },
  { id: "balance-sheet", label: "Balance sheet" },
  { id: "cash-flow", label: "Cash flow" },
  { id: "general-ledger", label: "General ledger" },
];

const today = new Date();
const financialYearStart = today.getMonth() >= 3
  ? `${today.getFullYear()}-04-01`
  : `${today.getFullYear() - 1}-04-01`;
const dateToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

export default function FinancialReportsView() {
  const [tab, setTab] = useState<ReportTab>("overview");
  const [fromDate, setFromDate] = useState(financialYearStart);
  const [toDate, setToDate] = useState(dateToday);
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [trial, setTrial] = useState<TrialBalanceReport | null>(null);
  const [pl, setPl] = useState<ProfitAndLossReport | null>(null);
  const [balance, setBalance] = useState<BalanceSheetReport | null>(null);
  const [cashFlow, setCashFlow] = useState<CashFlowReport | null>(null);
  const [ledger, setLedger] = useState<GeneralLedgerReport | null>(null);
  const [accounts, setAccounts] = useState<ReportAccount[]>([]);
  const [accountId, setAccountId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasGenerated, setHasGenerated] = useState(false);

  const range: DateRange = useMemo(() => ({
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  }), [fromDate, toDate]);

  useEffect(() => {
    getReportAccounts().then((data) => {
      setAccounts(data);
      if (data.length) setAccountId(data[0]._id);
    }).catch((e) => setError(e instanceof Error ? e.message : "Unable to load accounts."));
  }, []);

  const generate = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (tab === "overview") {
        const [s, t] = await Promise.all([getReportSummary(range), getTrialBalanceReport(range)]);
        setSummary(s); setTrial(t);
      } else if (tab === "trial-balance") {
        setTrial(await getTrialBalanceReport(range));
      } else if (tab === "profit-and-loss") {
        setPl(await getProfitAndLossReport(range));
      } else if (tab === "balance-sheet") {
        setBalance(await getBalanceSheetReport(range));
      } else if (tab === "cash-flow") {
        setCashFlow(await getCashFlowReport(range));
      } else if (tab === "general-ledger") {
        if (!accountId) throw new Error("Please select an account.");
        setLedger(await getGeneralLedgerReport(accountId, range));
      }
      setHasGenerated(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to generate report.");
    } finally {
      setLoading(false);
    }
  }, [tab, range, accountId]);

  useEffect(() => {
    if (tab === "overview" && !hasGenerated) void generate();
  }, [tab, hasGenerated, generate]);

  function exportCsv() {
    let rows: Array<Array<string | number>> = [];
    let filename = `pharmaos-${tab}.csv`;
    if (tab === "trial-balance" && trial) {
      rows = [["Code", "Account", "Type", "Debit", "Credit", "Closing Debit", "Closing Credit"],
        ...trial.rows.map(r => [r.code, r.name, r.type, r.debit, r.credit, r.closingDebit, r.closingCredit])];
    } else if (tab === "profit-and-loss" && pl) {
      rows = [["Category", "Code", "Account", "Amount"],
        ...pl.income.map(r => ["Income", r.code, r.name, r.amount]),
        ...pl.expenses.map(r => ["Expense", r.code, r.name, r.amount])];
    } else if (tab === "balance-sheet" && balance) {
      rows = [["Category", "Code", "Account", "Balance"],
        ...balance.assets.map(r => ["Asset", r.code, r.name, r.balance]),
        ...balance.liabilities.map(r => ["Liability", r.code, r.name, r.balance]),
        ...balance.equity.map(r => ["Equity", r.code, r.name, r.balance])];
    } else if (tab === "cash-flow" && cashFlow) {
      rows = [["Date", "Reference", "Narration", "Inflow", "Outflow", "Net"],
        ...cashFlow.rows.map(r => [dateLabel(r.date), r.reference, r.narration, r.inflow, r.outflow, r.net])];
    } else if (tab === "general-ledger" && ledger) {
      rows = [["Date", "Reference", "Description", "Debit", "Credit", "Running Balance"],
        ...ledger.entries.map(r => [dateLabel(r.date), r.reference, r.description, r.debit, r.credit, r.runningBalance])];
    } else if (tab === "overview" && summary) {
      rows = [["Metric", "Amount"], ["Assets", summary.totalAssets], ["Liabilities", summary.totalLiabilities],
        ["Equity", summary.totalEquity], ["Income", summary.totalIncome], ["Expenses", summary.totalExpenses],
        ["Net profit", summary.netProfit]];
    }
    if (!rows.length) {
      setError("Generate this report before exporting.");
      return;
    }
    const csv = rows.map(row => row.map(value => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = filename; anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <FinancialReportsShell>
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap gap-2">
          {tabs.map(item => (
            <button key={item.id} onClick={() => { setTab(item.id); setError(""); setHasGenerated(false); }}
              className={`rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${tab === item.id ? "bg-emerald-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"}`}>
              {item.label}
            </button>
          ))}
        </div>
        <div className="mt-5 grid gap-3 border-t border-slate-100 pt-5 md:grid-cols-[1fr_1fr_1.4fr_auto_auto] md:items-end">
          <label className="text-xs font-bold uppercase tracking-wide text-slate-500">From date
            <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"/>
          </label>
          <label className="text-xs font-bold uppercase tracking-wide text-slate-500">To date
            <input type="date" value={toDate} min={fromDate || undefined} onChange={e => setToDate(e.target.value)} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"/>
          </label>
          {tab === "general-ledger" ? (
            <label className="text-xs font-bold uppercase tracking-wide text-slate-500">Account
              <select value={accountId} onChange={e => setAccountId(e.target.value)} className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-emerald-500">
                <option value="">Select account</option>
                {accounts.map(a => <option key={a._id} value={a._id}>{a.code} · {a.name}</option>)}
              </select>
            </label>
          ) : <div className="hidden md:block"/>}
          <button onClick={() => void generate()} disabled={loading || (tab === "general-ledger" && !accountId)} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50">
            {loading ? <Loader2 size={16} className="animate-spin"/> : <RefreshCw size={16}/>} Generate
          </button>
          <button onClick={exportCsv} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50">
            <Download size={16}/> CSV
          </button>
        </div>
      </section>

      {error && <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={17} className="mt-0.5 shrink-0"/>{error}</div>}

      {tab === "overview" && summary && <Overview summary={summary} trial={trial}/>}
      {tab === "trial-balance" && trial && <TrialBalanceView data={trial}/>}
      {tab === "profit-and-loss" && pl && <ProfitLossView data={pl}/>}
      {tab === "balance-sheet" && balance && <BalanceSheetView data={balance}/>}
      {tab === "cash-flow" && cashFlow && <CashFlowView data={cashFlow}/>}
      {tab === "general-ledger" && ledger && <LedgerView data={ledger}/>}
      {!loading && !error && !hasData(tab, summary, trial, pl, balance, cashFlow, ledger) && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <FileBarChart className="mx-auto text-emerald-600" size={32}/>
          <h2 className="mt-3 font-bold text-slate-800">Your report will appear here</h2>
          <p className="mt-1 text-sm text-slate-500">Choose the date range and select Generate to view your financial report.</p>
        </div>
      )}
    </FinancialReportsShell>
  );
}

function hasData(tab: ReportTab, s: ReportSummary | null, t: TrialBalanceReport | null, p: ProfitAndLossReport | null, b: BalanceSheetReport | null, c: CashFlowReport | null, l: GeneralLedgerReport | null) {
  return tab === "overview" ? !!s : tab === "trial-balance" ? !!t : tab === "profit-and-loss" ? !!p : tab === "balance-sheet" ? !!b : tab === "cash-flow" ? !!c : !!l;
}

function Overview({ summary, trial }: { summary: ReportSummary; trial: TrialBalanceReport | null }) {
  const cards = [
    { label: "Total assets", value: summary.totalAssets, icon: Wallet, tone: "text-emerald-700", bg: "bg-emerald-50" },
    { label: "Total liabilities", value: summary.totalLiabilities, icon: Scale, tone: "text-sky-700", bg: "bg-sky-50" },
    { label: "Total income", value: summary.totalIncome, icon: ArrowUpRight, tone: "text-teal-700", bg: "bg-teal-50" },
    { label: "Total expenses", value: summary.totalExpenses, icon: ArrowDownRight, tone: "text-rose-700", bg: "bg-rose-50" },
  ];
  return <div className="space-y-5">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(c => { const Icon = c.icon; return <div key={c.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm font-semibold text-slate-500">{c.label}</p><span className={`rounded-xl p-2 ${c.bg} ${c.tone}`}><Icon size={18}/></span></div><p className="mt-4 text-2xl font-bold tracking-tight text-slate-900">{money(c.value)}</p></div>; })}
    </div>
    <div className="grid gap-4 lg:grid-cols-[1.2fr_.8fr]">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2"><Activity className="text-emerald-600" size={19}/><h2 className="font-bold">Financial position</h2></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <Metric label="Total equity" value={money(summary.totalEquity)}/>
          <Metric label="Net profit / loss" value={money(summary.netProfit)} positive={summary.netProfit >= 0}/>
          <Metric label="Active accounts" value={String(summary.accountCount)}/>
          <Metric label="Trial balance difference" value={money(trial?.totals.difference || 0)} positive={(trial?.totals.difference || 0) < 0.01}/>
        </div>
      </div>
      <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-5">
        <h2 className="font-bold text-emerald-900">Accounting check</h2>
        <p className="mt-2 text-sm leading-6 text-emerald-800">Trial Balance debit and credit totals should match. Review unbalanced or missing journal postings before relying on these reports.</p>
        <div className="mt-4 rounded-xl bg-white/80 p-3"><p className="text-xs font-semibold text-emerald-700">Trial balance status</p><p className="mt-1 text-lg font-bold text-emerald-900">{trial && trial.totals.difference < 0.01 ? "Balanced" : "Review required"}</p></div>
      </div>
    </div>
  </div>;
}

function Metric({ label, value, positive }: { label: string; value: string; positive?: boolean }) {
  return <div className="rounded-xl border border-slate-100 bg-slate-50 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p><p className={`mt-2 text-xl font-bold ${positive === undefined ? "text-slate-900" : positive ? "text-emerald-700" : "text-rose-700"}`}>{value}</p></div>;
}

function TrialBalanceView({ data }: { data: TrialBalanceReport }) {
  return <ReportCard title="Trial balance" subtitle="Account-wise debit, credit and closing balances" right={<StatusPill ok={data.totals.difference < 0.01} text={data.totals.difference < 0.01 ? "Balanced" : "Difference found"}/>}>
    <DataTable headers={["Code", "Account", "Type", "Debit", "Credit", "Closing debit", "Closing credit"]} rows={data.rows.map(r => [r.code, r.name, r.type, money(r.debit), money(r.credit), money(r.closingDebit), money(r.closingCredit)])} empty="No account balances found for this period."/>
    <div className="mt-4 grid gap-3 sm:grid-cols-3"><Metric label="Total debit" value={money(data.totals.debit)}/><Metric label="Total credit" value={money(data.totals.credit)}/><Metric label="Difference" value={money(data.totals.difference)} positive={data.totals.difference < 0.01}/></div>
  </ReportCard>;
}

function ProfitLossView({ data }: { data: ProfitAndLossReport }) {
  return <div className="space-y-5">
    <div className="grid gap-3 sm:grid-cols-3"><Metric label="Total income" value={money(data.totalIncome)} positive/><Metric label="Total expenses" value={money(data.totalExpenses)}/><Metric label="Net profit / loss" value={money(data.netProfit)} positive={data.netProfit >= 0}/></div>
    <div className="grid gap-5 lg:grid-cols-2">
      <ReportCard title="Income" subtitle="Income account balances"><DataTable headers={["Code", "Account", "Amount"]} rows={data.income.map(r => [r.code, r.name, money(r.amount)])} empty="No income accounts recorded."/><div className="mt-3 flex justify-between rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-800"><span>Total income</span><span>{money(data.totalIncome)}</span></div></ReportCard>
      <ReportCard title="Expenses" subtitle="Expense account balances"><DataTable headers={["Code", "Account", "Amount"]} rows={data.expenses.map(r => [r.code, r.name, money(r.amount)])} empty="No expense accounts recorded."/><div className="mt-3 flex justify-between rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-800"><span>Total expenses</span><span>{money(data.totalExpenses)}</span></div></ReportCard>
    </div>
  </div>;
}

function BalanceSheetView({ data }: { data: BalanceSheetReport }) {
  return <ReportCard title="Balance sheet" subtitle="Assets = Liabilities + Equity" right={<StatusPill ok={Math.abs(data.difference) < 0.01} text={Math.abs(data.difference) < 0.01 ? "Balanced" : "Out of balance"}/>}>
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-4">
        <BalanceGroup title="Assets" rows={data.assets} total={data.totalAssets}/>
      </div>
      <div className="space-y-4">
        <BalanceGroup title="Liabilities" rows={data.liabilities} total={data.totalLiabilities}/>
        <BalanceGroup title="Equity" rows={data.equity} total={data.totalEquity - data.currentPeriodProfit}/>
        <div className="flex items-center justify-between rounded-xl bg-emerald-50 p-4"><div><p className="text-sm font-bold text-emerald-900">Current period profit</p><p className="text-xs text-emerald-700">Added to equity</p></div><p className="font-bold text-emerald-900">{money(data.currentPeriodProfit)}</p></div>
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-white p-4"><p className="font-bold text-slate-800">Liabilities + Equity</p><p className="text-lg font-bold text-emerald-700">{money(data.totalLiabilitiesAndEquity)}</p></div>
        <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4"><p className="font-bold text-slate-700">Difference</p><p className={`font-bold ${Math.abs(data.difference) < .01 ? "text-emerald-700" : "text-rose-700"}`}>{money(data.difference)}</p></div>
      </div>
    </div>
  </ReportCard>;
}

function BalanceGroup({ title, rows, total }: { title: string; rows: Array<{ code: string; name: string; balance: number }>; total: number }) {
  return <div className="rounded-xl border border-slate-200 p-4"><div className="mb-3 flex justify-between"><h3 className="font-bold">{title}</h3><span className="text-sm font-bold text-slate-700">{money(total)}</span></div><div className="space-y-2">{rows.length ? rows.map(r => <div key={`${r.code}-${r.name}`} className="flex justify-between gap-3 border-b border-slate-100 py-2 text-sm last:border-0"><span className="text-slate-600">{r.code} · {r.name}</span><span className="shrink-0 font-semibold text-slate-800">{money(r.balance)}</span></div>) : <p className="py-3 text-sm text-slate-400">No accounts in this section.</p>}</div></div>;
}

function CashFlowView({ data }: { data: CashFlowReport }) {
  return <div className="space-y-5">
    <div className="grid gap-3 sm:grid-cols-3"><Metric label="Cash inflow" value={money(data.totalInflow)} positive/><Metric label="Cash outflow" value={money(data.totalOutflow)}/><Metric label="Net cash flow" value={money(data.netCashFlow)} positive={data.netCashFlow >= 0}/></div>
    <ReportCard title="Cash flow movements" subtitle={`Cash / bank accounts: ${data.cashAccounts.map(a => a.name).join(", ") || "None identified"}`}>
      <DataTable headers={["Date", "Reference", "Description", "Inflow", "Outflow", "Net"]} rows={data.rows.map(r => [dateLabel(r.date), r.reference || "—", r.narration || "—", money(r.inflow), money(r.outflow), money(r.net)])} empty="No cash or bank journal movements found."/>
      <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">{data.note}</p>
    </ReportCard>
  </div>;
}

function LedgerView({ data }: { data: GeneralLedgerReport }) {
  return <ReportCard title={`${data.account.code} · ${data.account.name}`} subtitle={`General ledger · ${data.account.type}`}>
    <div className="mb-4 grid gap-3 sm:grid-cols-2"><Metric label="Opening balance" value={money(data.openingBalance)}/><Metric label="Closing balance" value={money(data.closingBalance)} positive={data.closingBalance >= 0}/></div>
    <DataTable headers={["Date", "Reference", "Description", "Debit", "Credit", "Running balance"]} rows={data.entries.map(r => [dateLabel(r.date), r.reference || "—", r.description || r.narration || "—", money(r.debit), money(r.credit), money(r.runningBalance)])} empty="No ledger entries found for this account and period."/>
  </ReportCard>;
}

function ReportCard({ title, subtitle, right, children }: { title: string; subtitle: string; right?: React.ReactNode; children: ReactNode }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold text-slate-900">{title}</h2><p className="mt-1 text-sm text-slate-500">{subtitle}</p></div>{right}</div>{children}</section>;
}
function StatusPill({ ok, text }: { ok: boolean; text: string }) {
  return <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{text}</span>;
}
function DataTable({ headers, rows, empty }: { headers: string[]; rows: string[][]; empty: string }) {
  return <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead><tr className="border-b border-slate-100 text-[11px] uppercase tracking-wide text-slate-400">{headers.map((h, i) => <th key={`${h}-${i}`} className="whitespace-nowrap py-3 pr-4 font-bold">{h}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row, i) => <tr key={i} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/70">{row.map((cell, j) => <td key={j} className={`whitespace-nowrap py-3 pr-4 ${j === 1 ? "font-medium text-slate-800" : "text-slate-600"}`}>{cell}</td>)}</tr>) : <tr><td colSpan={headers.length} className="py-10 text-center text-sm text-slate-400"><Search className="mx-auto mb-2" size={18}/>{empty}</td></tr>}</tbody></table></div>;
}
