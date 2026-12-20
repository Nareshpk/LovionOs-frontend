"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import AuthShell from "@/components/AuthShell";
import FormInput from "@/components/FormInput";
import { postAuth, saveSession } from "@/lib/api";
import GuestGuard from "@/components/GuestGuard";
export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await postAuth("login", form);
      saveSession(result);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }
  return (
    <GuestGuard>
      <AuthShell title="Welcome back" subtitle="Sign in to your pharmacy workspace.">
        <form onSubmit={submit} className="space-y-5">
          <FormInput
            id="email"
            label="Email address"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <FormInput
            id="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}
          <button
            disabled={loading}
            className="w-full rounded-xl bg-teal-800 p-3.5 font-semibold text-white hover:bg-teal-900 disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          New to PharmaOS?{" "}
          <Link href="/register" className="font-semibold text-teal-700">
            Create an account
          </Link>
        </p>
      </AuthShell>
    </GuestGuard>
  );
}
