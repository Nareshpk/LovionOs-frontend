"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import DashboardShell from "./DashboardShell";
import { Loader2, AlertCircle } from "lucide-react";
import { AuthUser } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const verifyUser = async () => {
      const token = localStorage.getItem("pharmaos_token");

      if (!token) {
        router.replace("/login");
        return;
      }

      try {
        const response = await fetch(`${API_URL}/users/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Session expired");
        }

        const currentUser = data.user || data.data?.user || data.data || data;

        if (!currentUser || !(currentUser.id || currentUser._id)) {
          throw new Error("Invalid user response");
        }

        if (!cancelled) {
          setUser({
            ...currentUser,
            id: String(currentUser.id || currentUser._id),
            username: currentUser.username || currentUser.name || "",
            email: currentUser.email || "",
          } as AuthUser);
        }
      } catch (err) {
        localStorage.removeItem("pharmaos_token");
        localStorage.removeItem("pharmaos_user");

        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Authentication failed");
          router.replace("/login");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    verifyUser();

    return () => {
      cancelled = true;
    };
  }, [router, pathname]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
          {error ? (
            <AlertCircle className="text-red-500" size={20} />
          ) : (
            <Loader2 className="animate-spin text-emerald-600" size={20} />
          )}

          <span className="text-sm font-medium text-slate-600">
            {error || "Verifying session..."}
          </span>
        </div>
      </div>
    );
  }

  return <DashboardShell user={user}>{children}</DashboardShell>;
}
