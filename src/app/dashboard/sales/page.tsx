"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  RefreshCw,
  ShoppingCart,
  IndianRupee,
  ReceiptText,
  TrendingUp,
  AlertCircle,
} from "lucide-react";

import SalesTable from "@/components/sales/SalesTable";
import SaleDetails from "@/components/sales/SaleDetails";
import InvoicePrint from "@/components/sales/InvoicePrint";

import {
  getSales,
  cancelSale,
  deleteSale,
  type Sale,
  type SaleFilters,
  type SalePagination,
  type SaleStatus,
} from "@/lib/sale-api";

const initialPagination: SalePagination = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
};

const money = (value: number) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

export default function SalesPage() {
  const router = useRouter();

  const [sales, setSales] = useState<Sale[]>([]);
  const [pagination, setPagination] = useState<SalePagination>(initialPagination);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | SaleStatus>("");
  const [paymentMethod, setPaymentMethod] = useState("");

  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [printingSale, setPrintingSale] = useState<Sale | null>(null);

  const [page, setPage] = useState(1);

  // FETCH SALES
  const fetchSales = useCallback(
    async (showLoader = true) => {
      if (showLoader) setLoading(true);

      setError("");

      try {
        const filters: SaleFilters = {
          page,
          limit: 10,
          search: search.trim() || undefined,
          status: status || undefined,
          paymentMethod: paymentMethod
            ? (paymentMethod as SaleFilters["paymentMethod"])
            : undefined,
        };

        const result = await getSales(filters);

        setSales(result.sales);
        setPagination(result.pagination);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load sales");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, search, status, paymentMethod],
  );

  useEffect(() => {
    fetchSales();
  }, [fetchSales]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchSales(false);
  };

  const handleCancel = async (sale: Sale) => {
    const confirmed = window.confirm(
      `Cancel invoice ${sale.invoiceNumber}? The sold stock will be restored.`,
    );

    if (!confirmed) return;

    try {
      await cancelSale(sale._id);

      if (selectedSale?._id === sale._id) {
        setSelectedSale(null);
      }

      await fetchSales(false);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Unable to cancel sale");
    }
  };

  const handleDelete = async (sale: Sale) => {
    const confirmed = window.confirm(
      `Delete invoice ${sale.invoiceNumber}? This action cannot be undone.`,
    );

    if (!confirmed) return;

    try {
      await deleteSale(sale._id);

      if (selectedSale?._id === sale._id) {
        setSelectedSale(null);
      }

      await fetchSales(false);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Unable to delete sale");
    }
  };

  const handlePrint = (sale: Sale) => {
    setSelectedSale(null);
    setPrintingSale(sale);

    // Wait for the invoice component to render before printing.
    window.setTimeout(() => {
      window.print();
    }, 300);
  };

  const completedSales = sales.filter((sale) => sale.status === "completed");

  const pageRevenue = completedSales.reduce((sum, sale) => sum + sale.grandTotal, 0);

  const pageBalance = completedSales.reduce((sum, sale) => sum + sale.balanceAmount, 0);

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>Dashboard</span>
            <span>/</span>
            <span className="font-medium text-emerald-600">Sales</span>
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Sales & POS</h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage pharmacy sales, billing and transactions.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => router.push("/dashboard/sales/new")}
            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <Plus size={17} />
            New Sale
          </button>
        </div>
      </div>

      {/* ERROR */}
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* STAT CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Transactions"
          value={pagination.total.toLocaleString("en-IN")}
          subtitle="All matching sales"
          icon={<ReceiptText size={20} />}
          color="blue"
        />

        <StatCard
          title="Page Revenue"
          value={money(pageRevenue)}
          subtitle="Completed sales on this page"
          icon={<IndianRupee size={20} />}
          color="emerald"
        />

        <StatCard
          title="Completed Sales"
          value={completedSales.length.toString()}
          subtitle="On current page"
          icon={<ShoppingCart size={20} />}
          color="violet"
        />

        <StatCard
          title="Balance Due"
          value={money(pageBalance)}
          subtitle="Outstanding on current page"
          icon={<TrendingUp size={20} />}
          color="orange"
        />
      </div>

      {/* FILTERS */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_180px_180px]">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />

            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search invoice, customer or phone..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-500 focus:bg-white"
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as "" | SaleStatus);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-emerald-500"
          >
            <option value="">All Status</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={paymentMethod}
            onChange={(e) => {
              setPaymentMethod(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-emerald-500"
          >
            <option value="">All Payments</option>
            <option value="cash">Cash</option>
            <option value="upi">UPI</option>
            <option value="card">Card</option>
            <option value="credit">Credit</option>
          </select>
        </div>
      </div>

      {/* SALES TABLE */}
      <SalesTable
        sales={sales}
        pagination={pagination}
        loading={loading}
        onPageChange={setPage}
        onView={setSelectedSale}
        onCancel={handleCancel}
        onDelete={handleDelete}
      />

      {/* SALE DETAILS */}
      <SaleDetails
        sale={selectedSale}
        onClose={() => setSelectedSale(null)}
        onPrint={handlePrint}
      />

      {/* PRINT INVOICE */}
      {printingSale && (
        <div className="fixed left-[-10000px] top-0 w-[800px]">
          <InvoicePrint sale={printingSale} />
        </div>
      )}
    </div>
  );
}

function StatCard({
  title,
  value,
  subtitle,
  icon,
  color,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  color: "blue" | "emerald" | "violet" | "orange";
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    violet: "bg-violet-50 text-violet-600",
    orange: "bg-orange-50 text-orange-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`rounded-xl p-2.5 ${colors[color]}`}>{icon}</div>
      </div>

      <p className="mt-4 text-2xl font-bold tracking-tight text-slate-900">{value}</p>

      <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
    </div>
  );
}
