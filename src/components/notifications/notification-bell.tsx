
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Bell,
  Check,
  CheckCheck,
  ShieldCheck,
  X,
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";

import type { Socket } from "socket.io-client";

// --------------------------------------------------
// API CONFIGURATION
// --------------------------------------------------

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
)
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");

const NOTIFICATION_URL = `${API_BASE_URL}/api/hospital/notifications`;

// --------------------------------------------------
// TYPES
// --------------------------------------------------

interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  type: string;
  priority?: string;
  isRead: boolean;
  createdAt: string;
  metadata?: {
    roleName?: string;
    permissions?: string[];
    [key: string]: unknown;
  };
}

interface NotificationResponse {
  success: boolean;
  notifications?: NotificationItem[];
  message?: string;
}

interface UnreadCountResponse {
  success: boolean;
  unreadCount: number;
}

interface PermissionUpdateData {
  roleId: string;
  roleName?: string;
  permissions: string[];
}

interface NotificationBellProps {
  socket: Socket | null;
}

// --------------------------------------------------
// HELPER FUNCTIONS
// --------------------------------------------------

function getStoredUser(parsed: any) {
  return (
    parsed?.user ??
    parsed?.data?.user ??
    parsed?.data ??
    parsed
  );
}

function getRoleId(user: any): string {
  return String(
    user?.roleId?._id ??
    user?.roleId ??
    user?.role?._id ??
    user?.roleDetails?._id ??
    ""
  );
}

// --------------------------------------------------
// REFRESH STORED PERMISSIONS
// --------------------------------------------------

function refreshStoredPermissions(data: PermissionUpdateData) {
  try {
    const stored = localStorage.getItem("pharmaos_user");

    if (!stored) return;

    const parsed = JSON.parse(stored);
    const user = getStoredUser(parsed);

    if (!user) return;

    if (getRoleId(user) !== String(data.roleId)) {
      return;
    }

    user.permissions = data.permissions;

    if (user.role && typeof user.role === "object") {
      user.role.permissions = data.permissions;
    }

    if (
      user.roleDetails &&
      typeof user.roleDetails === "object"
    ) {
      user.roleDetails.permissions = data.permissions;
    }

    localStorage.setItem(
      "pharmaos_user",
      JSON.stringify(parsed)
    );

    window.dispatchEvent(
      new CustomEvent("permissions:refresh", {
        detail: {
          roleId: data.roleId,
          permissions: data.permissions,
        },
      })
    );

    console.log("Permissions refreshed successfully.");
  } catch (error) {
    console.error("Permission refresh error:", error);
  }
}

// --------------------------------------------------
// NOTIFICATION BELL COMPONENT
// --------------------------------------------------

export default function NotificationBell({
  socket,
}: NotificationBellProps) {
  const [notifications, setNotifications] = useState<
    NotificationItem[]
  >([]);

  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [markingId, setMarkingId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deletingAll, setDeletingAll] = useState(false);

  const notificationIdsRef = useRef<Set<string>>(new Set());
  const unreadVersionRef = useRef(0);
  const mountedRef = useRef(false);

  // --------------------------------------------------
  // API REQUEST
  // --------------------------------------------------

  const notificationRequest = useCallback(
    async <T,>(
      endpoint: string,
      method = "GET"
    ): Promise<T> => {
      const token = localStorage.getItem("pharmaos_token");

      if (!token) {
        throw new Error("Authentication token not found.");
      }

      const response = await fetch(
        `${NOTIFICATION_URL}${endpoint}`,
        {
          method,
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          cache: "no-store",
        }
      );

      if (response.status === 401) {
        localStorage.removeItem("pharmaos_token");
        localStorage.removeItem("pharmaos_user");

        window.location.href = "/login";

        throw new Error("Session expired.");
      }

      const result = await response.json().catch(() => ({}));

      if (!response.ok || result.success === false) {
        throw new Error(
          result.message || `Request failed: ${response.status}`
        );
      }

      return result as T;
    },
    []
  );

  // --------------------------------------------------
  // LOAD NOTIFICATIONS
  // --------------------------------------------------

  const loadNotifications = useCallback(async () => {
    if (!localStorage.getItem("pharmaos_token")) return;

    setLoading(true);

    try {
      const result =
        await notificationRequest<NotificationResponse>("/");

      const list = result.notifications ?? [];

      if (!mountedRef.current) return;

      setNotifications((previous) => {
        const merged = new Map<string, NotificationItem>();

        list.forEach((item) => {
          merged.set(item._id, item);
        });

        // Preserve socket notifications received during API request.
        previous.forEach((item) => {
          if (!merged.has(item._id)) {
            merged.set(item._id, item);
          }
        });

        const updated = Array.from(merged.values()).sort(
          (a, b) =>
            new Date(b.createdAt).getTime() -
            new Date(a.createdAt).getTime()
        );

        notificationIdsRef.current = new Set(
          updated.map((item) => item._id)
        );

        return updated;
      });
    } catch (error) {
      console.error("Load notifications error:", error);
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, [notificationRequest]);

  // --------------------------------------------------
  // LOAD UNREAD COUNT
  // --------------------------------------------------

  const loadUnreadCount = useCallback(async () => {
    if (!localStorage.getItem("pharmaos_token")) return;

    const requestVersion = unreadVersionRef.current;

    try {
      const result =
        await notificationRequest<UnreadCountResponse>(
          "/unread-count"
        );

      if (
        mountedRef.current &&
        requestVersion === unreadVersionRef.current
      ) {
        setUnreadCount(result.unreadCount ?? 0);
      }
    } catch (error) {
      console.error("Unread count error:", error);
    }
  }, [notificationRequest]);

  // --------------------------------------------------
  // REFRESH NOTIFICATIONS
  // --------------------------------------------------

  const refreshNotifications = useCallback(async () => {
    await Promise.all([
      loadNotifications(),
      loadUnreadCount(),
    ]);
  }, [loadNotifications, loadUnreadCount]);

  // --------------------------------------------------
  // MARK SINGLE NOTIFICATION AS READ
  // --------------------------------------------------

  const markAsRead = useCallback(
    async (id: string) => {
      if (markingId || markingAll) return;

      const target = notifications.find(
        (item) => item._id === id
      );

      if (!target || target.isRead) return;

      setMarkingId(id);

      const previousNotifications = notifications;
      const previousUnreadCount = unreadCount;

      setNotifications((previous) =>
        previous.map((item) =>
          item._id === id
            ? { ...item, isRead: true }
            : item
        )
      );

      unreadVersionRef.current += 1;

      setUnreadCount((previous) =>
        Math.max(0, previous - 1)
      );

      try {
        await notificationRequest(
          `/${encodeURIComponent(id)}/read`,
          "PATCH"
        );

        await loadUnreadCount();
      } catch (error) {
        console.error("Mark as read error:", error);

        setNotifications(previousNotifications);
        setUnreadCount(previousUnreadCount);

        alert(
          error instanceof Error
            ? error.message
            : "Unable to mark notification as read."
        );
      } finally {
        setMarkingId(null);
      }
    },
    [
      markingId,
      markingAll,
      notifications,
      unreadCount,
      notificationRequest,
      loadUnreadCount,
    ]
  );

  // --------------------------------------------------
  // MARK ALL NOTIFICATIONS AS READ
  // --------------------------------------------------

  const markAllAsRead = useCallback(async () => {
    if (markingAll || markingId || unreadCount === 0) return;

    setMarkingAll(true);

    const previousNotifications = notifications;
    const previousUnreadCount = unreadCount;

    setNotifications((previous) =>
      previous.map((item) => ({
        ...item,
        isRead: true,
      }))
    );

    unreadVersionRef.current += 1;
    setUnreadCount(0);

    try {
      await notificationRequest("/mark-all-read", "PATCH");
    } catch (error) {
      console.error("Mark all as read error:", error);

      setNotifications(previousNotifications);
      setUnreadCount(previousUnreadCount);

      alert(
        error instanceof Error
          ? error.message
          : "Unable to mark all notifications as read."
      );
    } finally {
      setMarkingAll(false);
    }
  }, [
    markingAll,
    markingId,
    unreadCount,
    notifications,
    notificationRequest,
  ]);

  // --------------------------------------------------
  // DELETE SINGLE NOTIFICATION
  // --------------------------------------------------

  const deleteNotification = useCallback(
    async (id: string) => {
      if (deletingId || deletingAll) return;

      const confirmed = window.confirm(
        "Are you sure you want to delete this notification?"
      );

      if (!confirmed) return;

      setDeletingId(id);

      const previousNotifications = notifications;
      const previousUnreadCount = unreadCount;

      const target = notifications.find(
        (item) => item._id === id
      );

      // Update UI immediately.
      setNotifications((previous) =>
        previous.filter((item) => item._id !== id)
      );

      notificationIdsRef.current.delete(id);

      if (target && !target.isRead) {
        unreadVersionRef.current += 1;

        setUnreadCount((previous) =>
          Math.max(0, previous - 1)
        );
      }

      try {
        await notificationRequest(
          `/${encodeURIComponent(id)}`,
          "DELETE"
        );

        await loadUnreadCount();
      } catch (error) {
        console.error("Delete notification error:", error);

        setNotifications(previousNotifications);

        notificationIdsRef.current = new Set(
          previousNotifications.map((item) => item._id)
        );

        setUnreadCount(previousUnreadCount);

        alert(
          error instanceof Error
            ? error.message
            : "Unable to delete notification."
        );
      } finally {
        setDeletingId(null);
      }
    },
    [
      deletingId,
      deletingAll,
      notifications,
      unreadCount,
      notificationRequest,
      loadUnreadCount,
    ]
  );

  // --------------------------------------------------
  // DELETE ALL NOTIFICATIONS
  // --------------------------------------------------

  const deleteAllNotifications = useCallback(async () => {
    if (
      deletingAll ||
      deletingId ||
      notifications.length === 0
    ) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete all notifications?"
    );

    if (!confirmed) return;

    setDeletingAll(true);

    const previousNotifications = notifications;
    const previousUnreadCount = unreadCount;

    // Update UI immediately.
    setNotifications([]);
    notificationIdsRef.current.clear();

    unreadVersionRef.current += 1;
    setUnreadCount(0);

    try {
      await notificationRequest("/archive-all", "DELETE");
    } catch (error) {
      console.error("Delete all notifications error:", error);

      setNotifications(previousNotifications);

      notificationIdsRef.current = new Set(
        previousNotifications.map((item) => item._id)
      );

      setUnreadCount(previousUnreadCount);

      alert(
        error instanceof Error
          ? error.message
          : "Unable to delete all notifications."
      );
    } finally {
      setDeletingAll(false);
    }
  }, [
    deletingAll,
    deletingId,
    notifications,
    unreadCount,
    notificationRequest,
  ]);

  // --------------------------------------------------
  // HANDLE NEW REAL-TIME NOTIFICATION
  // --------------------------------------------------

  const handleNewNotification = useCallback(
    (notification: NotificationItem) => {
      if (!notification?._id) return;

      if (notificationIdsRef.current.has(notification._id)) {
        return;
      }

      notificationIdsRef.current.add(notification._id);

      setNotifications((previous) => [
        notification,
        ...previous,
      ]);

      if (!notification.isRead) {
        unreadVersionRef.current += 1;

        setUnreadCount((previous) => previous + 1);
      }
    },
    []
  );

  // --------------------------------------------------
  // HANDLE PERMISSION UPDATE
  // --------------------------------------------------

  const handlePermissionUpdate = useCallback(
    (data: PermissionUpdateData) => {
      if (
        !data?.roleId ||
        !Array.isArray(data.permissions)
      ) {
        console.error("Invalid permission update:", data);
        return;
      }

      refreshStoredPermissions(data);
    },
    []
  );

  // --------------------------------------------------
  // SOCKET.IO EVENT LISTENERS
  // --------------------------------------------------

  useEffect(() => {
    mountedRef.current = true;

    void refreshNotifications();

    if (!socket) {
      return () => {
        mountedRef.current = false;
      };
    }

    const handleConnect = () => {
      void refreshNotifications();
    };

    const handleConnectError = (error: Error) => {
      console.error(
        "Notification socket connection error:",
        error.message
      );
    };

    socket.on("connect", handleConnect);
    socket.on("connect_error", handleConnectError);

    socket.on(
      "notification:new",
      handleNewNotification
    );

    socket.on(
      "permissions:updated",
      handlePermissionUpdate
    );

    if (socket.connected) {
      void refreshNotifications();
    }

    return () => {
      mountedRef.current = false;

      socket.off("connect", handleConnect);
      socket.off("connect_error", handleConnectError);

      socket.off(
        "notification:new",
        handleNewNotification
      );

      socket.off(
        "permissions:updated",
        handlePermissionUpdate
      );

      // Do not disconnect the shared socket here.
    };
  }, [
    socket,
    refreshNotifications,
    handleNewNotification,
    handlePermissionUpdate,
  ]);

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="relative">

      {/* Notification Button */}

      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-label={`Notifications, ${unreadCount} unread`}
        aria-expanded={open}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-700 transition hover:bg-gray-100"
      >
        <Bell size={20} />

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Panel */}

      {open && (
        <>
          {/* Outside Click Overlay */}

          <button
            type="button"
            aria-label="Close notification panel"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />

          <div className="absolute right-0 top-12 z-50 w-[360px] max-w-[calc(100vw-24px)] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl">

            {/* Header */}

            <div className="flex items-center justify-between gap-2 border-b border-gray-200 p-4">

              <div className="min-w-0">
                <h3 className="font-semibold text-gray-900">
                  Notifications
                </h3>

                <p className="text-xs text-gray-500">
                  {unreadCount} unread
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-3">

                {/* Mark All as Read */}

                <button
                  type="button"
                  onClick={markAllAsRead}
                  disabled={
                    markingAll ||
                    unreadCount === 0
                  }
                  title="Mark all as read"
                  className="text-blue-600 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {markingAll ? (
                    <Loader2
                      size={17}
                      className="animate-spin"
                    />
                  ) : (
                    <CheckCheck size={18} />
                  )}
                </button>

                {/* Delete All */}

                <button
                  type="button"
                  onClick={deleteAllNotifications}
                  disabled={
                    deletingAll ||
                    notifications.length === 0
                  }
                  title="Delete all notifications"
                  className="text-red-600 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {deletingAll ? (
                    <Loader2
                      size={17}
                      className="animate-spin"
                    />
                  ) : (
                    <Trash2 size={18} />
                  )}
                </button>

                {/* Close */}

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="text-gray-500 hover:text-gray-700"
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Notification List */}

            <div className="max-h-[400px] overflow-y-auto">

              {loading && notifications.length === 0 ? (
                <div className="flex items-center justify-center gap-2 p-8 text-sm text-gray-500">
                  <Loader2
                    size={18}
                    className="animate-spin"
                  />
                  Loading notifications...
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-8 text-center text-sm text-gray-500">
                  <Bell
                    size={28}
                    className="mx-auto mb-2 opacity-40"
                  />
                  No notifications
                </div>
              ) : (
                notifications.map((item) => (
                  <div
                    key={item._id}
                    className={`border-b border-gray-100 p-4 ${!item.isRead
                      ? "bg-blue-50"
                      : ""
                      }`}
                  >
                    <div className="flex gap-3">

                      {/* Notification Icon */}

                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                        <ShieldCheck size={18} />
                      </div>

                      {/* Notification Content */}

                      <div className="min-w-0 flex-1">

                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-gray-900">
                            {item.title}
                          </p>

                          {!item.isRead && (
                            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                          )}
                        </div>

                        <p className="mt-1 text-xs text-gray-600">
                          {item.message}
                        </p>

                        {item.metadata?.roleName && (
                          <p className="mt-1 text-xs text-gray-500">
                            Role: {item.metadata.roleName}
                          </p>
                        )}

                        <p className="mt-2 text-[11px] text-gray-400">
                          {new Date(
                            item.createdAt
                          ).toLocaleString()}
                        </p>

                        {/* Action Buttons */}

                        <div className="mt-3 flex items-center gap-4">

                          {/* Mark as Read */}

                          {!item.isRead && (
                            <button
                              type="button"
                              onClick={() =>
                                markAsRead(item._id)
                              }
                              disabled={
                                markingId === item._id ||
                                markingAll
                              }
                              title="Mark as read"
                              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 disabled:opacity-50"
                            >
                              {markingId === item._id ? (
                                <Loader2
                                  size={14}
                                  className="animate-spin"
                                />
                              ) : (
                                <Check size={14} />
                              )}

                              Mark as read
                            </button>
                          )}

                          {/* Read Status */}

                          {item.isRead && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-green-600">
                              <CheckCheck size={14} />
                              Read
                            </span>
                          )}

                          {/* Delete Notification */}

                          <button
                            type="button"
                            onClick={() =>
                              deleteNotification(item._id)
                            }
                            disabled={
                              deletingId === item._id ||
                              deletingAll
                            }
                            title="Delete notification"
                            aria-label={`Delete ${item.title}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {deletingId === item._id ? (
                              <Loader2
                                size={14}
                                className="animate-spin"
                              />
                            ) : (
                              <Trash2
                                size={14}
                                className="shrink-0"
                              />
                            )}

                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}

            <div className="flex items-center justify-center border-t border-gray-200 p-3">
              <button
                type="button"
                onClick={refreshNotifications}
                disabled={loading}
                className="flex items-center gap-2 text-xs font-medium text-blue-600 hover:text-blue-700 disabled:opacity-50"
              >
                <RefreshCw
                  size={13}
                  className={
                    loading ? "animate-spin" : ""
                  }
                />
                Refresh
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
