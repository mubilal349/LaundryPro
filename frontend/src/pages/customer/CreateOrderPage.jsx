import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  ShoppingBag,
  WashingMachine,
  AlertCircle,
  RefreshCw,
  Trash2,
  ArrowLeft,
  ArrowRight,
  MapPin,
  Phone,
  CalendarDays,
  Clock,
  UserRound,
  Plus,
  CheckCircle2,
  Package,
  Receipt,
  Home,
  LoaderCircle,
  ClipboardList,
  X,
} from "lucide-react";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { serviceCatalogService } from "../../services/serviceCatalogService";
import { customerService } from "../../services/customerService";
import { orderService } from "../../services/orderService";

import ServiceCard, {
  formatAmount,
  formatUnit,
  getQuantityStep,
} from "../../components/customer/ServiceCard";

const getTomorrowDateTime = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(10, 0, 0, 0);

  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

const getMinimumDateTime = () => {
  const date = new Date(Date.now() + 60 * 60 * 1000);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

const initialAddress = {
  label: "Home",
  recipientName: "",
  phone: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  postalCode: "",
};

function ServiceSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {[1, 2, 3, 4, 5, 6].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="aspect-[4/3] rounded-xl bg-slate-200 dark:bg-slate-700" />
          <div className="mt-5 h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="mt-3 h-3 w-full rounded bg-slate-100 dark:bg-slate-800" />
          <div className="mt-2 h-3 w-2/3 rounded bg-slate-100 dark:bg-slate-800" />
        </div>
      ))}
    </div>
  );
}

function Field({ label, icon: Icon, children, required = false }) {
  return (
    <label className="block min-w-0">
      <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
        {Icon && (
          <Icon size={15} className="text-teal-600 dark:text-teal-400" />
        )}
        {label}
        {required && <span className="text-red-500">*</span>}
      </span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500";

function SectionHeading({ icon: Icon, title, description }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
        <Icon size={19} />
      </div>
      <div>
        <h3 className="font-bold text-slate-900 dark:text-white">{title}</h3>
        {description && (
          <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

function OrderSummary({ items, subtotal }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-2">
        <Receipt size={19} className="text-teal-600 dark:text-teal-400" />
        <h3 className="font-bold text-slate-900 dark:text-white">
          Order Summary
        </h3>
      </div>

      <div className="mt-4 space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-start justify-between gap-3 text-sm"
          >
            <div className="min-w-0">
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                {item.name}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {item.quantity} × {formatAmount(item.pricePerUnit)}{" "}
                {formatUnit(item.unit)}
              </p>
            </div>
            <span className="shrink-0 font-bold text-slate-900 dark:text-white">
              {formatAmount(item.quantity * Number(item.pricePerUnit || 0))}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-5 space-y-3 border-t border-slate-200 pt-4 dark:border-slate-700">
        <div className="flex justify-between text-sm text-slate-500 dark:text-slate-400">
          <span>Subtotal</span>
          <span>{formatAmount(subtotal)}</span>
        </div>
        <div className="flex justify-between text-sm text-slate-500 dark:text-slate-400">
          <span>Tax</span>
          <span>{formatAmount(0)}</span>
        </div>
        <div className="flex justify-between text-sm text-slate-500 dark:text-slate-400">
          <span>Discount</span>
          <span>{formatAmount(0)}</span>
        </div>
        <div className="flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-700">
          <span className="font-bold text-slate-900 dark:text-white">
            Estimated Total
          </span>
          <span className="text-xl font-extrabold text-teal-700 dark:text-teal-400">
            {formatAmount(subtotal)}
          </span>
        </div>
      </div>

      <p className="mt-4 text-xs leading-5 text-slate-500 dark:text-slate-400">
        Final pricing is calculated and confirmed by the server when your order
        is placed.
      </p>
    </div>
  );
}

function SuccessScreen({ order, onViewOrders, onCreateAnother }) {
  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-10">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
        <CheckCircle2 size={42} />
      </div>

      <p className="mt-6 text-sm font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
        Order successfully placed
      </p>

      <h1 className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
        Thank you!
      </h1>

      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
        Your laundry order has been saved. You can now follow its status and
        pickup schedule from your orders dashboard.
      </p>

      <div className="mt-7 rounded-2xl border border-teal-200 bg-teal-50 p-5 dark:border-teal-900/60 dark:bg-teal-950/20">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
          Your Order Number
        </p>
        <p className="mt-2 break-all text-xl font-extrabold text-slate-900 dark:text-white">
          {order.orderNumber || order.id}
        </p>
        <div className="mt-4 flex items-center justify-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-400">
          <Clock size={16} />
          {String(order.status || "PENDING").replaceAll("_", " ")}
        </div>
        <p className="mt-3 text-2xl font-extrabold text-teal-700 dark:text-teal-400">
          {formatAmount(order.total)}
        </p>
      </div>

      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={onViewOrders}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 font-bold text-white transition hover:bg-teal-700"
        >
          <Package size={18} />
          View My Orders
        </button>

        <button
          type="button"
          onClick={onCreateAnother}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Plus size={18} />
          Create Another Order
        </button>
      </div>
    </div>
  );
}

export default function CreateOrderPage() {
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [selectedItems, setSelectedItems] = useState({});
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [addressLoading, setAddressLoading] = useState(false);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [newAddress, setNewAddress] = useState(initialAddress);

  const [pickupDateTime, setPickupDateTime] = useState(getTomorrowDateTime);
  const [customerNotes, setCustomerNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [createdOrder, setCreatedOrder] = useState(null);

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

  const openCheckout = async () => {
    if (!selectedServices.length) {
      setCheckoutError("Please select at least one service.");
      return;
    }

    setCheckoutError("");
    setCheckoutOpen(true);
    setAddressLoading(true);

    try {
      const result = await customerService.getMyAddresses();
      const savedAddresses = Array.isArray(result) ? result : [];

      setAddresses(savedAddresses);

      const defaultAddress =
        savedAddresses.find((address) => address.isDefault) ||
        savedAddresses[0];

      if (defaultAddress) {
        setSelectedAddressId(defaultAddress.id);
        setUseNewAddress(false);
        setNewAddress(initialAddress);
      } else {
        setSelectedAddressId("");
        setUseNewAddress(true);
      }
    } catch (requestError) {
      setCheckoutError(
        requestError.message ||
          "Unable to load your saved addresses. Please try again.",
      );
      setUseNewAddress(true);
    } finally {
      setAddressLoading(false);
    }

    document
      .getElementById("checkout-section")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const updateNewAddress = (field, value) => {
    setNewAddress((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const validateCheckout = () => {
    if (!pickupDateTime) {
      return "Please select a pickup date and time.";
    }

    if (new Date(pickupDateTime).getTime() <= Date.now()) {
      return "Pickup date and time must be in the future.";
    }

    if (useNewAddress) {
      const requiredFields = [
        ["recipientName", "recipient name"],
        ["phone", "contact number"],
        ["addressLine1", "street address"],
        ["city", "city"],
      ];

      for (const [field, label] of requiredFields) {
        if (!String(newAddress[field] || "").trim()) {
          return `Please enter your ${label}.`;
        }
      }
    } else if (!selectedAddressId) {
      return "Please select a pickup address or add a new one.";
    }

    if (!selectedServices.length) {
      return "Your order has no selected services.";
    }

    return "";
  };

  const handlePlaceOrder = async (event) => {
    event.preventDefault();
    setCheckoutError("");

    const validationError = validateCheckout();

    if (validationError) {
      setCheckoutError(validationError);
      return;
    }

    try {
      setSubmitting(true);

      let addressId = selectedAddressId;

      if (useNewAddress) {
        const savedAddress = await customerService.createAddress({
          label: newAddress.label.trim(),
          recipientName: newAddress.recipientName.trim(),
          phone: newAddress.phone.trim(),
          addressLine1: newAddress.addressLine1.trim(),
          addressLine2: newAddress.addressLine2.trim() || null,
          city: newAddress.city.trim(),
          state: newAddress.state.trim() || null,
          postalCode: newAddress.postalCode.trim() || null,
          instructions: customerNotes.trim() || null,
          isDefault: addresses.length === 0,
        });

        if (!savedAddress?.id) {
          throw new Error("Your address could not be saved. Please try again.");
        }

        addressId = savedAddress.id;
      }

      const orderPayload = {
        addressId,
        items: selectedServices.map((item) => ({
          serviceId: item.id,
          quantity: item.quantity,
        })),
        scheduledPickupAt: new Date(pickupDateTime).toISOString(),
        customerNotes: customerNotes.trim() || undefined,
      };

      const order = await orderService.createOrder(orderPayload);

      if (!order) {
        throw new Error(
          "The server did not return the saved order. Please check My Orders before trying again.",
        );
      }

      setCreatedOrder(order);
      setSelectedItems({});
      setCheckoutOpen(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (requestError) {
      setCheckoutError(
        requestError.message || "Unable to place your order. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetForAnotherOrder = () => {
    setCreatedOrder(null);
    setCheckoutOpen(false);
    setCheckoutError("");
    setPickupDateTime(getTomorrowDateTime());
    setCustomerNotes("");
    setSelectedItems({});
    setNewAddress(initialAddress);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (createdOrder) {
    return (
      <DashboardLayout>
        <div className="space-y-7">
          <SuccessScreen
            order={createdOrder}
            onViewOrders={() => navigate("/orders")}
            onCreateAnother={resetForAnotherOrder}
          />
        </div>
      </DashboardLayout>
    );
  }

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
            Choose your laundry services, adjust quantities, and schedule your
            pickup.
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

        {!checkoutOpen && (
          <>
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
                    className={`${inputClass} pl-11`}
                  />
                </div>

                <button
                  type="button"
                  onClick={fetchCatalog}
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:text-teal-700 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:border-teal-700 dark:hover:text-teal-400"
                >
                  <RefreshCw
                    size={16}
                    className={loading ? "animate-spin" : ""}
                  />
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

            <section
              id="order-selection"
              className="rounded-2xl border border-teal-200 bg-teal-50 p-5 dark:border-teal-900/60 dark:bg-teal-950/20 sm:p-6"
            >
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
                          {formatAmount(
                            item.quantity * Number(item.pricePerUnit || 0),
                          )}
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

                  <button
                    type="button"
                    onClick={openCheckout}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-700 active:scale-[0.99]"
                  >
                    Continue to Checkout
                    <ArrowRight size={18} />
                  </button>
                </div>
              )}
            </section>
          </>
        )}

        {checkoutOpen && (
          <section id="checkout-section" className="scroll-mt-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-teal-700 dark:text-teal-400">
                  Checkout
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                  Complete Your Order
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Enter your pickup details and review your order before placing
                  it.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setCheckoutOpen(false);
                  setCheckoutError("");
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ArrowLeft size={16} />
                Back to Services
              </button>
            </div>

            {checkoutError && (
              <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
                <AlertCircle
                  size={19}
                  className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
                />
                <p className="text-sm text-red-700 dark:text-red-400">
                  {checkoutError}
                </p>
                <button
                  type="button"
                  onClick={() => setCheckoutError("")}
                  aria-label="Dismiss error"
                  className="ml-auto text-red-500"
                >
                  <X size={17} />
                </button>
              </div>
            )}

            {addressLoading ? (
              <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-12 text-sm font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                <LoaderCircle size={20} className="animate-spin" />
                Loading your saved addresses...
              </div>
            ) : (
              <form onSubmit={handlePlaceOrder}>
                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
                  <div className="space-y-6">
                    <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                      <SectionHeading
                        icon={MapPin}
                        title="Pickup Address"
                        description="Where should our team collect your laundry?"
                      />

                      {addresses.length > 0 && (
                        <div className="mt-5 space-y-3">
                          {addresses.map((address) => (
                            <button
                              type="button"
                              key={address.id}
                              onClick={() => {
                                setSelectedAddressId(address.id);
                                setUseNewAddress(false);
                                setCheckoutError("");
                              }}
                              className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition ${
                                !useNewAddress &&
                                selectedAddressId === address.id
                                  ? "border-teal-500 bg-teal-50 ring-2 ring-teal-500/10 dark:bg-teal-950/20"
                                  : "border-slate-200 hover:border-teal-300 dark:border-slate-700 dark:hover:border-teal-700"
                              }`}
                            >
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                <Home size={18} />
                              </span>

                              <span className="min-w-0 flex-1">
                                <span className="flex flex-wrap items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                                  {address.label || "Saved Address"}
                                  {address.isDefault && (
                                    <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-700 dark:bg-teal-900/50 dark:text-teal-300">
                                      DEFAULT
                                    </span>
                                  )}
                                </span>
                                <span className="mt-1 block text-sm text-slate-600 dark:text-slate-300">
                                  {address.recipientName}
                                </span>
                                <span className="mt-1 block break-words text-xs leading-5 text-slate-500 dark:text-slate-400">
                                  {[
                                    address.addressLine1,
                                    address.addressLine2,
                                    address.city,
                                    address.state,
                                    address.postalCode,
                                  ]
                                    .filter(Boolean)
                                    .join(", ")}
                                </span>
                                <span className="mt-2 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                                  <Phone size={12} className="mr-1 inline" />
                                  {address.phone}
                                </span>
                              </span>

                              <span
                                className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                                  !useNewAddress &&
                                  selectedAddressId === address.id
                                    ? "border-teal-600 bg-teal-600 text-white"
                                    : "border-slate-300 dark:border-slate-600"
                                }`}
                              >
                                {!useNewAddress &&
                                  selectedAddressId === address.id && (
                                    <CheckCircle2 size={14} />
                                  )}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setUseNewAddress(true);
                          setSelectedAddressId("");
                          setCheckoutError("");
                        }}
                        className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-3 text-sm font-semibold transition ${
                          useNewAddress
                            ? "border-teal-500 bg-teal-50 text-teal-700 dark:bg-teal-950/20 dark:text-teal-400"
                            : "border-slate-300 text-slate-600 hover:border-teal-400 hover:text-teal-700 dark:border-slate-700 dark:text-slate-300 dark:hover:text-teal-400"
                        }`}
                      >
                        <Plus size={17} />
                        Add a New Pickup Address
                      </button>

                      {useNewAddress && (
                        <div className="mt-5 space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800">
                          <div>
                            <h4 className="font-bold text-slate-900 dark:text-white">
                              New Address Details
                            </h4>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                              This address will be saved to your account.
                            </p>
                          </div>

                          <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Address Label" icon={Home} required>
                              <select
                                required
                                value={newAddress.label}
                                onChange={(event) =>
                                  updateNewAddress("label", event.target.value)
                                }
                                className={inputClass}
                              >
                                <option value="Home">Home</option>
                                <option value="Office">Office</option>
                                <option value="Other">Other</option>
                              </select>
                            </Field>

                            <Field
                              label="Recipient Name"
                              icon={UserRound}
                              required
                            >
                              <input
                                required
                                maxLength={255}
                                value={newAddress.recipientName}
                                onChange={(event) =>
                                  updateNewAddress(
                                    "recipientName",
                                    event.target.value,
                                  )
                                }
                                placeholder="Full name"
                                className={inputClass}
                              />
                            </Field>

                            <Field label="Contact Number" icon={Phone} required>
                              <input
                                required
                                type="tel"
                                maxLength={255}
                                value={newAddress.phone}
                                onChange={(event) =>
                                  updateNewAddress("phone", event.target.value)
                                }
                                placeholder="03XX XXXXXXX"
                                className={inputClass}
                              />
                            </Field>

                            <Field label="City" icon={MapPin} required>
                              <input
                                required
                                maxLength={255}
                                value={newAddress.city}
                                onChange={(event) =>
                                  updateNewAddress("city", event.target.value)
                                }
                                placeholder="Your city"
                                className={inputClass}
                              />
                            </Field>
                          </div>

                          <Field label="Street Address" required>
                            <input
                              required
                              maxLength={255}
                              value={newAddress.addressLine1}
                              onChange={(event) =>
                                updateNewAddress(
                                  "addressLine1",
                                  event.target.value,
                                )
                              }
                              placeholder="House number, street, area"
                              className={inputClass}
                            />
                          </Field>

                          <Field label="Apartment / Building / Area">
                            <input
                              value={newAddress.addressLine2}
                              onChange={(event) =>
                                updateNewAddress(
                                  "addressLine2",
                                  event.target.value,
                                )
                              }
                              placeholder="Optional address details"
                              className={inputClass}
                            />
                          </Field>

                          <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="State / Province">
                              <input
                                value={newAddress.state}
                                onChange={(event) =>
                                  updateNewAddress("state", event.target.value)
                                }
                                placeholder="Optional"
                                className={inputClass}
                              />
                            </Field>
                            <Field label="Postal Code">
                              <input
                                value={newAddress.postalCode}
                                onChange={(event) =>
                                  updateNewAddress(
                                    "postalCode",
                                    event.target.value,
                                  )
                                }
                                placeholder="Optional"
                                className={inputClass}
                              />
                            </Field>
                          </div>
                        </div>
                      )}

                      {!useNewAddress && selectedAddressId && (
                        <div className="mt-4 flex items-start gap-2 rounded-xl bg-teal-50 p-3 text-xs leading-5 text-teal-800 dark:bg-teal-950/30 dark:text-teal-300">
                          <Phone size={15} className="mt-0.5 shrink-0" />
                          Your saved address contact number will be used for
                          pickup coordination.
                        </div>
                      )}
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                      <SectionHeading
                        icon={CalendarDays}
                        title="Pickup Schedule"
                        description="Choose when you would like our team to collect your laundry."
                      />

                      <div className="mt-5">
                        <Field
                          label="Pickup Date and Time"
                          icon={Clock}
                          required
                        >
                          <input
                            type="datetime-local"
                            required
                            min={getMinimumDateTime()}
                            value={pickupDateTime}
                            onChange={(event) =>
                              setPickupDateTime(event.target.value)
                            }
                            className={inputClass}
                          />
                        </Field>
                      </div>

                      <div className="mt-4 flex items-start gap-2 rounded-xl bg-blue-50 p-3 text-xs leading-5 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300">
                        <Clock size={15} className="mt-0.5 shrink-0" />
                        This is your requested pickup time. The team will
                        coordinate with you if any schedule adjustment is
                        required.
                      </div>
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                      <SectionHeading
                        icon={ClipboardList}
                        title="Pickup Instructions"
                        description="Share any useful details for our pickup team."
                      />

                      <div className="mt-5">
                        <Field label="Additional Instructions">
                          <textarea
                            rows={4}
                            maxLength={1000}
                            value={customerNotes}
                            onChange={(event) =>
                              setCustomerNotes(event.target.value)
                            }
                            placeholder="For example: Please call before arriving, use the side entrance, or other special instructions..."
                            className={`${inputClass} resize-y`}
                          />
                          <span className="mt-1 block text-right text-xs text-slate-400">
                            {customerNotes.length}/1000
                          </span>
                        </Field>
                      </div>
                    </section>
                  </div>

                  <aside className="space-y-5 lg:sticky lg:top-6">
                    <OrderSummary
                      items={selectedServices}
                      subtotal={subtotal}
                    />

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                      <div className="flex items-center gap-2">
                        <Package
                          size={18}
                          className="text-teal-600 dark:text-teal-400"
                        />
                        <h3 className="font-bold text-slate-900 dark:text-white">
                          Before You Place Your Order
                        </h3>
                      </div>

                      <ul className="mt-4 space-y-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
                        <li className="flex gap-2">
                          <CheckCircle2
                            size={15}
                            className="mt-0.5 shrink-0 text-emerald-500"
                          />
                          Your selected services will be saved in your order.
                        </li>
                        <li className="flex gap-2">
                          <CheckCircle2
                            size={15}
                            className="mt-0.5 shrink-0 text-emerald-500"
                          />
                          Your pickup address and contact information will be
                          attached to the order.
                        </li>
                        <li className="flex gap-2">
                          <CheckCircle2
                            size={15}
                            className="mt-0.5 shrink-0 text-emerald-500"
                          />
                          You can track the order from My Orders.
                        </li>
                      </ul>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || addressLoading}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-4 text-sm font-extrabold text-white shadow-lg shadow-teal-600/10 transition hover:bg-teal-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <LoaderCircle size={19} className="animate-spin" />
                          Placing Your Order...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={19} />
                          Place Order · {formatAmount(subtotal)}
                        </>
                      )}
                    </button>

                    <p className="text-center text-xs leading-5 text-slate-400">
                      By placing this order, you confirm your selected services
                      and pickup details.
                    </p>
                  </aside>
                </div>
              </form>
            )}
          </section>
        )}
      </div>
    </DashboardLayout>
  );
}
