
"use client";

import { useCallback, useEffect, useState, type ComponentType } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  BedDouble,
  Bell,
  Boxes,
  Building2,
  CalendarClock,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Clock,
  CreditCard,
  FileBarChart,
  FileText,
  FlaskConical,
  HeartPulse,
  Hospital,
  LayoutDashboard,
  Package,
  Pill,
  Receipt,
  ScanLine,
  ScrollText,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Stethoscope,
  Truck,
  UserCheck,
  UserCog,
  UserRound,
  Users,
  Wallet,
  X,
} from "lucide-react";

type SidebarProps = {
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
};

type NavItem = {
  label: string;
  href: string;
  permission: string;
  icon: ComponentType<{
    size?: number;
    strokeWidth?: number;
    className?: string;
  }>;
  soon?: boolean;
};

type NavGroup = {
  label: string;
  items: NavItem[];
};

const navigation: NavGroup[] = [
  {
    label: "MAIN DASHBOARD",
    items: [
      {
        label: "Dashboard Overview",
        href: "/dashboard",
        permission: "dashboard.view",
        icon: LayoutDashboard,
      },
      {
        label: "Hospital Analytics",
        href: "/dashboard/analytics",
        permission: "analytics.view",
        icon: ChartNoAxesCombined,
      },
      {
        label: "Live Operations",
        href: "/dashboard/live-operations",
        permission: "live-operations.view",
        icon: Activity,
      },
    ],
  },
  {
    label: "HOSPITAL MANAGEMENT",
    items: [
      {
        label: "Hospital Profile",
        href: "/dashboard/hospital/profile",
        permission: "hospital-profile.view",
        icon: Hospital,
      },
      {
        label: "Branch / Building",
        href: "/dashboard/hospital/branches",
        permission: "branches.view",
        icon: Building2,
      },
      {
        label: "Departments",
        href: "/dashboard/hospital/departments",
        permission: "departments.view",
        icon: ClipboardList,
      },
      {
        label: "Wards & Rooms",
        href: "/dashboard/hospital/wards",
        permission: "wards.view",
        icon: Building2,
      },
      {
        label: "Bed Management",
        href: "/dashboard/hospital/beds",
        permission: "beds.view",
        icon: BedDouble,
      },
      {
        label: "Room Management",
        href: "/dashboard/hospital/rooms",
        permission: "rooms.view",
        icon: Building2,
      },
    ],
  },
  {
    label: "PEOPLE MANAGEMENT",
    items: [
      {
        label: "Patients",
        href: "/dashboard/patients",
        permission: "patients.view",
        icon: Users,
      },
      {
        label: "Doctors",
        href: "/dashboard/doctors",
        permission: "doctors.view",
        icon: Stethoscope,
      },
      {
        label: "Nurses",
        href: "/dashboard/nurses",
        permission: "nurses.view",
        icon: UserCheck,
      },
      {
        label: "Staff & Employees",
        href: "/dashboard/staff",
        permission: "staff.view",
        icon: UserRound,
      },
      {
        label: "User Management",
        href: "/dashboard/users",
        permission: "users.view",
        icon: UserCog,
      },
    ],
  },
  {
    label: "CLINICAL MANAGEMENT",
    items: [
      {
        label: "Doctor Schedules",
        href: "/dashboard/doctor-schedules",
        permission: "doctor-schedules.view",
        icon: CalendarClock,
      },
      {
        label: "OPD Management",
        href: "/dashboard/hospital/opd/Management",
        permission: "opd-management.view",
        icon: Stethoscope,
      },
      {
        label: "OPD Registration",
        href: "/dashboard/hospital/opd/registration",
        permission: "opd-registration.view",
        icon: ClipboardList,
      },
      {
        label: "Patient Queue",
        href: "/dashboard/hospital/opd/queue",
        permission: "patient-queue.view",
        icon: Users,
      },
      {
        label: "OPD Consultation",
        href: "/dashboard/hospital/consultations",
        permission: "consultations.view",
        icon: Stethoscope,
      },
      {
        label: "IPD Management",
        href: "/dashboard/hospital/ipd",
        permission: "ipd.view",
        icon: Hospital,
      },
      {
        label: "Appointments",
        href: "/dashboard/appointments",
        permission: "appointments.view",
        icon: CalendarDays,
      },
      {
        label: "Emergency",
        href: "/dashboard/hospital/emergency",
        permission: "emergency.view",
        icon: HeartPulse,
      },
      {
        label: "ICU",
        href: "/dashboard/hospital/icu",
        permission: "icu.view",
        icon: Activity,
      },
      {
        label: "Operation Theatre",
        href: "/dashboard/hospital/operation-theatre",
        permission: "operation-theatre.view",
        icon: ClipboardCheck,
      },
      {
        label: "Nursing Station",
        href: "/dashboard/hospital/nursing-station",
        permission: "nursing-station.view",
        icon: UserCheck,
      },
      {
        label: "Prescriptions",
        href: "/dashboard/hospital/prescriptions",
        permission: "prescriptions.view",
        icon: Pill,
      },
    ],
  },
  {
    label: "DIAGNOSTIC MANAGEMENT",
    items: [
      {
        label: "Laboratory",
        href: "/dashboard/hospital/laboratory",
        permission: "laboratory.view",
        icon: FlaskConical,
      },
      {
        label: "Radiology",
        href: "/dashboard/hospital/radiology",
        permission: "radiology.view",
        icon: ScanLine,
      },
      {
        label: "Blood Bank",
        href: "/dashboard/hospital/blood-bank",
        permission: "blood-bank.view",
        icon: HeartPulse,
      },
      {
        label: "Medical Reports",
        href: "/dashboard/hospital/medical-reports",
        permission: "medical-reports.view",
        icon: FileText,
      },
    ],
  },
  {
    label: "PHARMACY & INVENTORY",
    items: [
      {
        label: "Medicines",
        href: "/dashboard/medicines",
        permission: "medicines.view",
        icon: Pill,
      },
      {
        label: "Suppliers",
        href: "/dashboard/suppliers",
        permission: "suppliers.view",
        icon: Truck,
      },
      {
        label: "Purchases",
        href: "/dashboard/purchases",
        permission: "purchases.view",
        icon: ShoppingCart,
      },
      {
        label: "Stock",
        href: "/dashboard/inventory",
        permission: "inventory.view",
        icon: Boxes,
      },
      {
        label: "Sales & POS",
        href: "/dashboard/sales",
        permission: "sales.view",
        icon: ClipboardList,
      },
      {
        label: "Expiry Alerts",
        href: "/dashboard/expiry-alerts",
        permission: "expiry-alerts.view",
        icon: AlertTriangle,
      },
      {
        label: "Stock Movements",
        href: "/dashboard/stock-movements",
        permission: "stock-movements.view",
        icon: Activity,
      },
    ],
  },
  {
    label: "FINANCE MANAGEMENT",
    items: [
      {
        label: "Billing",
        href: "/dashboard/billing",
        permission: "billing.view",
        icon: Receipt,
      },
      {
        label: "Payments",
        href: "/dashboard/payments",
        permission: "payments.view",
        icon: CreditCard,
      },
      {
        label: "Insurance & TPA",
        href: "/dashboard/insurance",
        permission: "insurance.view",
        icon: ShieldCheck,
      },
      {
        label: "Refunds",
        href: "/dashboard/refunds",
        permission: "refunds.view",
        icon: Wallet,
      },
      {
        label: "Accounts",
        href: "/dashboard/accounts",
        permission: "accounts.view",
        icon: FileBarChart,
      },
      {
        label: "Financial Reports",
        href: "/dashboard/financial-reports",
        permission: "financial-reports.view",
        icon: ChartNoAxesCombined,
      },
    ],
  },
  {
    label: "ADMINISTRATION",
    items: [
      {
        label: "Roles & Permissions",
        href: "/dashboard/roles-permissions",
        permission: "roles.view",
        icon: ShieldCheck,
      },
      {
        label: "Staff Attendance",
        href: "/dashboard/attendance",
        permission: "attendance.view",
        icon: Clock,
      },
      {
        label: "Duty Roster",
        href: "/dashboard/duty-roster",
        permission: "duty-roster.view",
        icon: CalendarClock,
      },
      {
        label: "Payroll",
        href: "/dashboard/payroll",
        permission: "payroll.view",
        icon: Wallet,
      },
      {
        label: "Notifications",
        href: "/dashboard/notifications",
        permission: "notifications.view",
        icon: Bell,
      },
      {
        label: "Audit Logs",
        href: "/dashboard/audit-logs",
        permission: "audit-logs.view",
        icon: ScrollText,
      },
      {
        label: "System Settings",
        href: "/dashboard/settings",
        permission: "settings.view",
        icon: Settings,
      },
    ],
  },
];

function isItemActive(pathname: string, href: string): boolean {
  if (href === "/dashboard") {
    return pathname === href;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

function extractUser(parsed: any) {
  return parsed?.user ??
    parsed?.data?.user ??
    parsed?.data ??
    parsed;
}

function extractPermissions(parsed: any): string[] {
  const user = extractUser(parsed);

  const role =
    user?.role && typeof user.role === "object"
      ? user.role
      : user?.roleDetails;

  const rolePermissions = Array.isArray(role?.permissions)
    ? role.permissions
    : [];

  const rawPermissions =
    user?.permissions ??
    user?.rolePermissions ??
    rolePermissions ??
    parsed?.permissions ??
    [];

  if (!Array.isArray(rawPermissions)) {
    return [];
  }

  return [...new Set(rawPermissions.filter(
    (permission: unknown): permission is string =>
      typeof permission === "string"
  ))];
}

function isSuperAdmin(user: any): boolean {
  const role =
    user?.role && typeof user.role === "object"
      ? user.role
      : user?.roleDetails;

  return (
    user?.userType === "SUPER_ADMIN" ||
    user?.accountRole === "SUPER_ADMIN" ||
    user?.roleName === "Super Admin" ||
    role?.name === "Super Admin"
  );
}

export default function Sidebar({
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();

  const [permissions, setPermissions] = useState<string[] | null>(null);

  /**
   * Read latest permissions from localStorage.
   * This function is called on initial load and permission refresh.
   */
  const readPermissions = useCallback(() => {
    try {
      const rawUser = localStorage.getItem("pharmaos_user");

      if (!rawUser) {
        setPermissions([]);
        return;
      }

      const parsed = JSON.parse(rawUser);
      const user = extractUser(parsed);

      if (isSuperAdmin(user)) {
        setPermissions(["*"]);
        return;
      }

      const latestPermissions = extractPermissions(parsed);

      setPermissions(latestPermissions);
    } catch (error) {
      console.error(
        "Unable to read sidebar permissions:",
        error
      );

      setPermissions([]);
    }
  }, []);

  /**
   * Permission refresh listeners.
   *
   * permissions:refresh -> same browser tab
   * storage             -> another browser tab
   */
  useEffect(() => {
    readPermissions();

    const handlePermissionRefresh = (event: Event) => {
      const customEvent = event as CustomEvent<{
        permissions?: string[];
      }>;

      // If the event includes permissions, update immediately.
      if (Array.isArray(customEvent.detail?.permissions)) {
        setPermissions(customEvent.detail.permissions);
        return;
      }

      // Otherwise read the latest saved user.
      readPermissions();
    };

    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === "pharmaos_user" ||
        event.key === null
      ) {
        readPermissions();
      }
    };

    window.addEventListener(
      "permissions:refresh",
      handlePermissionRefresh
    );

    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(
        "permissions:refresh",
        handlePermissionRefresh
      );

      window.removeEventListener("storage", handleStorage);
    };
  }, [readPermissions]);

  const hasPermission = useCallback(
    (permission: string) => {
      return (
        permissions?.includes("*") === true ||
        permissions?.includes(permission) === true
      );
    },
    [permissions]
  );

  const visibleNavigation = navigation
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        hasPermission(item.permission)
      ),
    }))
    .filter((group) => group.items.length > 0);

  const [expandedGroups, setExpandedGroups] = useState<string[]>(
    () => navigation.map((group) => group.label)
  );

  const toggleGroup = (label: string) => {
    setExpandedGroups((current) =>
      current.includes(label)
        ? current.filter((value) => value !== label)
        : [...current, label]
    );
  };

  // Automatically expand the group containing the current route.
  useEffect(() => {
    const activeGroup = visibleNavigation.find((group) =>
      group.items.some((item) =>
        isItemActive(pathname, item.href)
      )
    );

    if (activeGroup) {
      setExpandedGroups((current) =>
        current.includes(activeGroup.label)
          ? current
          : [...current, activeGroup.label]
      );
    }
  }, [pathname, permissions]);

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen max-h-screen flex-col overflow-hidden border-r border-slate-200 bg-white shadow-xl shadow-slate-900/5 transition-[width,transform] duration-300 ease-in-out
          ${collapsed ? "w-[88px]" : "w-[270px]"}
          ${mobileOpen
            ? "translate-x-0"
            : "-translate-x-full lg:translate-x-0"
          }`}
      >
        {/* Logo */}
        <div
          className={`flex h-[76px] shrink-0 items-center border-b border-slate-100 ${collapsed
            ? "justify-center px-3"
            : "justify-between px-5"
            }`}
        >
          <Link
            href="/dashboard"
            onClick={onCloseMobile}
            aria-label="PharmaOS Dashboard"
            className="flex min-w-0 items-center gap-3"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-teal-700 to-emerald-500 text-white shadow-lg">
              <Package size={21} />
            </span>

            {!collapsed && (
              <span className="min-w-0">
                <span className="block text-lg font-extrabold text-slate-900">
                  PharmaOS
                </span>

                <span className="block whitespace-nowrap text-[10px] font-semibold uppercase tracking-widest text-teal-700">
                  Enterprise Hospital
                </span>
              </span>
            )}
          </Link>

          {!collapsed && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="text-slate-400 hover:text-slate-700 lg:hidden"
              aria-label="Close sidebar"
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* Workspace */}
        <div className="shrink-0 px-4 pb-4 pt-6">
          <div
            className={`flex items-center gap-3 rounded-2xl bg-teal-50 p-3 ${collapsed ? "justify-center" : ""
              }`}
            title={collapsed ? "Hospital operations" : undefined}
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-teal-700">
              <Activity size={18} />
            </span>

            {!collapsed && (
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800">
                  Workspace
                </p>
                <p className="text-[11px] text-slate-500">
                  Hospital operations
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav
          aria-label="Main navigation"
          className="min-h-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto overscroll-contain px-3 pb-5 [scrollbar-gutter:stable] [scrollbar-width:thin] [scrollbar-color:#cbd5e1_transparent]"
        >
          {permissions !== null &&
            visibleNavigation.map((group) => {
              const isExpanded = expandedGroups.includes(
                group.label
              );

              const groupHasActiveItem = group.items.some(
                (item) => isItemActive(pathname, item.href)
              );

              return (
                <section key={group.label}>
                  {!collapsed ? (
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.label)}
                      aria-expanded={isExpanded}
                      className={`mb-2 flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[10px] font-bold tracking-widest transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 ${groupHasActiveItem
                        ? "text-teal-700"
                        : "text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        }`}
                    >
                      <span>{group.label}</span>

                      {isExpanded ? (
                        <ChevronDown
                          size={15}
                          className="shrink-0"
                        />
                      ) : (
                        <ChevronRight
                          size={15}
                          className="shrink-0"
                        />
                      )}
                    </button>
                  ) : (
                    <div
                      className={`mx-auto mb-2 h-px w-8 ${groupHasActiveItem
                        ? "bg-teal-500"
                        : "bg-slate-200"
                        }`}
                    />
                  )}

                  {(collapsed || isExpanded) && (
                    <div className="space-y-1">
                      {group.items.map((item) => {
                        const active = isItemActive(
                          pathname,
                          item.href
                        );

                        const Icon = item.icon;

                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={onCloseMobile}
                            title={
                              collapsed ? item.label : undefined
                            }
                            aria-current={
                              active ? "page" : undefined
                            }
                            className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 ${active
                              ? "bg-teal-700 text-white shadow-md shadow-teal-900/20"
                              : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                              } ${collapsed
                                ? "justify-center px-0"
                                : ""
                              }`}
                          >
                            {active && (
                              <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r bg-emerald-300" />
                            )}

                            <Icon
                              size={19}
                              className="shrink-0"
                            />

                            {!collapsed && (
                              <>
                                <span className="min-w-0 flex-1 truncate">
                                  {item.label}
                                </span>

                                {item.soon && (
                                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-400">
                                    SOON
                                  </span>
                                )}
                              </>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
        </nav>

        {/* Footer */}
        <div className="shrink-0 border-t border-slate-100 p-3">
          <div
            className={`flex items-center gap-3 rounded-xl bg-slate-50 p-3 ${collapsed ? "justify-center" : ""
              }`}
            title={collapsed ? "Workspace Settings" : undefined}
          >
            <Settings
              size={19}
              className="shrink-0 text-slate-500"
            />

            {!collapsed && (
              <span className="text-xs font-semibold text-slate-700">
                Workspace Settings
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={
              collapsed ? "Expand sidebar" : "Collapse sidebar"
            }
            title={
              collapsed ? "Expand sidebar" : "Collapse sidebar"
            }
            className="mt-3 hidden w-full items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 lg:flex"
          >
            {collapsed ? (
              <ChevronRight size={17} />
            ) : (
              <>
                <ChevronLeft size={17} />
                Collapse Sidebar
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
