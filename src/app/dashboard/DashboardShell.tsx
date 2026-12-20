"use client";

import { ReactNode, useState } from "react";
import type { AuthUser } from "@/lib/api";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";

interface DashboardShellProps {
  user: AuthUser;
  children?: ReactNode;
}

export default function DashboardShell({ children, user }: DashboardShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#f5f8fa]">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggleCollapse={() => setCollapsed((value) => !value)}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div
        className={`min-h-screen transition-[padding] duration-300 ${
          collapsed ? "lg:pl-[88px]" : "lg:pl-[270px]"
        }`}
      >
        <Navbar user={user} onOpenMobile={() => setMobileOpen(true)} />

        <main className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 xl:p-8">{children}</main>
      </div>
    </div>
  );
}
