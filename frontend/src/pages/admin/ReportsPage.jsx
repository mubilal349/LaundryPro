import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock3,
  Download,
  LoaderCircle,
  Package,
  RefreshCw,
  TrendingUp,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { analyticsService } from "../../services/analyticsService";

const CURRENCY = "PKR";

const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PICKUP_SCHEDULED",
  "PICKED_UP",
  "PROCESSING",
  "READY_FOR_DELIVERY",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];

const STATUS_LABELS = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PICKUP_SCHEDULED: "Pickup Scheduled",
  PICKED_UP: "Picked Up",
  PROCESSING: "Processing",
  READY_FOR_DELIVERY: "Ready for Delivery",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

const STATUS_COLORS = {
  PENDING: "bg-amber-500",
  CONFIRMED: "bg-blue-500",
  PICKUP_SCHEDULED: "bg-indigo-500",
  PICKED_UP: "bg-cyan-500",
  PROCESSING: "bg-violet-500",
  READY_FOR_DELIVERY: "bg-teal-500",
  OUT_FOR_DELIVERY: "bg-sky-500",
  DELIVERED: "bg-emerald-500",
  CANCELLED: "bg-rose-500",
};

const formatCurrency = (value) =>
  `${CURRENCY} ${Number(value || 0).toLocaleString("en-PK", {
    maximumFractionDigits: 0,
  })}`;

const formatNumber = (value) => Number(value || 0).toLocaleString("en-PK");

const formatDate = (value, period) => {
  if (!value) return "";

  const date = new Date(period === "year" ? `${value}-01` : value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-PK", {
    month: "short",
    ...(period === "year" ? { year: "numeric" } : { day: "numeric" }),
  });
};

function SectionHeader({ title, description, action }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

function SummaryCard({
  title,
  value,
  description,
  icon: Icon,
  iconColor,
  iconBackground,
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-2 truncate text-2xl font-bold text-slate-900 dark:text-white">
            {value}
          </p>
        </div>

        <div className={`rounded-xl p-3 ${iconBackground}`}>
          <Icon size={21} className={iconColor} />
        </div>
      </div>

      {description && (
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          {description}
        </p>
      )}
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-5 py-8 text-center dark:border-slate-700">
      <BarChart3
        size={28}
        className="mb-3 text-slate-400 dark:text-slate-500"
      />
      <p className="text-sm text-slate-500 dark:text-slate-400">{message}</p>
    </div>
  );
}

function RevenueChart({ data, period }) {
  if (!data?.length) {
    return <EmptyState message="No paid revenue recorded for this period." />;
  }

  const chartData = data.map((item) => ({
    ...item,
    revenue: Number(item.revenue || 0),
  }));

  const maxValue = Math.max(...chartData.map((item) => item.revenue), 1);

  const chartHeight = 220;
  const chartWidth = 720;
  const leftPadding = 12;
  const rightPadding = 12;
  const topPadding = 18;
  const bottomPadding = 35;

  const availableWidth = chartWidth - leftPadding - rightPadding;
  const availableHeight = chartHeight - topPadding - bottomPadding;

  const slotWidth = availableWidth / chartData.length;
  const barWidth = Math.min(34, slotWidth * 0.58);

  const points = chartData.map((item, index) => {
    const x = leftPadding + slotWidth * index + slotWidth / 2;
    const y =
      topPadding +
      availableHeight -
      (item.revenue / maxValue) * availableHeight;

    return { ...item, x, y };
  });

  return (
    <div className="w-full">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Revenue
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {period === "week"
            ? "Daily"
            : period === "year"
              ? "Monthly"
              : "Daily"}
        </span>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="h-auto min-w-[520px] w-full"
          role="img"
          aria-label="Revenue chart"
        >
          {[0, 1, 2, 3].map((line) => {
            const y = topPadding + (availableHeight / 3) * line;

            return (
              <line
                key={line}
                x1={leftPadding}
                x2={chartWidth - rightPadding}
                y1={y}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.12"
                strokeDasharray="4 5"
              />
            );
          })}

          {points.map((point, index) => {
            const barHeight = Math.max(
              2,
              (point.revenue / maxValue) * availableHeight,
            );

            const x = point.x - barWidth / 2;
            const y = topPadding + availableHeight - barHeight;

            return (
              <g key={`${point.date}-${index}`}>
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barHeight}
                  rx="5"
                  fill="#0d9488"
                  fillOpacity="0.85"
                >
                  <title>
                    {formatDate(point.date, period)}:{" "}
                    {formatCurrency(point.revenue)}
                  </title>
                </rect>

                {(chartData.length <= 12 ||
                  index === 0 ||
                  index === chartData.length - 1 ||
                  index % Math.ceil(chartData.length / 7) === 0) && (
                  <text
                    x={point.x}
                    y={chartHeight - 10}
                    textAnchor="middle"
                    fontSize="11"
                    fill="currentColor"
                    opacity="0.7"
                  >
                    {formatDate(point.date, period)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
        Only payments with PAID status are included.
      </p>
    </div>
  );
}

function OrderStatusBreakdown({ statistics }) {
  const statusData = ORDER_STATUSES.map((status) => ({
    status,
    label: STATUS_LABELS[status],
    count: Number(statistics?.ordersByStatus?.[status] || 0),
    color: STATUS_COLORS[status],
  }));

  const total = Number(statistics?.totalOrders || 0);

  return (
    <div className="space-y-4">
      {statusData.map((item) => {
        const percentage = total > 0 ? (item.count / total) * 100 : 0;

        return (
          <div key={item.status}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {item.label}
              </span>
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                {formatNumber(item.count)}
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all ${item.color}`}
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PaymentStatusBreakdown({ statistics }) {
  const entries = Object.entries(statistics?.ordersByPaymentStatus || {});

  if (!entries.length) {
    return <EmptyState message="No payment status data available." />;
  }

  return (
    <div className="space-y-4">
      {entries.map(([status, count]) => {
        const colors = {
          PENDING: "bg-amber-500",
          PAID: "bg-emerald-500",
          FAILED: "bg-rose-500",
          REFUNDED: "bg-violet-500",
          PARTIALLY_PAID: "bg-blue-500",
        };

        return (
          <div
            key={status}
            className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"
          >
            <div className="flex items-center gap-3">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  colors[status] || "bg-slate-400"
                }`}
              />
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {status.replaceAll("_", " ")}
              </span>
            </div>

            <span className="text-sm font-bold text-slate-900 dark:text-white">
              {formatNumber(count)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function PopularServices({ services }) {
  if (!services?.length) {
    return <EmptyState message="No service order data available yet." />;
  }

  const maxQuantity = Math.max(
    ...services.map((service) => Number(service.totalQuantity || 0)),
    1,
  );

  return (
    <div className="space-y-5">
      {services.map((service, index) => {
        const quantity = Number(service.totalQuantity || 0);
        const percentage = (quantity / maxQuantity) * 100;

        return (
          <div key={service.serviceId || index}>
            <div className="mb-2 flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-sm font-bold text-teal-700 dark:bg-teal-500/10 dark:text-teal-400">
                  {index + 1}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {service.serviceName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {service.categoryName || "Uncategorized"} ·{" "}
                    {formatNumber(service.orderItemCount)} order items
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {formatNumber(quantity)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Quantity
                </p>
              </div>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-teal-500"
                style={{ width: `${percentage}%` }}
              />
            </div>

            <p className="mt-1.5 text-right text-xs text-slate-500 dark:text-slate-400">
              Revenue: {formatCurrency(service.totalRevenue)}
            </p>
          </div>
        );
      })}
    </div>
  );
}

function StaffPerformance({ staff }) {
  if (!staff?.length) {
    return <EmptyState message="No active staff members found." />;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[650px] text-left">
        <thead>
          <tr className="border-b border-slate-200 dark:border-slate-800">
            {[
              "Staff Member",
              "Total Orders",
              "Active",
              "Completed",
              "Completed Value",
            ].map((heading) => (
              <th
                key={heading}
                className="px-3 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
              >
                {heading}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {staff.map((member) => {
            const fullName = [member.firstName, member.lastName]
              .filter(Boolean)
              .join(" ");

            return (
              <tr
                key={member.id}
                className="border-b border-slate-100 last:border-0 dark:border-slate-800"
              >
                <td className="px-3 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-50 text-sm font-bold text-teal-700 dark:bg-teal-500/10 dark:text-teal-400">
                      {(fullName || member.email || "S")
                        .charAt(0)
                        .toUpperCase()}
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {fullName || "Staff Member"}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {member.email}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="px-3 py-4 text-sm font-medium text-slate-700 dark:text-slate-300">
                  {formatNumber(member.totalOrders)}
                </td>

                <td className="px-3 py-4">
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">
                    {formatNumber(member.activeOrders)}
                  </span>
                </td>

                <td className="px-3 py-4">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                    {formatNumber(member.completedOrders)}
                  </span>
                </td>

                <td className="px-3 py-4 text-sm font-semibold text-slate-900 dark:text-white">
                  {formatCurrency(member.completedOrderValue)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function ReportsPage() {
  const [period, setPeriod] = useState("month");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [orderStatistics, setOrderStatistics] = useState({});
  const [revenueReport, setRevenueReport] = useState({});
  const [popularServices, setPopularServices] = useState([]);
  const [staffPerformance, setStaffPerformance] = useState([]);

  const loadReports = useCallback(
    async (showToast = false) => {
      setError("");

      if (showToast) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const [
          ordersResponse,
          revenueResponse,
          servicesResponse,
          staffResponse,
        ] = await Promise.all([
          analyticsService.getOrderStatistics(),
          analyticsService.getRevenueReport(period),
          analyticsService.getPopularServices(),
          analyticsService.getStaffPerformance(),
        ]);

        setOrderStatistics(ordersResponse || {});
        setRevenueReport(revenueResponse || {});

        setPopularServices(
          Array.isArray(servicesResponse?.services)
            ? servicesResponse.services
            : Array.isArray(servicesResponse)
              ? servicesResponse
              : [],
        );

        setStaffPerformance(
          Array.isArray(staffResponse?.staff)
            ? staffResponse.staff
            : Array.isArray(staffResponse)
              ? staffResponse
              : [],
        );

        if (showToast) {
          toast.success("Reports refreshed successfully.");
        }
      } catch (err) {
        const message =
          err?.message || "Unable to load reports. Please try again.";

        setError(message);

        if (showToast) {
          toast.error(message);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [period],
  );

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const summaryCards = useMemo(
    () => [
      {
        title: "Total Orders",
        value: formatNumber(orderStatistics.totalOrders),
        description: "All orders received",
        icon: Package,
        iconColor: "text-blue-600 dark:text-blue-400",
        iconBackground: "bg-blue-50 dark:bg-blue-500/10",
      },
      {
        title: "Active Orders",
        value: formatNumber(orderStatistics.activeOrders),
        description: "Orders currently in progress",
        icon: Activity,
        iconColor: "text-amber-600 dark:text-amber-400",
        iconBackground: "bg-amber-50 dark:bg-amber-500/10",
      },
      {
        title: "Completed Orders",
        value: formatNumber(orderStatistics.completedOrders),
        description: "Successfully delivered orders",
        icon: CheckCircle2,
        iconColor: "text-emerald-600 dark:text-emerald-400",
        iconBackground: "bg-emerald-50 dark:bg-emerald-500/10",
      },
      {
        title: "Cancelled Orders",
        value: formatNumber(orderStatistics.cancelledOrders),
        description: "Orders cancelled",
        icon: XCircle,
        iconColor: "text-rose-600 dark:text-rose-400",
        iconBackground: "bg-rose-50 dark:bg-rose-500/10",
      },
      {
        title: "Total Revenue",
        value: formatCurrency(orderStatistics.totalRevenue),
        description: "All recorded paid payments",
        icon: Wallet,
        iconColor: "text-teal-600 dark:text-teal-400",
        iconBackground: "bg-teal-50 dark:bg-teal-500/10",
      },
      {
        title: "Revenue Payments",
        value: formatNumber(revenueReport.totalPayments),
        description: "Paid payments in selected period",
        icon: TrendingUp,
        iconColor: "text-violet-600 dark:text-violet-400",
        iconBackground: "bg-violet-50 dark:bg-violet-500/10",
      },
    ],
    [orderStatistics, revenueReport],
  );

  const handleExport = () => {
    const rows = [
      ["LaundryPro Reports"],
      ["Generated At", new Date().toLocaleString()],
      ["Selected Period", period],
      [],
      ["Order Statistics"],
      ["Total Orders", orderStatistics.totalOrders || 0],
      ["Active Orders", orderStatistics.activeOrders || 0],
      ["Completed Orders", orderStatistics.completedOrders || 0],
      ["Cancelled Orders", orderStatistics.cancelledOrders || 0],
      ["All-Time Paid Revenue", orderStatistics.totalRevenue || 0],
      [],
      ["Revenue Report"],
      ["Date", "Revenue", "Payments"],
      ...(revenueReport.data || []).map((item) => [
        item.date,
        item.revenue,
        item.payments,
      ]),
      [],
      ["Popular Services"],
      ["Service", "Category", "Quantity", "Revenue", "Order Items"],
      ...popularServices.map((service) => [
        service.serviceName,
        service.categoryName || "",
        service.totalQuantity,
        service.totalRevenue,
        service.orderItemCount,
      ]),
      [],
      ["Staff Performance"],
      [
        "Staff Member",
        "Email",
        "Total Orders",
        "Active Orders",
        "Completed Orders",
        "Completed Order Value",
      ],
      ...staffPerformance.map((member) => [
        [member.firstName, member.lastName].filter(Boolean).join(" "),
        member.email,
        member.totalOrders,
        member.activeOrders,
        member.completedOrders,
        member.completedOrderValue,
      ]),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) => {
            const safeValue = String(value ?? "").replaceAll('"', '""');
            return `"${safeValue}"`;
          })
          .join(","),
      )
      .join("\r\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `laundrypro-reports-${period}-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    toast.success("Report exported successfully.");
  };

  return (
    <DashboardLayout>
      <div className="space-y-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-teal-600 dark:text-teal-400">
              <BarChart3 size={16} />
              Administration
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Reports & Analytics
            </h1>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Monitor revenue, orders, popular services, and staff performance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              disabled={loading || Boolean(error)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download size={16} />
              Export CSV
            </button>

            <button
              type="button"
              onClick={() => loadReports(true)}
              disabled={loading || refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {refreshing ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <RefreshCw size={16} />
              )}
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <div className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-900/50 dark:bg-rose-950/30 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertCircle
                size={20}
                className="mt-0.5 shrink-0 text-rose-600 dark:text-rose-400"
              />
              <div>
                <p className="text-sm font-semibold text-rose-800 dark:text-rose-300">
                  Unable to load reports
                </p>
                <p className="mt-1 text-sm text-rose-700 dark:text-rose-400">
                  {error}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => loadReports(true)}
              className="shrink-0 rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white hover:bg-rose-700"
            >
              Try Again
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <LoaderCircle size={32} className="animate-spin text-teal-600" />
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Loading reports and analytics...
            </p>
          </div>
        ) : (
          <>
            <section>
              <SectionHeader
                title="Business Overview"
                description="A summary of your overall business performance."
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {summaryCards.map((card) => (
                  <SummaryCard key={card.title} {...card} />
                ))}
              </div>
            </section>

            <section className="grid grid-cols-1 gap-5 xl:grid-cols-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 xl:col-span-3">
                <SectionHeader
                  title="Revenue Report"
                  description="Revenue collected from paid payments."
                  action={
                    <select
                      value={period}
                      onChange={(event) => setPeriod(event.target.value)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <option value="week">Last 7 Days</option>
                      <option value="month">Last 30 Days</option>
                      <option value="year">Last 12 Months</option>
                    </select>
                  }
                />

                <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Revenue in selected period
                    </p>
                    <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                      {formatCurrency(revenueReport.totalRevenue)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Paid transactions
                    </p>
                    <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                      {formatNumber(revenueReport.totalPayments)}
                    </p>
                  </div>
                </div>

                <RevenueChart data={revenueReport.data || []} period={period} />
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 xl:col-span-2">
                <SectionHeader
                  title="Order Status"
                  description="Distribution of all orders."
                />

                <OrderStatusBreakdown statistics={orderStatistics} />
              </div>
            </section>

            <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <SectionHeader
                  title="Popular Services"
                  description="Top services ranked by ordered quantity."
                />

                <PopularServices services={popularServices} />
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <SectionHeader
                  title="Payment Status"
                  description="Order distribution by payment status."
                />

                <PaymentStatusBreakdown statistics={orderStatistics} />
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <SectionHeader
                title="Staff Performance"
                description="Order assignments and completed order value for active staff."
              />

              <StaffPerformance staff={staffPerformance} />

              <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <Users size={15} />
                <span>
                  {formatNumber(staffPerformance.length)} active staff members
                </span>
                <span className="mx-1">·</span>
                <Clock3 size={15} />
                <span>Based on assigned orders</span>
              </div>
            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
