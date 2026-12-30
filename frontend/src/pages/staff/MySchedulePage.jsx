import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertCircle,
  CalendarDays,
  Clock3,
  MapPin,
  Package,
  RefreshCw,
  Truck,
  UserRound,
  X,
} from "lucide-react";

import ScheduleCalendar from "./calender/ScheduleCalendar";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { fulfillmentService } from "../../services/fulfillmentService";

const CLOSED_STATUSES = ["COMPLETED", "FAILED", "CANCELLED"];

const STATUS_CONFIG = {
  SCHEDULED: [
    "Scheduled",
    "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  ],
  ASSIGNED: [
    "Assigned",
    "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  ],
  IN_TRANSIT: [
    "In Transit",
    "bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  ],
  COMPLETED: [
    "Completed",
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  ],
  FAILED: [
    "Failed",
    "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  ],
  CANCELLED: [
    "Cancelled",
    "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
  ],
};

const normalizeStatus = (status) => String(status || "UNKNOWN").toUpperCase();
const normalizeType = (type) => String(type || "").toUpperCase();
const isClosed = (task) =>
  CLOSED_STATUSES.includes(normalizeStatus(task.status));

const startOfDay = (date) => {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
};

const addDays = (date, amount) => {
  const value = new Date(date);
  value.setDate(value.getDate() + amount);
  return value;
};

const startOfWeek = (date) => addDays(startOfDay(date), -date.getDay());
const startOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1);
const sameDay = (first, second) =>
  first.toDateString() === second.toDateString();

const parseTaskDate = (task) => {
  if (!task?.scheduledAt) return null;
  const date = new Date(task.scheduledAt);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatDate = (date, options = {}) => {
  if (!date) return "Schedule unavailable";
  const parsed = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsed.getTime())) return "Schedule unavailable";
  return new Intl.DateTimeFormat("en", options).format(parsed);
};

const formatTime = (date) =>
  date
    ? formatDate(date, { hour: "numeric", minute: "2-digit" })
    : "Time unavailable";

const getCustomerName = (customer) => {
  const name = [customer?.firstName, customer?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  return name || customer?.email || "Customer";
};

const getAddressText = (address) =>
  [
    address?.label,
    address?.addressLine1,
    address?.addressLine2,
    address?.addressLine,
    address?.street,
    address?.city,
    address?.state,
    address?.postalCode,
  ]
    .filter(Boolean)
    .join(", ") || "Address unavailable";

function StatusBadge({ status }) {
  const normalized = normalizeStatus(status);
  const [label, className] = STATUS_CONFIG[normalized] || [
    normalized.replaceAll("_", " "),
    STATUS_CONFIG.CANCELLED[1],
  ];

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${className}`}
    >
      {label}
    </span>
  );
}

function SummaryCard({ title, value, description, icon: Icon, color }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {value.toLocaleString("en")}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${color}`}
        >
          <Icon size={20} />
        </div>
      </div>
    </article>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4">
      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
        {label}
      </span>
      <span className="break-words text-sm font-medium text-slate-800 dark:text-slate-200 sm:text-right">
        {value || "Not available"}
      </span>
    </div>
  );
}

function ModalSection({ icon: Icon, title, children }) {
  return (
    <section>
      <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
        <Icon size={17} className="text-teal-600 dark:text-teal-400" />
        {title}
      </h3>
      <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
        {children}
      </div>
    </section>
  );
}

function TaskDetailsModal({ task, onClose }) {
  if (!task) return null;

  const order = task.order || {};
  const customer = order.customer || {};
  const isPickup = normalizeType(task.type) === "PICKUP";
  const scheduledAt = parseTaskDate(task);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="schedule-task-title"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900 sm:rounded-2xl"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              {isPickup ? "Pickup schedule" : "Delivery schedule"}
            </p>
            <h2
              id="schedule-task-title"
              className="mt-1 break-all text-lg font-extrabold text-slate-900 dark:text-white"
            >
              {order.orderNumber || "Task details"}
            </h2>
            <div className="mt-2">
              <StatusBadge status={task.status} />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task details"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X size={19} />
          </button>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <ModalSection icon={UserRound} title="Customer information">
            <DetailRow label="Customer" value={getCustomerName(customer)} />
            <DetailRow label="Email" value={customer.email} />
            <DetailRow
              label="Phone"
              value={
                customer.phone ||
                customer.phoneNumber ||
                "Not included in task response"
              }
            />
          </ModalSection>

          <ModalSection
            icon={MapPin}
            title={isPickup ? "Pickup address" : "Delivery address"}
          >
            {getAddressText(task.address || order.address)}
          </ModalSection>

          <ModalSection icon={CalendarDays} title="Task information">
            <DetailRow
              label="Task type"
              value={isPickup ? "Pickup" : "Delivery"}
            />
            <DetailRow
              label="Scheduled for"
              value={
                scheduledAt
                  ? `${formatDate(scheduledAt, { day: "numeric", month: "short", year: "numeric" })} at ${formatTime(scheduledAt)}`
                  : "Schedule unavailable"
              }
            />
            <DetailRow
              label="Order status"
              value={order.status?.replaceAll("_", " ")}
            />
            <DetailRow label="Task ID" value={task.id} />
          </ModalSection>

          {task.notes && (
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Task notes
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {task.notes}
              </p>
            </div>
          )}
        </div>

        <div className="sticky bottom-0 border-t border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Close details
          </button>
        </div>
      </section>
    </div>
  );
}

function TaskAgendaCard({ task, onViewDetails }) {
  const pickup = normalizeType(task.type) === "PICKUP";
  const order = task.order || {};
  const accent = pickup
    ? "text-teal-700 dark:text-teal-400"
    : "text-violet-700 dark:text-violet-400";

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${accent} ${pickup ? "bg-teal-50 dark:bg-teal-900/30" : "bg-violet-50 dark:bg-violet-900/30"}`}
          >
            {pickup ? <Package size={19} /> : <Truck size={19} />}
          </div>
          <div className="min-w-0">
            <h3 className="break-all text-sm font-bold text-slate-900 dark:text-white">
              {order.orderNumber || "Order"}
            </h3>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <UserRound size={13} /> {getCustomerName(order.customer)}
            </p>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className={accent}>{pickup ? "Pickup" : "Delivery"}</span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                <Clock3 size={12} /> {formatTime(parseTaskDate(task))}
              </span>
            </p>
          </div>
        </div>
        <StatusBadge status={task.status} />
      </div>

      <div className="mt-4 flex items-start gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        <MapPin
          size={15}
          className="mt-0.5 shrink-0 text-teal-600 dark:text-teal-400"
        />
        <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {getAddressText(task.address || order.address)}
        </p>
      </div>
      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={() => onViewDetails(task)}
          className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 dark:border-slate-700 dark:text-slate-200 dark:hover:border-teal-800 dark:hover:bg-teal-900/20 dark:hover:text-teal-400"
        >
          View task details
        </button>
      </div>
    </article>
  );
}

export default function MySchedulePage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [view, setView] = useState("MONTH");
  const [selectedDate, setSelectedDate] = useState(() =>
    startOfDay(new Date()),
  );
  const [visibleMonth, setVisibleMonth] = useState(() =>
    startOfMonth(new Date()),
  );
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [periodFilter, setPeriodFilter] = useState("ALL");
  const [selectedTask, setSelectedTask] = useState(null);

  const fetchTasks = useCallback(async (showToast = false) => {
    try {
      if (showToast) setRefreshing(true);
      else setLoading(true);
      setError("");
      const response = await fulfillmentService.getMyTasks();
      setTasks(Array.isArray(response) ? response : []);
    } catch (requestError) {
      const message = requestError.message || "Unable to load your schedule.";
      setError(message);
      if (showToast) toast.error(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const scheduledTasks = useMemo(
    () =>
      tasks
        .map((task) => ({ ...task, _scheduledDate: parseTaskDate(task) }))
        .filter((task) => task._scheduledDate)
        .sort((a, b) => a._scheduledDate - b._scheduledDate),
    [tasks],
  );

  const filteredTasks = useMemo(() => {
    const today = startOfDay(new Date());
    return scheduledTasks.filter((task) => {
      const date = task._scheduledDate;
      const matchesType =
        typeFilter === "ALL" || normalizeType(task.type) === typeFilter;
      const matchesPeriod =
        periodFilter === "ALL" ||
        (periodFilter === "UPCOMING" && !isClosed(task) && date >= today) ||
        (periodFilter === "COMPLETED" &&
          normalizeStatus(task.status) === "COMPLETED") ||
        (periodFilter === "PAST" && date < today);
      return matchesType && matchesPeriod;
    });
  }, [scheduledTasks, typeFilter, periodFilter]);

  const statistics = useMemo(() => {
    const today = new Date();
    const open = scheduledTasks.filter((task) => !isClosed(task));
    return {
      total: scheduledTasks.length,
      today: open.filter((task) => sameDay(task._scheduledDate, today)).length,
      pickups: open.filter((task) => normalizeType(task.type) === "PICKUP")
        .length,
      deliveries: open.filter((task) => normalizeType(task.type) === "DELIVERY")
        .length,
    };
  }, [scheduledTasks]);

  const monthDays = useMemo(() => {
    const first = startOfWeek(startOfMonth(visibleMonth));
    return Array.from({ length: 42 }, (_, index) => addDays(first, index));
  }, [visibleMonth]);

  const weekDays = useMemo(() => {
    const first = startOfWeek(selectedDate);
    return Array.from({ length: 7 }, (_, index) => addDays(first, index));
  }, [selectedDate]);

  const selectedDayTasks = useMemo(
    () =>
      filteredTasks.filter((task) =>
        sameDay(task._scheduledDate, selectedDate),
      ),
    [filteredTasks, selectedDate],
  );

  const selectCalendarDate = (date) => {
    setSelectedDate(startOfDay(date));
    setVisibleMonth(startOfMonth(date));
  };

  const moveCalendar = (direction) => {
    selectCalendarDate(
      view === "MONTH"
        ? new Date(
            visibleMonth.getFullYear(),
            visibleMonth.getMonth() + direction,
            1,
          )
        : addDays(selectedDate, direction * 7),
    );
  };

  const goToToday = () => selectCalendarDate(new Date());

  const calendarHeading =
    view === "MONTH"
      ? formatDate(visibleMonth, { month: "long", year: "numeric" })
      : `${formatDate(weekDays[0], { day: "numeric", month: "short" })} – ${formatDate(weekDays[6], { day: "numeric", month: "short", year: "numeric" })}`;

  return (
    <DashboardLayout>
      <div className="space-y-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <CalendarDays
                size={23}
                className="text-teal-600 dark:text-teal-400"
              />
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                My Schedule
              </h1>
            </div>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              View your assigned pickup and delivery commitments by date.
            </p>
          </div>
          <button
            type="button"
            onClick={() => fetchTasks(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Unable to load your schedule</p>
              <p className="mt-1">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => fetchTasks()}
              className="shrink-0 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <SummaryCard
            title="Scheduled Tasks"
            value={loading ? 0 : statistics.total}
            description="Tasks with a scheduled date"
            icon={CalendarDays}
            color="bg-teal-50 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400"
          />
          <SummaryCard
            title="Due Today"
            value={loading ? 0 : statistics.today}
            description="Open tasks scheduled today"
            icon={Clock3}
            color="bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400"
          />
          <SummaryCard
            title="Open Pickups"
            value={loading ? 0 : statistics.pickups}
            description="Assigned pickup commitments"
            icon={Package}
            color="bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400"
          />
          <SummaryCard
            title="Open Deliveries"
            value={loading ? 0 : statistics.deliveries}
            description="Assigned delivery commitments"
            icon={Truck}
            color="bg-violet-50 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400"
          />
        </section>

        <ScheduleCalendar
          days={view === "MONTH" ? monthDays : weekDays}
          tasks={filteredTasks}
          view={view}
          setView={setView}
          heading={calendarHeading}
          visibleMonth={visibleMonth}
          selectedDate={selectedDate}
          loading={loading}
          typeFilter={typeFilter}
          setTypeFilter={setTypeFilter}
          periodFilter={periodFilter}
          setPeriodFilter={setPeriodFilter}
          onSelect={selectCalendarDate}
          onMove={moveCalendar}
          onToday={goToToday}
          onTaskClick={setSelectedTask}
        />

        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {sameDay(selectedDate, new Date())
                  ? "Today's Schedule"
                  : formatDate(selectedDate, {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                    })}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {selectedDayTasks.length}{" "}
                {selectedDayTasks.length === 1 ? "task" : "tasks"} scheduled for
                this date
              </p>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Earliest scheduled first
            </span>
          </div>

          {loading ? (
            <div className="grid gap-3 lg:grid-cols-2">
              {[1, 2].map((item) => (
                <div
                  key={item}
                  className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                />
              ))}
            </div>
          ) : selectedDayTasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
              <CalendarDays
                size={32}
                className="mx-auto text-slate-400 dark:text-slate-500"
              />
              <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                No tasks scheduled for this date
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
                Choose another date or adjust the task filters to view your
                assigned pickups and deliveries.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {selectedDayTasks.map((task) => (
                <TaskAgendaCard
                  key={task.id}
                  task={task}
                  onViewDetails={setSelectedTask}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <TaskDetailsModal
        task={selectedTask}
        onClose={() => setSelectedTask(null)}
      />
    </DashboardLayout>
  );
}
