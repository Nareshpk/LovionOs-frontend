import Link from "next/link";
import type { ReactNode } from "react";
export default function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <main className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-2">
      <aside className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-teal-950 via-teal-800 to-emerald-600 p-14 text-white">
        <Link href="/login" className="text-2xl font-bold">
          ✚ PharmaOS
        </Link>
        <div>
          <p className="text-xs font-semibold tracking-[.2em] text-teal-200">PHARMACY MANAGEMENT</p>
          <h1 className="mt-4 text-5xl font-bold leading-tight">
            Everything your pharmacy needs, in one place.
          </h1>
          <p className="mt-6 text-teal-100">
            Manage your pharmacy workspace with a modern, secure sign-in experience.
          </p>
        </div>
        <p className="text-sm text-teal-200">PharmaOS • Authentication</p>
      </aside>
      <section className="flex min-h-screen items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 text-xl font-bold text-teal-800 lg:hidden">✚ PharmaOS</div>
          <p className="text-xs font-bold tracking-[.2em] text-teal-700">WELCOME TO PHARMAOS</p>
          <h2 className="mt-3 text-3xl font-bold text-slate-900">{title}</h2>
          <p className="mt-2 mb-8 text-sm text-slate-500">{subtitle}</p>
          {children}
        </div>
      </section>
    </main>
  );
}
