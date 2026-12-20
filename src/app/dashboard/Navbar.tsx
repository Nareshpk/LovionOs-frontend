"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  LogOut,
  Menu,
  Search,
  UserRound,
} from "lucide-react";
import type { Socket } from "socket.io-client";

import type { AuthUser } from "@/lib/api";
import {
  connectSocket,
  disconnectSocket,
} from "@/lib/socket";
import NotificationBell from "@/components/notifications/notification-bell";

type NavbarProps = {
  user: AuthUser | null;
  onOpenMobile: () => void;
};

function getUpdatedUser(payload: any) {
  return payload?.user ?? payload?.data?.user ?? payload?.data ?? payload;
}

function getUpdatedPermissions(payload: any): string[] | null {
  const updatedUser = getUpdatedUser(payload);
  const role =
    updatedUser?.role && typeof updatedUser.role === "object"
      ? updatedUser.role
      : updatedUser?.roleDetails;

  const permissions =
    updatedUser?.permissions ??
    updatedUser?.rolePermissions ??
    role?.permissions ??
    payload?.permissions ??
    payload?.data?.permissions;

  if (!Array.isArray(permissions)) return null;

  return [...new Set(permissions.filter(
    (permission: unknown): permission is string =>
      typeof permission === "string"
  ))];
}

export default function Navbar({ user, onOpenMobile }: NavbarProps) {
  const router = useRouter();
  const [profileOpen, setProfileOpen] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("pharmaos_token");

    if (!token || !user) {
      setSocket(null);
      return;
    }

    const socketInstance = connectSocket(token);
    setSocket(socketInstance);

    const handleConnect = () => {
      console.log("Navbar socket connected:", socketInstance.id);
    };

    const handleDisconnect = (reason: string) => {
      console.log("Navbar socket disconnected:", reason);
    };

    const handleConnectError = (error: Error) => {
      console.error("Navbar socket connection error:", error.message);
    };

    // This event must be emitted to the affected user's socket room.
    const handlePermissionsUpdated = (payload: any) => {
      console.log("Permissions updated:", payload);

      try {
        const rawUser = localStorage.getItem("pharmaos_user");
        if (!rawUser) return;

        const stored = JSON.parse(rawUser);
        const updatedUser = getUpdatedUser(payload);
        const permissions = getUpdatedPermissions(payload);

        if (!permissions) {
          console.warn(
            "permissions:updated payload does not contain a permissions array."
          );
          return;
        }

        // Keep the existing localStorage response shape intact.
        let updatedStored: any;

        if (stored?.user) {
          updatedStored = {
            ...stored,
            user: {
              ...stored.user,
              ...(updatedUser && typeof updatedUser === "object" ? updatedUser : {}),
              permissions,
            },
          };
        } else if (stored?.data?.user) {
          updatedStored = {
            ...stored,
            data: {
              ...stored.data,
              user: {
                ...stored.data.user,
                ...(updatedUser && typeof updatedUser === "object" ? updatedUser : {}),
                permissions,
              },
            },
          };
        } else if (stored?.data && typeof stored.data === "object") {
          updatedStored = {
            ...stored,
            data: {
              ...stored.data,
              ...(updatedUser && typeof updatedUser === "object" ? updatedUser : {}),
              permissions,
            },
          };
        } else {
          updatedStored = {
            ...stored,
            ...(updatedUser && typeof updatedUser === "object" ? updatedUser : {}),
            permissions,
          };
        }

        localStorage.setItem("pharmaos_user", JSON.stringify(updatedStored));

        // Sidebar listens for this same-tab event and updates immediately.
        window.dispatchEvent(
          new CustomEvent("permissions:refresh", {
            detail: { permissions },
          })
        );

        console.log("Sidebar permissions refreshed:", permissions);
      } catch (error) {
        console.error("Unable to apply permission update:", error);
      }
    };

    socketInstance.on("connect", handleConnect);
    socketInstance.on("disconnect", handleDisconnect);
    socketInstance.on("connect_error", handleConnectError);
    socketInstance.on("permissions:updated", handlePermissionsUpdated);

    return () => {
      socketInstance.off("connect", handleConnect);
      socketInstance.off("disconnect", handleDisconnect);
      socketInstance.off("connect_error", handleConnectError);
      socketInstance.off("permissions:updated", handlePermissionsUpdated);
      // Do not disconnect here: Navbar owns the shared socket lifecycle.
    };
  }, [user]);

  const initials = (user?.name || "Pharma User")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  function logout() {
    disconnectSocket();
    setSocket(null);
    localStorage.removeItem("pharmaos_token");
    localStorage.removeItem("pharmaos_user");
    setProfileOpen(false);
    router.replace("/login");
  }

  return (
    <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-6 xl:px-8">
      {/* Left Section */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open navigation"
          className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
        >
          <Menu size={19} />
        </button>

        <div>
          <p className="hidden text-[11px] font-semibold uppercase tracking-widest text-slate-400 sm:block">
            Pharmacy Workspace
          </p>
          <h1 className="text-xl font-bold text-slate-900">Dashboard</h1>
        </div>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-3">
        {/* Search */}
        <div className="relative hidden w-64 lg:block">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            placeholder="Search anything..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
          />
        </div>

        {/* Notifications */}
        <NotificationBell socket={socket} />

        {/* User Profile */}
        <div className="relative border-l border-slate-200 pl-3">
          <button
            type="button"
            onClick={() => setProfileOpen((previous) => !previous)}
            aria-expanded={profileOpen}
            aria-label="User profile"
            className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-slate-50"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-teal-700 to-emerald-500 text-xs font-bold text-white">
              {initials || <UserRound size={17} />}
            </span>
            <span className="hidden max-w-32 text-left sm:block">
              <span className="block truncate text-xs font-bold text-slate-800">
                {user?.name || "Pharmacy User"}
              </span>
              <span className="mt-0.5 block text-[10px] text-slate-400">
                {user?.role || "OWNER"}
              </span>
            </span>
            <ChevronDown size={15} className="hidden text-slate-400 sm:block" />
          </button>

          {profileOpen && (
            <>
              <button
                type="button"
                aria-label="Close profile menu"
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setProfileOpen(false)}
              />
              <div className="absolute right-0 top-14 z-50 w-52 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                <div className="border-b border-slate-100 px-3 py-2">
                  <p className="truncate text-xs font-bold text-slate-800">
                    {user?.name || "Pharmacy User"}
                  </p>
                  <p className="truncate text-[10px] text-slate-400">
                    {user?.email || ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <LogOut size={15} />
                  Sign out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
