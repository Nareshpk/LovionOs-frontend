"use client";

import { useEffect, useMemo, useState, type ReactNode, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

export const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50 disabled:cursor-not-allowed disabled:bg-slate-100";
export const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50";
export const secondaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50";

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputClass} ${props.className || ""}`} />;
}

export function SelectInput({ children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${inputClass} ${props.className || ""}`}>{children}</select>;
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${inputClass} ${props.className || ""}`} />;
}

export function Notice({ type = "error", children }: { type?: "error" | "success" | "info"; children: ReactNode }) {
  const styles = {
    error: "border-rose-200 bg-rose-50 text-rose-700",
    success: "border-emerald-200 bg-emerald-50 text-emerald-700",
    info: "border-blue-200 bg-blue-50 text-blue-700",
  };
  return <div className={`rounded-xl border px-4 py-3 text-sm ${styles[type]}`}>{children}</div>;
}

export function Panel({ title, description, action, children }: { title: string; description?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold text-slate-900">{title}</h2>
          {description && <p className="mt-1 text-xs text-slate-500">{description}</p>}
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function StatCard({ label, value, detail, icon }: { label: string; value: string | number; detail?: string; icon: ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
          {detail && <p className="mt-1 text-xs text-slate-400">{detail}</p>}
        </div>
        <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">{icon}</div>
      </div>
    </div>
  );
}

type AutoItem = { _id: string; label: string; subtitle?: string };

export function AutocompleteField({
  label, value, onChange, items, placeholder, required,
}: {
  label: string; value: string; onChange: (value: string) => void;
  items: AutoItem[]; placeholder: string; required?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const selected = items.find((item) => item._id === value);

  useEffect(() => { setSearch(selected ? selected.label : ""); }, [selected?.label, value]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => `${item.label} ${item.subtitle || ""}`.toLowerCase().includes(query));
  }, [items, search]);

  return (
    <Field label={label}>
      <div className="relative">
        <input
          value={search}
          placeholder={placeholder}
          autoComplete="off"
          required={Boolean(required && !value)}
          className={inputClass}
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setSearch(event.target.value);
            setOpen(true);
            if (value) onChange("");
          }}
          onBlur={() => setOpen(false)}
        />
        {open && (
          <div role="listbox" onMouseDown={(event) => event.preventDefault()} className="absolute z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
            {filtered.length ? filtered.map((item) => (
              <button
                key={item._id}
                type="button"
                role="option"
                aria-selected={item._id === value}
                onClick={() => { onChange(item._id); setSearch(item.label); setOpen(false); }}
                className={`block w-full px-3.5 py-2.5 text-left text-sm transition hover:bg-emerald-50 ${item._id === value ? "bg-emerald-50 font-semibold text-emerald-700" : "text-slate-700"}`}
              >
                <span className="block font-medium">{item.label}</span>
                {item.subtitle && <span className="mt-0.5 block text-xs text-slate-500">{item.subtitle}</span>}
              </button>
            )) : <p className="px-3.5 py-3 text-sm text-slate-500">No matching {label.toLowerCase()} found.</p>}
          </div>
        )}
        {value && selected && <p className="mt-1 text-xs text-emerald-700">✓ Selected</p>}
      </div>
    </Field>
  );
}

export function EmptyState({ text }: { text: string }) {
  return <div className="rounded-xl border border-dashed border-slate-200 px-5 py-10 text-center text-sm text-slate-500">{text}</div>;
}

export function LoadingState() {
  return <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500"><span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" /> Loading...</div>;
}
