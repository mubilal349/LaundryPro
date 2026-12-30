import { useState } from "react";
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
  Truck,
  PanelLeftClose,
  PanelLeftOpen,
  CreditCard,
  BarChart3,
  Users,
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
    label: "My Assigned Tasks",
    path: "/staff/tasks",
    icon: ClipboardList,
    enabled: true,
    staffOnly: true,
  },
  {
    label: "My Profile & Performance",
    path: "/staff/profile",
    icon: UserRound,
    enabled: true,
    staffOnly: true,
  },
  {
    label: "Reports",
    path: "/admin/reports",
    icon: BarChart3,
    enabled: true,
    adminOnly: true,
  },
  {
    label: "Order Management",
    path: "/admin/orders",
    icon: ClipboardList,
    enabled: true,
    adminOnly: true,
  },
  {
    label: "Payment Management",
    path: "/admin/payments",
    icon: CreditCard,
    enabled: true,
    adminOnly: true,
  },
  {
    label: "Fulfillment Management",
    path: "/dashboard/fulfillments",
    icon: Truck,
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
    label: "Staff Management",
    path: "/admin/staff",
    icon: Users,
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
    label: "My Payments",
    path: "/payments",
    icon: CreditCard,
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
    enabled: true,
    customerOnly: true,
  },
  {
    label: "My Profile",
    path: "/profile",
    icon: UserRound,
    enabled: true,
    customerOnly: true,
  },
];
export default function DashboardSidebar({ isOpen, onClose }) {
  const { role } = useAppAuth();

  const [isCollapsed, setIsCollapsed] = useState(() => {
    return (
      typeof window !== "undefined" &&
      localStorage.getItem("laundrypro-sidebar-collapsed") === "true"
    );
  });

  const visibleNavigation = navigation.filter((item) => {
    if (item.adminOnly) return role === "ADMIN";
    if (item.customerOnly) return role === "CUSTOMER";
    if (item.staffOnly) return role === "STAFF";
    return true;
  });

  const toggleSidebar = () => {
    setIsCollapsed((current) => {
      const nextState = !current;

      localStorage.setItem("laundrypro-sidebar-collapsed", String(nextState));

      return nextState;
    });
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white transition-all duration-300 ease-in-out dark:border-slate-800 dark:bg-slate-950 lg:sticky lg:top-0 lg:z-30 lg:h-screen lg:translate-x-0 ${
          isCollapsed ? "lg:w-20" : "lg:w-72"
        } ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        {/* Sidebar Header */}
        <div
          className={`relative flex h-20 shrink-0 items-center border-b border-slate-100 dark:border-slate-800 ${
            isCollapsed
              ? "justify-between px-6 lg:justify-center lg:gap-1 lg:px-3"
              : "justify-between px-6"
          }`}
        >
          <div
            className={`flex min-w-0 items-center justify-center ${
              isCollapsed ? "lg:translate-x-1" : ""
            }`}
          >
            <BrandLogo collapsed={false} className="text-xl lg:hidden" />

            <BrandLogo
              collapsed={isCollapsed}
              className="hidden text-xl lg:flex"
            />
          </div>

          <button
            type="button"
            onClick={toggleSidebar}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!isCollapsed}
            className={`hidden shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-teal-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-teal-400 lg:inline-flex ${
              isCollapsed ? "translate-x-1" : ""
            }`}
          >
            {isCollapsed ? (
              <PanelLeftOpen size={20} />
            ) : (
              <PanelLeftClose size={20} />
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <div
          className={`flex-1 overflow-y-auto px-5 pt-8 ${
            isCollapsed ? "lg:px-3" : "lg:px-5"
          }`}
        >
          <p
            className={`mb-4 px-3 text-xs font-bold uppercase tracking-wider text-slate-400 ${
              isCollapsed ? "lg:hidden" : ""
            }`}
          >
            Workspace
          </p>

          <nav className="space-y-1">
            {visibleNavigation.map((item) => {
              const Icon = item.icon;

              if (!item.enabled) {
                return (
                  <div
                    key={item.label}
                    title={
                      isCollapsed
                        ? `${item.label} — Coming soon`
                        : "Coming soon"
                    }
                    className={`flex cursor-not-allowed items-center rounded-xl py-3 text-sm font-medium text-slate-400 dark:text-slate-600 ${
                      isCollapsed
                        ? "lg:justify-center lg:px-0"
                        : "justify-between px-3"
                    }`}
                  >
                    <span
                      className={`flex items-center gap-3 ${
                        isCollapsed ? "lg:justify-center" : ""
                      }`}
                    >
                      <Icon size={19} className="shrink-0" />

                      <span className={isCollapsed ? "lg:hidden" : ""}>
                        {item.label}
                      </span>
                    </span>

                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wide ${
                        isCollapsed ? "lg:hidden" : ""
                      }`}
                    >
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
                  title={isCollapsed ? item.label : undefined}
                  aria-label={item.label}
                  className={({ isActive }) =>
                    `group flex items-center rounded-xl py-3 text-sm font-semibold transition-all duration-200 ${
                      isCollapsed ? "lg:justify-center lg:px-0" : "gap-3 px-3"
                    } ${
                      isActive
                        ? "bg-teal-50 text-teal-700 shadow-sm dark:bg-teal-500/10 dark:text-teal-400"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-white"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon size={19} className="shrink-0" />

                      <span
                        className={`min-w-0 flex-1 truncate ${
                          isCollapsed ? "lg:hidden" : ""
                        }`}
                      >
                        {item.label}
                      </span>

                      {isActive && (
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full bg-teal-600 dark:bg-teal-400 ${
                            isCollapsed ? "lg:hidden" : ""
                          }`}
                        />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className={`p-5 ${isCollapsed ? "lg:p-3" : ""}`}>
          <div
            title="Laundry made easy"
            className={`rounded-2xl border border-teal-100 bg-teal-50 p-4 dark:border-teal-900/50 dark:bg-teal-950/30 ${
              isCollapsed
                ? "lg:flex lg:h-12 lg:items-center lg:justify-center lg:rounded-xl lg:p-0"
                : ""
            }`}
          >
            <div
              className={`mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-teal-700 shadow-sm dark:bg-teal-900 dark:text-teal-300 ${
                isCollapsed ? "lg:mb-0" : ""
              }`}
            >
              <Sparkles size={18} />
            </div>

            <div className={isCollapsed ? "lg:hidden" : ""}>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Laundry made easy
              </h3>

              <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">
                Let us take care of your laundry while you focus on what
                matters.
              </p>
            </div>
          </div>

          <p
            className={`mt-5 text-center text-xs text-slate-400 dark:text-slate-600 ${
              isCollapsed ? "lg:hidden" : ""
            }`}
          >
            © {new Date().getFullYear()} LaundryPro
          </p>
        </div>
      </aside>
    </>
  );
}
