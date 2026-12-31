import { UserButton } from "@clerk/react";
import { Menu } from "lucide-react";

import ThemeToggle from "./ThemeToggle";
import NotificationBell from "./NotificationBell";
import { useAppAuth } from "../../context/AuthContext";

export default function DashboardHeader({ onMenuClick }) {
  const { role } = useAppAuth();

  const dashboardTitle =
    role === "ADMIN"
      ? "Admin Dashboard"
      : role === "STAFF"
        ? "Staff Dashboard"
        : "Customer Dashboard";

  const dashboardDescription =
    role === "ADMIN"
      ? "Manage your laundry operations"
      : role === "STAFF"
        ? "Manage your assigned work"
        : "Manage your laundry services";

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 shadow-sm backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-slate-950/95 sm:h-20 sm:px-5 lg:px-10">
      <div className="flex min-w-0 items-center gap-2 sm:gap-4">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="flex shrink-0 items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 sm:rounded-xl sm:p-2.5 lg:hidden"
        >
          <Menu size={19} />
        </button>

        <div className="min-w-0">
          <p className="ml-2 truncate text-xs font-bold text-slate-900 dark:text-white sm:ml-0 sm:text-sm">
            {dashboardTitle}
          </p>

          <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
            {dashboardDescription}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        <div className="flex shrink-0 items-center justify-center">
          <ThemeToggle />
        </div>

        <NotificationBell />

        <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 sm:h-8" />

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden text-sm font-medium text-slate-600 dark:text-slate-300 md:block">
            My Account
          </span>

          <UserButton />
        </div>
      </div>
    </header>
  );
}
