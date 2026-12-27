import {
  Users,
  UserRound,
  ShoppingBag,
  Clock3,
  CheckCircle2,
  XCircle,
  Wallet,
  ClipboardList,
  Truck,
} from "lucide-react";

const COLORS = {
  teal: "bg-teal-50 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400",
  violet:
    "bg-violet-50 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400",
  blue: "bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
  amber: "bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400",
  emerald:
    "bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400",
  red: "bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400",
  cyan: "bg-cyan-50 text-cyan-600 dark:bg-cyan-900/30 dark:text-cyan-400",
};

const orderStatusCards = [
  {
    key: "activeOrders",
    label: "Active Orders",
    description: "Orders currently being processed",
    icon: Clock3,
    color: COLORS.amber,
  },
  {
    key: "completedOrders",
    label: "Completed Orders",
    description: "Successfully delivered orders",
    icon: CheckCircle2,
    color: COLORS.emerald,
  },
  {
    key: "cancelledOrders",
    label: "Cancelled Orders",
    description: "Orders that were cancelled",
    icon: XCircle,
    color: COLORS.red,
  },
];

const adminCards = [
  {
    key: "totalCustomers",
    label: "Total Customers",
    description: "Customers registered with your business",
    icon: Users,
    color: COLORS.teal,
  },
  {
    key: "totalStaff",
    label: "Active Staff",
    description: "Currently active team members",
    icon: UserRound,
    color: COLORS.violet,
  },
  {
    key: "totalOrders",
    label: "Total Orders",
    description: "All laundry orders received",
    icon: ShoppingBag,
    color: COLORS.blue,
  },
  ...orderStatusCards,
  {
    key: "totalRevenue",
    label: "Total Revenue",
    description: "Revenue collected from paid orders",
    icon: Wallet,
    color: COLORS.cyan,
    isMoney: true,
  },
];

const customerCards = [
  {
    key: "totalOrders",
    label: "My Total Orders",
    description: "All your placed laundry orders",
    icon: ShoppingBag,
    color: COLORS.teal,
  },
  {
    key: "activeOrders",
    label: "Active Orders",
    description: "Orders currently being processed",
    icon: Clock3,
    color: COLORS.amber,
  },
  {
    key: "completedOrders",
    label: "Completed Orders",
    description: "Orders successfully delivered to you",
    icon: CheckCircle2,
    color: COLORS.emerald,
  },
  {
    key: "cancelledOrders",
    label: "Cancelled Orders",
    description: "Your cancelled laundry orders",
    icon: XCircle,
    color: COLORS.red,
  },
];

const staffCards = [
  {
    key: "totalTasks",
    label: "Assigned Tasks",
    description: "Total fulfillment tasks assigned to you",
    icon: ClipboardList,
    color: COLORS.teal,
  },
  {
    key: "activeTasks",
    label: "Active Tasks",
    description: "Tasks that still need your attention",
    icon: Clock3,
    color: COLORS.amber,
  },
  {
    key: "completedTasks",
    label: "Completed Tasks",
    description: "Successfully completed tasks",
    icon: CheckCircle2,
    color: COLORS.emerald,
  },
  {
    key: "cancelledTasks",
    label: "Cancelled / Failed",
    description: "Tasks cancelled or marked as failed",
    icon: XCircle,
    color: COLORS.red,
  },
];

function formatValue(value, isMoney = false) {
  return Number(value ?? 0).toLocaleString("en-US", {
    minimumFractionDigits: isMoney ? 2 : 0,
    maximumFractionDigits: isMoney ? 2 : 0,
  });
}

function StatCard({ card, value, loading }) {
  const Icon = card.icon;

  return (
    <article className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            {card.label}
          </p>

          {loading ? (
            <div className="mt-2 h-7 w-20 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-700" />
          ) : (
            <p
              className={`mt-2 font-extrabold tracking-tight text-slate-900 dark:text-white ${
                card.isMoney ? "break-all text-xl" : "text-2xl"
              }`}
            >
              {formatValue(value, card.isMoney)}
            </p>
          )}

          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            {card.description}
          </p>
        </div>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105 ${card.color}`}
        >
          <Icon size={20} strokeWidth={2} />
        </div>
      </div>

      <div className="mt-4 h-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className={`h-full w-1/3 rounded-full opacity-70 ${card.color.split(" ")[0]}`}
        />
      </div>
    </article>
  );
}

export default function DashboardStats({
  statistics = null,
  loading = false,
  role = "CUSTOMER",
}) {
  const isAdmin = role === "ADMIN";
  const isStaff = role === "STAFF";

  const cards = isAdmin ? adminCards : isStaff ? staffCards : customerCards;

  const title = isAdmin
    ? "Business Overview"
    : isStaff
      ? "My Work Overview"
      : "My Order Overview";

  const description = isAdmin
    ? "Monitor your laundry business performance at a glance."
    : isStaff
      ? "Track your assigned fulfillment tasks and work progress."
      : "A quick overview of your laundry order activity.";

  return (
    <section>
      <div className="mb-5">
        <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h2>

        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <StatCard
            key={card.key}
            card={card}
            value={statistics?.[card.key]}
            loading={loading}
          />
        ))}
      </div>
    </section>
  );
}
