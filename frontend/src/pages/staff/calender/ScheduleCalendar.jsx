import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Package, Truck } from "lucide-react";

const STATUS = {
  SCHEDULED: ["Scheduled", "bg-blue-500"],
  ASSIGNED: ["Assigned", "bg-amber-500"],
  IN_TRANSIT: ["In Transit", "bg-indigo-500"],
  COMPLETED: ["Completed", "bg-emerald-500"],
  FAILED: ["Failed", "bg-red-500"],
  CANCELLED: ["Cancelled", "bg-slate-400"],
};

const CONTROL =
  "rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus-visible:ring-2 focus-visible:ring-teal-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200";
const SEGMENTS = "flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800";

const sameDay = (a, b) => a.toDateString() === b.toDateString();
const dateKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fmt = (date, options) =>
  new Intl.DateTimeFormat("en", options).format(date);
const time = (date) => fmt(date, { hour: "numeric", minute: "2-digit" });
const isPickup = (task) => String(task.type).toUpperCase() === "PICKUP";
const statusOf = (task) =>
  STATUS[String(task.status).toUpperCase()] || ["Unknown", "bg-slate-400"];
const tone = (task) =>
  isPickup(task)
    ? "border-l-teal-500 bg-teal-50 text-teal-800 dark:bg-teal-950/40 dark:text-teal-300"
    : "border-l-violet-500 bg-violet-50 text-violet-800 dark:bg-violet-950/40 dark:text-violet-300";

function Segment({ options, value, onChange, label }) {
  return (
    <div role="group" aria-label={label} className={SEGMENTS}>
      {options.map(([id, text]) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
            value === id
              ? "bg-white text-teal-700 shadow-sm dark:bg-slate-950 dark:text-teal-400"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function Task({ task, full, onClick }) {
  const Icon = isPickup(task) ? Package : Truck;
  const [status, dot] = statusOf(task);
  const order = task.order?.orderNumber || "Order";

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onClick(task);
      }}
      title={`${isPickup(task) ? "Pickup" : "Delivery"} · ${order} · ${status}`}
      className={`flex min-w-0 items-center gap-1.5 rounded-md border-l-[3px] text-left font-bold transition hover:brightness-95 active:scale-95 ${tone(task)} ${
        full ? "px-3 py-2 text-xs" : "w-full px-1.5 py-1 text-[10px]"
      }`}
    >
      {full && <Icon size={14} className="shrink-0" />}
      <span className="truncate">
        {time(task._scheduledDate)}
        {full && ` · ${order}`}
      </span>
      <span className={`ml-auto h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
      {full && <span className="font-medium">{status}</span>}
    </button>
  );
}

export default function ScheduleCalendar({
  days,
  tasks,
  view,
  setView,
  heading,
  visibleMonth,
  selectedDate,
  loading,
  typeFilter,
  setTypeFilter,
  periodFilter,
  setPeriodFilter,
  onSelect,
  onMove,
  onToday,
  onTaskClick,
}) {
  const rootRef = useRef(null);
  const focusNext = useRef(false);
  const month = view === "MONTH";

  const inRange = (date) =>
    month
      ? date.getMonth() === visibleMonth.getMonth() &&
        date.getFullYear() === visibleMonth.getFullYear()
      : days.some((day) => sameDay(day, date));
  const total = tasks.filter((task) => inRange(task._scheduledDate)).length;

  useEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    rootRef.current
      ?.querySelector(`[data-date="${dateKey(selectedDate)}"]`)
      ?.focus();
  }, [selectedDate]);

  // Arrow keys move between days (month rows are 7 apart, week rows 1)
  const handleKeyDown = (event) => {
    if (!event.target.dataset.date) return;
    const row = month ? 7 : 1;
    const step = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -row,
      ArrowDown: row,
    }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + step);
    focusNext.current = true;
    onSelect(next);
  };

  const dayButton = (date) => ({
    type: "button",
    "data-date": dateKey(date),
    "aria-pressed": sameDay(date, selectedDate),
    "aria-label": fmt(date, { weekday: "long", day: "numeric", month: "long" }),
    tabIndex: sameDay(date, selectedDate) ? 0 : -1,
    onClick: (event) => {
      event.stopPropagation();
      onSelect(date);
    },
  });

  const numberStyle = (date) =>
    sameDay(date, selectedDate)
      ? "bg-teal-600 text-white"
      : sameDay(date, new Date())
        ? "bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-300"
        : "text-slate-700 dark:text-slate-300";

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      {/* Title and navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div>
          <h2
            aria-live="polite"
            className="text-lg font-extrabold text-slate-900 dark:text-white"
          >
            {heading}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {total} {total === 1 ? "task" : "tasks"} this{" "}
            {month ? "month" : "week"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segment
            label="Calendar view"
            value={view}
            onChange={setView}
            options={[
              ["MONTH", "Month"],
              ["WEEK", "Week"],
            ]}
          />
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous period"
              onClick={() => onMove(-1)}
              className={CONTROL}
            >
              <ChevronLeft size={16} />
            </button>
            <button type="button" onClick={onToday} className={CONTROL}>
              Today
            </button>
            <button
              type="button"
              aria-label="Next period"
              onClick={() => onMove(1)}
              className={CONTROL}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/40 sm:px-5">
        <Segment
          label="Task type"
          value={typeFilter}
          onChange={setTypeFilter}
          options={[
            ["ALL", "All"],
            ["PICKUP", "Pickups"],
            ["DELIVERY", "Deliveries"],
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Date filter"
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value)}
            className={CONTROL}
          >
            <option value="ALL">All dates</option>
            <option value="UPCOMING">Upcoming</option>
            <option value="COMPLETED">Completed</option>
            <option value="PAST">Past dates</option>
          </select>
          <input
            type="date"
            aria-label="Jump to date"
            value={dateKey(selectedDate)}
            onChange={(e) =>
              e.target.value && onSelect(new Date(`${e.target.value}T00:00`))
            }
            className={CONTROL}
          />
        </div>
      </div>

      <div ref={rootRef} onKeyDown={handleKeyDown} className="p-2 sm:p-4">
        {loading ? (
          <div className="h-[420px] animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
        ) : month ? (
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {days.slice(0, 7).map((day) => (
              <p
                key={day.getDay()}
                className="pb-1 text-center text-xs font-bold text-slate-400"
              >
                {fmt(day, { weekday: "short" })}
              </p>
            ))}
            {days.map((date) => {
              const list = tasks.filter((task) =>
                sameDay(task._scheduledDate, date),
              );
              return (
                <div
                  key={dateKey(date)}
                  onClick={() => onSelect(date)}
                  className={`min-h-16 min-w-0 cursor-pointer rounded-xl border p-1 transition hover:border-teal-300 hover:shadow-md sm:min-h-28 sm:p-1.5 ${
                    sameDay(date, selectedDate)
                      ? "border-teal-500 bg-teal-50/50 dark:bg-teal-950/20"
                      : "border-slate-100 dark:border-slate-800"
                  } ${inRange(date) ? "" : "opacity-40"}`}
                >
                  <button
                    {...dayButton(date)}
                    className={`mb-1 flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold focus-visible:ring-2 focus-visible:ring-teal-500 ${numberStyle(date)}`}
                  >
                    {date.getDate()}
                  </button>
                  <div className="flex flex-wrap gap-1 sm:hidden">
                    {list.slice(0, 4).map((task) => (
                      <span
                        key={task.id}
                        className={`h-1.5 w-1.5 rounded-full ${isPickup(task) ? "bg-teal-500" : "bg-violet-500"}`}
                      />
                    ))}
                  </div>
                  <div className="hidden space-y-1 sm:block">
                    {list.slice(0, 2).map((task) => (
                      <Task key={task.id} task={task} onClick={onTaskClick} />
                    ))}
                    {list.length > 2 && (
                      <p className="text-[10px] font-bold text-slate-500">
                        +{list.length - 2} more
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {days.map((date) => {
              const list = tasks.filter((task) =>
                sameDay(task._scheduledDate, date),
              );
              return (
                <div
                  key={dateKey(date)}
                  onClick={() => onSelect(date)}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl p-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                    sameDay(date, selectedDate)
                      ? "bg-teal-50/60 dark:bg-teal-950/20"
                      : ""
                  }`}
                >
                  <button
                    {...dayButton(date)}
                    className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl focus-visible:ring-2 focus-visible:ring-teal-500 ${numberStyle(date)}`}
                  >
                    <span className="text-[10px] font-semibold">
                      {fmt(date, { weekday: "short" })}
                    </span>
                    <span className="text-sm font-extrabold">
                      {date.getDate()}
                    </span>
                  </button>
                  <div className="flex min-h-12 min-w-0 flex-1 flex-wrap items-center gap-2">
                    {list.length ? (
                      list.map((task) => (
                        <Task
                          key={task.id}
                          task={task}
                          full
                          onClick={onTaskClick}
                        />
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">No tasks</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
