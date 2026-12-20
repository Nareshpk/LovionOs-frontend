"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import AuthShell from "@/components/AuthShell";
import FormInput from "@/components/FormInput";
import { postAuth, saveSession } from "@/lib/api";
import GuestGuard from "@/components/GuestGuard";
export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    pharmacyName: "",
    ownerName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const fields = [
    { key: "pharmacyName", label: "Pharmacy name", type: "text", autoComplete: "organization" },
    { key: "ownerName", label: "Owner name", type: "text", autoComplete: "name" },
    { key: "email", label: "Email address", type: "email", autoComplete: "email" },
    { key: "phone", label: "Phone number", type: "tel", autoComplete: "tel" },
    { key: "password", label: "Password", type: "password", autoComplete: "new-password" },
    {
      key: "confirmPassword",
      label: "Confirm password",
      type: "password",
      autoComplete: "new-password",
    },
  ] as const;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (form.password.length < 8) {
      setError("Password must have at least 8 characters");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const { confirmPassword: _confirmPassword, ...payload } = form;
      const result = await postAuth("register", payload);
      saveSession(result);
      router.replace("/login");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }
  return (
    <GuestGuard>
      <AuthShell
        title="Create your pharmacy account"
        subtitle="Register to get started with PharmaOS."
      >
        <form onSubmit={submit} className="space-y-4">
          {fields.map((f) => (
            <FormInput
              key={f.key}
              id={f.key}
              label={f.label}
              type={f.type}
              autoComplete={f.autoComplete}
              required
              minLength={f.key.includes("Password") || f.key === "password" ? 8 : undefined}
              value={form[f.key]}
              onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
            />
          ))}
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}
          <button
            disabled={loading}
            className="w-full rounded-xl bg-teal-800 p-3.5 font-semibold text-white hover:bg-teal-900 disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-teal-700">
            Sign in
          </Link>
        </p>
      </AuthShell>
    </GuestGuard>
  );
}
