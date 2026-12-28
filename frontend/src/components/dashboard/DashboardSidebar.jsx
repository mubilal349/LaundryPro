import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  CalendarDays,
  MapPin,
  UserRound,
  X,
  Sparkles,
  PlusCircle,
  Settings2,
  ClipboardList,
} from "lucide-react";

import BrandLogo from "../common/BrandLogo";
import { useAppAuth } from "../../context/AuthContext";

const navigation = [
  {
    label: "Overview",
    path: "/dashboard",
    icon: LayoutDashboard,
    enabled: true,
  },
  {
    label: "Order Management",
    path: "/admin/orders",
    icon: ClipboardList,
    enabled: true,
    adminOnly: true,
  },
  {
    label: "Service Management",
    path: "/admin/services",
    icon: Settings2,
    enabled: true,
    adminOnly: true,
  },
  {
    label: "Create Order",
    path: "/orders/create",
    icon: PlusCircle,
    enabled: true,
    customerOnly: true,
  },
  {
    label: "My Orders",
    path: "/orders",
    icon: Package,
    enabled: true,
    customerOnly: true,
  },
  {
    label: "Schedule Pickup",
    path: "/schedule-pickup",
    icon: CalendarDays,
    enabled: false,
  },
  {
    label: "My Addresses",
    path: "/addresses",
    icon: MapPin,
    enabled: false,
  },
  {
    label: "My Profile",
    path: "/profile",
    icon: UserRound,
    enabled: false,
  },
];

export default function DashboardSidebar({ isOpen, onClose }) {
  const { role } = useAppAuth();

  const visibleNavigation = navigation.filter((item) => {
    if (item.adminOnly) return role === "ADMIN";
    if (item.customerOnly) return role === "CUSTOMER";

    return true;
  });

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform duration-300 dark:border-slate-800 dark:bg-slate-950 lg:sticky lg:top-0 lg:z-30 lg:h-screen lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-slate-100 px-6 dark:border-slate-800">
          <BrandLogo className="text-xl" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-5 pt-8">
          <p className="mb-4 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">
            Workspace
          </p>

          <nav className="space-y-1">
            {visibleNavigation.map((item) => {
              const Icon = item.icon;

              if (!item.enabled) {
                return (
                  <div
                    key={item.label}
                    title="Coming soon"
                    className="flex cursor-not-allowed items-center justify-between rounded-xl px-3 py-3 text-sm font-medium text-slate-400 dark:text-slate-600"
                  >
                    <span className="flex items-center gap-3">
                      <Icon size={19} />
                      {item.label}
                    </span>

                    <span className="text-[10px] font-semibold uppercase tracking-wide">
                      Soon
                    </span>
                  </div>
                );
              }

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-all duration-200 ${
                      isActive
                        ? "bg-teal-50 text-teal-700 shadow-sm dark:bg-teal-500/10 dark:text-teal-400"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-white"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon size={19} />
                      <span className="flex-1">{item.label}</span>

                      {isActive && (
                        <span className="h-2 w-2 rounded-full bg-teal-600 dark:bg-teal-400" />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto p-5">
          <div className="rounded-2xl border border-teal-100 bg-teal-50 p-4 dark:border-teal-900/50 dark:bg-teal-950/30">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-teal-700 shadow-sm dark:bg-teal-900 dark:text-teal-300">
              <Sparkles size={18} />
            </div>

            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Laundry made easy
            </h3>

            <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">
              Let us take care of your laundry while you focus on what matters.
            </p>
          </div>

          <p className="mt-5 text-center text-xs text-slate-400 dark:text-slate-600">
            © {new Date().getFullYear()} LaundryPro
          </p>
        </div>
      </aside>
    </>
  );
}
