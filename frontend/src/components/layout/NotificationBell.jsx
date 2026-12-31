import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  Check,
  CheckCheck,
  LoaderCircle,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";

import notificationService from "../../services/notificationService";

function formatTime(dateValue) {
  if (!dateValue) return "";

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";

  const minutes = Math.floor(Math.max(0, Date.now() - date.getTime()) / 60000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString();
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const containerRef = useRef(null);

  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [actionId, setActionId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotifications = useCallback(async (showLoader = false) => {
    if (showLoader) setRefreshing(true);

    try {
      const [notificationResponse, countResponse] = await Promise.all([
        notificationService.getNotifications({
          page: 1,
          limit: 8,
        }),
        notificationService.getUnreadCount(),
      ]);

      setNotifications(notificationResponse?.data?.notifications || []);
      setUnreadCount(countResponse?.data?.unreadCount ?? 0);
      setError("");
    } catch (err) {
      console.error("Notification fetch error:", err);
      setError("Unable to load notifications.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();

    const interval = setInterval(() => {
      fetchNotifications();
    }, 30000);

    return () => clearInterval(interval);
  }, [fetchNotifications]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleMarkAsRead = async (notification) => {
    if (notification.isRead) return;

    setActionId(notification.id);

    try {
      await notificationService.markAsRead(notification.id);

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notification.id ? { ...item, isRead: true } : item,
        ),
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (err) {
      console.error("Mark notification as read error:", err);
      setError("Unable to update notification.");
    } finally {
      setActionId(null);
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.isRead) {
      await handleMarkAsRead(notification);
    }

    setIsOpen(false);

    if (notification.link) {
      if (
        notification.link.startsWith("http://") ||
        notification.link.startsWith("https://")
      ) {
        window.location.assign(notification.link);
      } else {
        navigate(notification.link);
      }
    }
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) return;

    setMarkingAll(true);

    try {
      await notificationService.markAllAsRead();

      setNotifications((previous) =>
        previous.map((item) => ({ ...item, isRead: true })),
      );

      setUnreadCount(0);
    } catch (err) {
      console.error("Mark all notifications error:", err);
      setError("Unable to update notifications.");
    } finally {
      setMarkingAll(false);
    }
  };

  const handleDelete = async (notificationId) => {
    setActionId(notificationId);

    try {
      const notification = notifications.find(
        (item) => item.id === notificationId,
      );

      await notificationService.deleteNotification(notificationId);

      setNotifications((previous) =>
        previous.filter((item) => item.id !== notificationId),
      );

      if (notification && !notification.isRead) {
        setUnreadCount((previous) => Math.max(0, previous - 1));
      }
    } catch (err) {
      console.error("Delete notification error:", err);
      setError("Unable to delete notification.");
    } finally {
      setActionId(null);
    }
  };

  const handleDeleteAll = async () => {
    if (!notifications.length) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete all your notifications?",
    );

    if (!confirmed) return;

    setMarkingAll(true);

    try {
      await notificationService.deleteAllNotifications();
      setNotifications([]);
      setUnreadCount(0);
    } catch (err) {
      console.error("Delete all notifications error:", err);
      setError("Unable to delete notifications.");
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative z-40 flex shrink-0 items-center"
    >
      <button
        type="button"
        onClick={() => {
          setIsOpen((previous) => !previous);
          if (!isOpen) fetchNotifications(true);
        }}
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={isOpen}
        className="relative flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white sm:h-10 sm:w-10"
      >
        <Bell size={19} />

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-950">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          className="
            fixed left-3 right-3 top-[68px] z-[100]
            flex max-h-[min(560px,calc(100dvh-84px))] flex-col
            overflow-hidden rounded-2xl border border-slate-200
            bg-white shadow-2xl
            dark:border-slate-700 dark:bg-slate-900
            sm:absolute sm:left-auto sm:right-0 sm:top-full
            sm:mt-3 sm:w-[390px] sm:max-h-[min(560px,calc(100dvh-110px))]
          "
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-3 py-3 dark:border-slate-800 sm:px-4 sm:py-3.5">
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Notifications
              </h3>

              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {unreadCount} unread notifications
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => fetchNotifications(true)}
                disabled={refreshing}
                aria-label="Refresh notifications"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <RefreshCw
                  size={16}
                  className={refreshing ? "animate-spin" : ""}
                />
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close notifications"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X size={17} />
              </button>
            </div>
          </div>

          {unreadCount > 0 && (
            <div className="flex shrink-0 justify-end border-b border-slate-100 px-3 py-2 dark:border-slate-800 sm:px-4">
              <button
                type="button"
                onClick={handleMarkAllAsRead}
                disabled={markingAll}
                className="flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 disabled:opacity-50 dark:text-blue-400 dark:hover:bg-blue-950/30"
              >
                <CheckCheck size={14} />
                Mark all as read
              </button>
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500 dark:text-slate-400">
                <LoaderCircle size={18} className="animate-spin" />
                Loading notifications...
              </div>
            ) : error ? (
              <div className="px-5 py-10 text-center">
                <p className="text-sm text-red-500">{error}</p>

                <button
                  type="button"
                  onClick={() => fetchNotifications(true)}
                  className="mt-3 min-h-9 rounded-lg px-3 text-xs font-semibold text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/30"
                >
                  Try again
                </button>
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800">
                  <Bell size={22} />
                </div>

                <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  You're all caught up!
                </p>

                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  No notifications to display.
                </p>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`flex min-w-0 gap-2 border-b border-slate-100 px-3 py-3 transition last:border-b-0 dark:border-slate-800 sm:gap-3 sm:px-4 ${
                    notification.isRead
                      ? "bg-white dark:bg-slate-900"
                      : "bg-blue-50/60 dark:bg-blue-950/20"
                  }`}
                >
                  <div className="mt-2 shrink-0">
                    <span
                      className={`block h-2 w-2 rounded-full ${
                        notification.isRead ? "bg-transparent" : "bg-blue-500"
                      }`}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleNotificationClick(notification)}
                    className="min-w-0 flex-1 touch-manipulation text-left"
                  >
                    <p className="break-words text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {notification.title}
                    </p>

                    <p className="mt-1 break-words text-xs leading-5 text-slate-600 dark:text-slate-400">
                      {notification.message}
                    </p>

                    <p className="mt-1.5 text-[11px] text-slate-400 dark:text-slate-500">
                      {formatTime(notification.createdAt)}
                    </p>
                  </button>

                  <div className="flex shrink-0 flex-col items-center gap-1">
                    {!notification.isRead && (
                      <button
                        type="button"
                        title="Mark as read"
                        aria-label="Mark notification as read"
                        disabled={actionId === notification.id}
                        onClick={() => handleMarkAsRead(notification)}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white hover:text-blue-600 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-blue-400"
                      >
                        <Check size={16} />
                      </button>
                    )}

                    <button
                      type="button"
                      title="Delete notification"
                      aria-label="Delete notification"
                      disabled={actionId === notification.id}
                      onClick={() => handleDelete(notification.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {notifications.length > 0 && (
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-200 px-3 py-3 dark:border-slate-800 sm:px-4">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">
                Latest 8 notifications
              </span>

              <button
                type="button"
                onClick={handleDeleteAll}
                disabled={markingAll}
                className="flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-red-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-950/30"
              >
                <Trash2 size={13} />
                Delete all
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
