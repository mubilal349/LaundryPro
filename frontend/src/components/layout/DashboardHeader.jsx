import { UserButton } from "@clerk/react";
import { Menu } from "lucide-react";

import ThemeToggle from "./ThemeToggle";

export default function DashboardHeader({ onMenuClick }) {
  return (
    <header className="sticky top-0 z-30 flex h-20 shrink-0 items-center justify-between border-b border-slate-200 bg-white/95 px-5 shadow-sm backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-slate-950/95 sm:px-7 lg:px-10">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="rounded-xl border border-slate-200 p-2.5 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
        >
          <Menu size={20} />
        </button>

        <div>
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            Customer Dashboard
          </p>

          <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
            Manage your laundry services
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-5">
        <ThemeToggle />

        <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" />

        <div className="flex items-center gap-2">
          <span className="hidden text-sm font-medium text-slate-600 dark:text-slate-300 md:block">
            My Account
          </span>

          <UserButton />
        </div>
      </div>
    </header>
  );
}
