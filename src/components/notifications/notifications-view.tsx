"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Archive, Bell, Check, CheckCheck, ChevronLeft, ChevronRight, Clock3,
  ExternalLink, Filter, Loader2, Plus, RefreshCw, Search, Trash2
} from "lucide-react";
import {
  notificationsApi, NotificationItem, NotificationPriority, NotificationType
} from "@/lib/notifications-api";
import NotificationComposer from "@/components/notifications/notification-composer";

const types: NotificationType[] = ["GENERAL","STAFF","PAYROLL","PHARMACY","BILLING","APPOINTMENT","INVENTORY","SYSTEM"];
const priorities: NotificationPriority[] = ["LOW","MEDIUM","HIGH","URGENT"];

const typeStyle: Record<string, string> = {
  GENERAL: "bg-slate-100 text-slate-700", STAFF: "bg-blue-50 text-blue-700",
  PAYROLL: "bg-violet-50 text-violet-700", PHARMACY: "bg-emerald-50 text-emerald-700",
  BILLING: "bg-amber-50 text-amber-700", APPOINTMENT: "bg-cyan-50 text-cyan-700",
  INVENTORY: "bg-orange-50 text-orange-700", SYSTEM: "bg-slate-900 text-white",
};
const priorityStyle: Record<string, string> = {
  LOW: "text-slate-500", MEDIUM: "text-blue-600", HIGH: "text-amber-600", URGENT: "text-red-600",
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export default function NotificationsView() {
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [showComposer, setShowComposer] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [query, setQuery] = useState("");
  const [readFilter, setReadFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [unreadCount, setUnreadCount] = useState(0);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [result, count] = await Promise.all([
        notificationsApi.list({
          page, limit: 12, status: "ACTIVE",
          ...(readFilter === "ALL" ? {} : { isRead: readFilter === "READ" }),
          ...(typeFilter ? { type: typeFilter as NotificationType } : {}),
          ...(priorityFilter ? { priority: priorityFilter as NotificationPriority } : {}),
        }),
        notificationsApi.unreadCount(),
      ]);
      setItems(result.notifications || []);
      setTotalPages(Math.max(1, result.pagination?.totalPages || 1));
      setUnreadCount(count.unreadCount || 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load notifications");
    } finally { setLoading(false); }
  }, [page, readFilter, typeFilter, priorityFilter]);

  useEffect(() => { void load(); }, [load]);

  const visibleItems = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) return items;
    return items.filter(n => `${n.title} ${n.message} ${n.type} ${n.priority}`.toLowerCase().includes(value));
  }, [items, query]);

  async function markRead(item: NotificationItem) {
    if (item.isRead) return;
    setBusyId(item._id);
    try { await notificationsApi.markRead(item._id); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not mark as read"); }
    finally { setBusyId(null); }
  }
  async function archive(item: NotificationItem) {
    setBusyId(item._id);
    try { await notificationsApi.archive(item._id); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not archive notification"); }
    finally { setBusyId(null); }
  }
  async function markAll() {
    setBusyId("all");
    try { await notificationsApi.markAllRead(); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not mark all as read"); }
    finally { setBusyId(null); }
  }
  async function archiveAll() {
    if (!window.confirm("Archive all active notifications?")) return;
    setBusyId("all");
    try { await notificationsApi.archiveAll(); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not archive notifications"); }
    finally { setBusyId(null); }
  }
  function openAction(item: NotificationItem) {
    if (!item.isRead) void markRead(item);
    if (item.actionUrl) router.push(item.actionUrl);
  }

  return (
    <div className="min-h-screen bg-slate-50/70 p-4 md:p-7">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-emerald-100 p-3 text-emerald-700"><Bell size={23}/></div>
              <div><h1 className="text-2xl font-bold tracking-tight text-slate-900">Notifications</h1>
                <p className="mt-1 text-sm text-slate-500">Stay updated with activity across your hospital</p></div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setShowComposer(true)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"><Plus size={16}/> Send notification</button>
            <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"><RefreshCw size={16}/> Refresh</button>
            <button disabled={!unreadCount || busyId === "all"} onClick={() => void markAll()} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"><CheckCheck size={16}/> Mark all read</button>
            <button disabled={!items.length || busyId === "all"} onClick={() => void archiveAll()} className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"><Archive size={16}/> Archive all</button>
          </div>
        </div>

        {showComposer && <NotificationComposer onClose={() => setShowComposer(false)} onSent={() => { setShowComposer(false); void load(); setSuccess("Notification sent successfully."); }} />}
        {success && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</div>}

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">Total on this page</p><p className="mt-2 text-3xl font-bold text-slate-900">{items.length}</p></div>
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-5"><p className="text-sm text-emerald-700">Unread notifications</p><p className="mt-2 text-3xl font-bold text-emerald-800">{unreadCount}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">Current page</p><p className="mt-2 text-3xl font-bold text-slate-900">{page}<span className="text-lg font-medium text-slate-400"> / {totalPages}</span></p></div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid gap-3 md:grid-cols-[minmax(220px,1fr)_160px_170px_160px]">
            <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search notifications..." className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"/></div>
            <select value={readFilter} onChange={e => {setReadFilter(e.target.value);setPage(1)}} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500"><option value="ALL">All status</option><option value="UNREAD">Unread</option><option value="READ">Read</option></select>
            <select value={typeFilter} onChange={e => {setTypeFilter(e.target.value);setPage(1)}} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500"><option value="">All categories</option>{types.map(t=><option key={t} value={t}>{t}</option>)}</select>
            <select value={priorityFilter} onChange={e => {setPriorityFilter(e.target.value);setPage(1)}} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500"><option value="">All priorities</option>{priorities.map(p=><option key={p} value={p}>{p}</option>)}</select>
          </div>
        </div>

        {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {loading ? <div className="flex items-center justify-center gap-3 py-20 text-sm text-slate-500"><Loader2 className="animate-spin" size={20}/> Loading notifications...</div>
          : visibleItems.length === 0 ? <div className="flex flex-col items-center py-20 text-center"><div className="rounded-full bg-slate-100 p-4 text-slate-400"><Bell size={26}/></div><h3 className="mt-4 font-semibold text-slate-800">No notifications found</h3><p className="mt-1 text-sm text-slate-500">New updates will appear here.</p></div>
          : <div className="divide-y divide-slate-100">{visibleItems.map(item => <div key={item._id} className={`group flex gap-4 p-4 transition hover:bg-slate-50/80 md:p-5 ${!item.isRead ? "bg-emerald-50/30" : ""}`}>
              <div className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${item.isRead ? "bg-slate-200" : "bg-emerald-500"}`}/>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><h3 className={`text-sm ${item.isRead ? "font-semibold text-slate-700" : "font-bold text-slate-900"}`}>{item.title}</h3><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide ${typeStyle[item.type] || typeStyle.GENERAL}`}>{item.type}</span><span className={`text-[10px] font-bold tracking-wide ${priorityStyle[item.priority] || ""}`}>{item.priority}</span>{!item.isRead && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">NEW</span>}</div>
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-slate-600">{item.message}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-400"><span className="inline-flex items-center gap-1"><Clock3 size={13}/>{formatDate(item.createdAt)}</span>{item.actionUrl && <button onClick={() => openAction(item)} className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800">Open <ExternalLink size={12}/></button>}</div>
              </div>
              <div className="flex shrink-0 items-start gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100">
                {!item.isRead && <button title="Mark as read" disabled={busyId===item._id} onClick={()=>void markRead(item)} className="rounded-lg p-2 text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"><Check size={17}/></button>}
                <button title="Archive" disabled={busyId===item._id} onClick={()=>void archive(item)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"><Trash2 size={17}/></button>
              </div>
            </div>)}</div>}
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3"><p className="text-xs text-slate-500">Page {page} of {totalPages}</p><div className="flex gap-2"><button disabled={page<=1 || loading} onClick={()=>setPage(p=>p-1)} className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40"><ChevronLeft size={17}/></button><button disabled={page>=totalPages || loading} onClick={()=>setPage(p=>p+1)} className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40"><ChevronRight size={17}/></button></div></div>
        </div>
      </div>
    </div>
  );
}
