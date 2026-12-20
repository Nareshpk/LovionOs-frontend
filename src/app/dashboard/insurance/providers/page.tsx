"use client";

import { useEffect, useState } from "react";
import InsuranceShell, { EmptyState, ErrorMessage, Panel, StatusPill } from "@/components/insurance/insurance-shell";
import ProviderForm from "@/components/insurance/provider-form";
import { InsuranceProvider, insuranceApi } from "@/lib/insurance-api";
import { Plus, Search, X, Pencil, Trash2 } from "lucide-react";

export default function ProvidersPage() {
  const [items, setItems] = useState<InsuranceProvider[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<InsuranceProvider | undefined>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try { const result = await insuranceApi.providers({ page: 1, limit: 100, search }); setItems(result.data); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load providers"); }
    finally { setLoading(false); }
  }
  useEffect(() => { const timer = setTimeout(() => void load(), 250); return () => clearTimeout(timer); }, [search]);

  function saved(provider: InsuranceProvider) {
    setShowForm(false); setEditing(undefined);
    setItems((old) => editing ? old.map((p) => p._id === provider._id ? provider : p) : [provider, ...old]);
  }
  async function remove(id: string) {
    if (!window.confirm("Delete this provider? Providers linked to policies or claims cannot be deleted.")) return;
    try { await insuranceApi.deleteProvider(id); setItems((old) => old.filter((p) => p._id !== id)); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to delete provider"); }
  }

  return (
    <InsuranceShell title="Insurance Providers" description="Maintain the insurance companies and third-party administrators used by your hospital." action={<button onClick={() => { setEditing(undefined); setShowForm(true); }} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16} /> Add Provider</button>}>
      {error && <div className="mb-5"><ErrorMessage>{error}</ErrorMessage></div>}
      {showForm && <div className="mb-5"><Panel title={editing ? "Edit Provider" : "Add Insurance Provider"} action={<button onClick={() => { setShowForm(false); setEditing(undefined); }}><X size={18} /></button>}><ProviderForm initial={editing} onSaved={saved} onCancel={() => { setShowForm(false); setEditing(undefined); }} /></Panel></div>}
      <Panel title="Provider Directory">
        <div className="mb-4 relative max-w-sm"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search provider name or code..." className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500" /></div>
        {loading ? <p className="py-8 text-center text-sm text-slate-500">Loading providers...</p> : items.length === 0 ? <EmptyState message="No insurance providers found. Add your first provider." /> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="text-xs uppercase tracking-wide text-slate-400"><th className="pb-3">Provider</th><th className="pb-3">Contact</th><th className="pb-3">Phone / Email</th><th className="pb-3">Status</th><th className="pb-3 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{items.map((p) => <tr key={p._id}><td className="py-4"><p className="font-semibold text-slate-800">{p.name}</p><p className="mt-0.5 text-xs text-slate-400">{p.code || "No code"}</p></td><td className="py-4 text-slate-600">{p.contactPerson || "—"}</td><td className="py-4 text-slate-600"><p>{p.phone || "—"}</p><p className="text-xs text-slate-400">{p.email || ""}</p></td><td className="py-4"><StatusPill status={p.status} /></td><td className="py-4"><div className="flex justify-end gap-2"><button onClick={() => { setEditing(p); setShowForm(true); }} className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:text-emerald-700"><Pencil size={15} /></button><button onClick={() => void remove(p._id)} className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:text-rose-600"><Trash2 size={15} /></button></div></td></tr>)}</tbody></table></div>
        )}
      </Panel>
    </InsuranceShell>
  );
}
