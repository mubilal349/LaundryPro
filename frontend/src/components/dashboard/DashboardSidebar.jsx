import { Fragment, useState } from "react";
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
  Check,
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
    label: "My Schedule",
    path: "/staff/schedule",
    icon: CalendarDays,
    enabled: true,
    staffOnly: true,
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

// Heading that each route sits under (anything not listed is "Workspace")
const sections = {
  "/admin/orders": "Operations",
  "/admin/payments": "Operations",
  "/dashboard/fulfillments": "Operations",
  "/admin/services": "Manage",
  "/admin/staff": "Manage",
  "/orders/create": "Orders",
  "/orders": "Orders",
  "/payments": "Orders",
  "/staff/schedule": "Orders",
  "/addresses": "Account",
  "/profile": "Account",
};
const sectionOf = (item) => sections[item.path] ?? "Workspace";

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

  // Shared by every row, so all items have the same height and spacing
  const itemBase = `flex h-11 shrink-0 items-center gap-3 rounded-xl px-1.5 text-sm font-semibold ${
    isCollapsed ? "lg:justify-center lg:gap-0 lg:px-0" : ""
  }`;
  const hideWhenCollapsed = isCollapsed ? "lg:hidden" : "";

  const iconTile =
    "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all duration-200";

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
          className={`flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 ${
            isCollapsed ? "lg:px-3" : "lg:px-4"
          }`}
        >
          <nav className="flex flex-col gap-1">
            {visibleNavigation.map((item, index) => {
              const Icon = item.icon;
              const section = sectionOf(item);
              const startsSection =
                index === 0 ||
                section !== sectionOf(visibleNavigation[index - 1]);

              // Section title, or a thin divider when the sidebar is collapsed
              const heading = startsSection && (
                <div className={index === 0 ? "" : "mt-4"}>
                  <p
                    className={`mb-2 px-3 text-xs font-bold uppercase tracking-wider text-slate-400 ${hideWhenCollapsed}`}
                  >
                    {section}
                  </p>
                  {isCollapsed && index > 0 && (
                    <div className="mx-3 mb-3 hidden border-t border-slate-200 dark:border-slate-800 lg:block" />
                  )}
                </div>
              );

              if (!item.enabled) {
                return (
                  <Fragment key={item.label}>
                    {heading}
                    <div
                      title={
                        isCollapsed
                          ? `${item.label} — Coming soon`
                          : "Coming soon"
                      }
                      className={`${itemBase} cursor-not-allowed text-slate-400 dark:text-slate-600`}
                    >
                      <span className={iconTile}>
                        <Icon size={18} />
                      </span>

                      <span
                        className={`min-w-0 flex-1 truncate ${hideWhenCollapsed}`}
                      >
                        {item.label}
                      </span>

                      <span
                        className={`text-[10px] font-semibold uppercase tracking-wide ${hideWhenCollapsed}`}
                      >
                        Soon
                      </span>
                    </div>
                  </Fragment>
                );
              }

              return (
                <Fragment key={item.path}>
                  {heading}
                  <NavLink
                    to={item.path}
                    end
                    onClick={onClose}
                    title={item.label}
                    aria-label={item.label}
                    className={({ isActive }) =>
                      `group ${itemBase} outline-none transition-all duration-200 ease-out focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-400 active:scale-[0.97] motion-reduce:transform-none motion-reduce:transition-none ${
                        isCollapsed ? "" : "hover:translate-x-1"
                      } ${
                        isActive
                          ? "bg-gradient-to-r from-teal-600 to-teal-500 text-white shadow-md shadow-teal-600/25"
                          : "text-slate-600 hover:bg-teal-50 hover:text-teal-700 active:bg-teal-100 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-teal-400 dark:active:bg-slate-800"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={`${iconTile} group-hover:scale-110 motion-reduce:transform-none ${
                            isActive
                              ? "bg-white/20"
                              : "bg-slate-100 group-hover:bg-white group-hover:shadow-sm dark:bg-slate-900 dark:group-hover:bg-slate-800"
                          }`}
                        >
                          <Icon size={18} />
                        </span>

                        <span
                          className={`min-w-0 flex-1 truncate ${hideWhenCollapsed}`}
                        >
                          {item.label}
                        </span>

                        {/* Round tick on the right of the selected item */}
                        <span
                          aria-hidden="true"
                          className={`flex h-5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white text-teal-700 transition-all duration-300 motion-reduce:transition-none ${
                            isActive
                              ? "w-5 scale-100 opacity-100"
                              : "w-0 scale-0 opacity-0"
                          } ${hideWhenCollapsed}`}
                        >
                          <Check
                            size={13}
                            strokeWidth={3}
                            className="shrink-0"
                          />
                        </span>
                      </>
                    )}
                  </NavLink>
                </Fragment>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div
          className={`shrink-0 border-t border-slate-100 p-4 dark:border-slate-800 ${
            isCollapsed ? "lg:p-3" : ""
          }`}
        >
          <div
            title="Laundry made easy"
            className={`flex items-center gap-3 rounded-2xl border border-teal-100 bg-teal-50 p-3 dark:border-teal-900/50 dark:bg-teal-950/30 ${
              isCollapsed ? "lg:justify-center lg:p-2" : ""
            }`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-teal-700 shadow-sm dark:bg-teal-900 dark:text-teal-300">
              <Sparkles size={18} />
            </div>

            <div className={hideWhenCollapsed}>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Laundry made easy
              </h3>
              <p className="text-xs leading-5 text-slate-600 dark:text-slate-400">
                We handle the washing.
              </p>
            </div>
          </div>

          <p
            className={`mt-3 text-center text-xs text-slate-400 dark:text-slate-600 ${hideWhenCollapsed}`}
          >
            © {new Date().getFullYear()} LaundryPro
          </p>
        </div>
      </aside>
    </>
  );
}
