import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Minus,
  ShoppingBag,
  Shirt,
  WashingMachine,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Trash2,
} from "lucide-react";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { serviceCatalogService } from "../../services/serviceCatalogService";

const formatAmount = (amount) =>
  `PKR ${Number(amount || 0).toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatUnit = (unit) => {
  const units = {
    PER_KG: "per kg",
    PER_ITEM: "per item",
    PER_LOAD: "per load",
  };

  return (
    units[unit] ||
    String(unit || "")
      .replaceAll("_", " ")
      .toLowerCase()
  );
};

const getQuantityStep = (unit) => (unit === "PER_KG" ? 0.5 : 1);

function ServiceSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {[1, 2, 3, 4, 5, 6].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="h-12 w-12 rounded-xl bg-slate-200 dark:bg-slate-700" />
          <div className="mt-5 h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="mt-3 h-3 w-full rounded bg-slate-100 dark:bg-slate-800" />
          <div className="mt-2 h-3 w-2/3 rounded bg-slate-100 dark:bg-slate-800" />
          <div className="mt-6 h-10 rounded-lg bg-slate-100 dark:bg-slate-800" />
        </div>
      ))}
    </div>
  );
}

function ServiceCard({ service, selected, onAdd, onRemove, onQuantityChange }) {
  const quantity = selected?.quantity || 0;
  const step = getQuantityStep(service.unit);
  const lineTotal = quantity * Number(service.pricePerUnit || 0);

  const changeQuantity = (amount) => {
    const nextQuantity = Math.max(0, quantity + amount);

    if (nextQuantity === 0) {
      onRemove(service.id);
    } else {
      onQuantityChange(service, nextQuantity);
    }
  };

  return (
    <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-800">
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
          {service.imageUrl ? (
            <img
              src={service.imageUrl}
              alt={service.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <Shirt size={23} />
          )}
        </div>

        {quantity > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
            <CheckCircle2 size={13} />
            Added
          </span>
        )}
      </div>

      <div className="mt-5 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-400">
          {service.category?.name || "Laundry service"}
        </p>

        <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
          {service.name}
        </h3>

        <p className="mt-2 min-h-10 text-sm leading-5 text-slate-500 dark:text-slate-400">
          {service.description || "Professional laundry care for your clothes."}
        </p>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-lg font-extrabold text-slate-900 dark:text-white">
              {formatAmount(service.pricePerUnit)}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {formatUnit(service.unit)}
            </p>
          </div>

          {quantity === 0 ? (
            <button
              type="button"
              onClick={() => onAdd(service)}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700"
            >
              <Plus size={16} />
              Add
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 p-1 dark:border-slate-700">
              <button
                type="button"
                onClick={() => changeQuantity(-step)}
                aria-label={`Decrease ${service.name} quantity`}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Minus size={15} />
              </button>

              <input
                type="number"
                min={step}
                step={step}
                value={quantity}
                aria-label={`${service.name} quantity`}
                onChange={(event) =>
                  onQuantityChange(service, event.target.value)
                }
                className="w-14 bg-transparent text-center text-sm font-bold text-slate-900 outline-none dark:text-white"
              />

              <button
                type="button"
                onClick={() => changeQuantity(step)}
                aria-label={`Increase ${service.name} quantity`}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700 transition hover:bg-teal-100 dark:bg-teal-900/40 dark:text-teal-400 dark:hover:bg-teal-900"
              >
                <Plus size={15} />
              </button>
            </div>
          )}
        </div>

        {quantity > 0 && (
          <div className="mt-4 flex items-center justify-between rounded-lg bg-teal-50 px-3 py-2 dark:bg-teal-900/20">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              {quantity} {formatUnit(service.unit).replace("per ", "")}
            </span>
            <span className="text-sm font-bold text-teal-800 dark:text-teal-400">
              {formatAmount(lineTotal)}
            </span>
          </div>
        )}
      </div>
    </article>
  );
}

export default function CreateOrderPage() {
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [selectedItems, setSelectedItems] = useState({});
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchCatalog = async () => {
    try {
      setLoading(true);
      setError("");

      const [categoryData, serviceData] = await Promise.all([
        serviceCatalogService.getCategories(),
        serviceCatalogService.getServices(),
      ]);

      setCategories(Array.isArray(categoryData) ? categoryData : []);
      setServices(Array.isArray(serviceData) ? serviceData : []);
    } catch (requestError) {
      setError(
        requestError.message ||
          "Unable to load laundry services. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
  }, []);

  const filteredServices = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return services.filter((service) => {
      const matchesCategory =
        selectedCategory === "ALL" || service.categoryId === selectedCategory;

      const matchesSearch =
        !normalizedSearch ||
        `${service.name} ${service.description || ""} ${
          service.category?.name || ""
        }`
          .toLowerCase()
          .includes(normalizedSearch);

      return matchesCategory && matchesSearch;
    });
  }, [services, selectedCategory, search]);

  const selectedServices = useMemo(
    () => Object.values(selectedItems),
    [selectedItems],
  );

  const subtotal = selectedServices.reduce(
    (total, item) => total + item.quantity * Number(item.pricePerUnit || 0),
    0,
  );

  const totalQuantity = selectedServices.reduce(
    (total, item) => total + item.quantity,
    0,
  );

  const addService = (service) => {
    setSelectedItems((current) => ({
      ...current,
      [service.id]: {
        ...service,
        quantity: 1,
      },
    }));
  };

  const removeService = (serviceId) => {
    setSelectedItems((current) => {
      const updated = { ...current };
      delete updated[serviceId];
      return updated;
    });
  };

  const updateQuantity = (service, value) => {
    if (value === "") return;

    const quantity = Number(value);
    const step = getQuantityStep(service.unit);

    if (!Number.isFinite(quantity) || quantity <= 0) {
      removeService(service.id);
      return;
    }

    const adjustedQuantity = Math.max(step, Math.round(quantity / step) * step);

    setSelectedItems((current) => ({
      ...current,
      [service.id]: {
        ...service,
        quantity: adjustedQuantity,
      },
    }));
  };

  const clearSelection = () => {
    setSelectedItems({});
  };

  return (
    <DashboardLayout>
      <div className="space-y-7">
        <section>
          <div className="flex items-center gap-2 text-sm font-semibold text-teal-700 dark:text-teal-400">
            <ShoppingBag size={17} />
            Customer Workspace
          </div>

          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Create New Order
          </h1>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Choose the laundry services you need and adjust their quantities.
          </p>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Available Services
            </p>
            <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              {loading ? "—" : services.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Selected Services
            </p>
            <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              {selectedServices.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Estimated Subtotal
            </p>
            <p className="mt-2 text-2xl font-extrabold text-teal-700 dark:text-teal-400">
              {formatAmount(subtotal)}
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search
                size={18}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search laundry services..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500"
              />
            </div>

            <button
              type="button"
              onClick={fetchCatalog}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:text-teal-700 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:border-teal-700 dark:hover:text-teal-400"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory("ALL")}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                selectedCategory === "ALL"
                  ? "bg-teal-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
            >
              All Services
            </button>

            {categories.map((category) => (
              <button
                type="button"
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  selectedCategory === category.id
                    ? "bg-teal-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>
        </section>

        {error && (
          <div className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 shrink-0 text-red-600 dark:text-red-400" />
              <div>
                <p className="text-sm font-bold text-red-800 dark:text-red-300">
                  Unable to load services
                </p>
                <p className="mt-1 text-sm text-red-700 dark:text-red-400">
                  {error}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={fetchCatalog}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <ServiceSkeleton />
        ) : error ? null : filteredServices.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
            <WashingMachine size={34} className="mx-auto text-slate-400" />
            <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
              No services found
            </h3>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Try another search or choose a different category.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredServices.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                selected={selectedItems[service.id]}
                onAdd={addService}
                onRemove={removeService}
                onQuantityChange={updateQuantity}
              />
            ))}
          </div>
        )}

        <section className="rounded-2xl border border-teal-200 bg-teal-50 p-5 dark:border-teal-900/60 dark:bg-teal-950/20 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <ShoppingBag
                  size={19}
                  className="text-teal-700 dark:text-teal-400"
                />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Your Selection
                </h2>
              </div>

              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {selectedServices.length
                  ? `${selectedServices.length} service(s) selected · ${totalQuantity} total quantity`
                  : "Add at least one service to begin your order."}
              </p>
            </div>

            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <p className="text-xl font-extrabold text-teal-800 dark:text-teal-400">
                {formatAmount(subtotal)}
              </p>

              {selectedServices.length > 0 && (
                <button
                  type="button"
                  onClick={clearSelection}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  <Trash2 size={14} />
                  Clear
                </button>
              )}
            </div>
          </div>

          {selectedServices.length > 0 && (
            <div className="mt-4 space-y-3 border-t border-teal-200 pt-4 dark:border-teal-900/60">
              {selectedServices.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.quantity} × {formatAmount(item.pricePerUnit)}{" "}
                      {formatUnit(item.unit)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {formatAmount(item.quantity * Number(item.pricePerUnit))}
                    </span>

                    <button
                      type="button"
                      onClick={() => removeService(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}

              <div className="flex items-center justify-between border-t border-teal-200 pt-3 dark:border-teal-900/60">
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  Estimated Subtotal
                </span>
                <span className="text-lg font-extrabold text-teal-800 dark:text-teal-400">
                  {formatAmount(subtotal)}
                </span>
              </div>
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
