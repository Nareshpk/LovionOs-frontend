"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { API_URL, type AuthUser } from "@/lib/api";
import DashboardShell from "./DashboardShell";
import DashboardOverview from "@/components/dashboard/dashboard-overview";

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const fetchUser = async () => {
      try {
        const token = localStorage.getItem("pharmaos_token");

        if (!token) {
          router.replace("/login");
          return;
        }

        const response = await fetch(`${API_URL}/users/me`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error("Session expired. Please sign in again.");
        }

        const data = await response.json();

        if (!data?.user) {
          throw new Error("Invalid user response.");
        }

        if (isMounted) {
          setUser(data.user);
        }
      } catch (error) {
        localStorage.removeItem("pharmaos_token");
        localStorage.removeItem("pharmaos_user");

        if (isMounted) {
          router.replace("/login");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchUser();

    return () => {
      isMounted = false;
    };
  }, [router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
          <p className="text-sm font-medium text-slate-500">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return <DashboardOverview />
}
