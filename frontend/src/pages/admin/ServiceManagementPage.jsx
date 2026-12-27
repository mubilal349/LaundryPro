import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  CirclePlus,
  Edit3,
  Layers3,
  LoaderCircle,
  Package,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  Tag,
  Trash2,
  X,
} from "lucide-react";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { serviceCatalogService } from "../../services/serviceCatalogService";

const EMPTY_CATEGORY = {
  name: "",
  description: "",
  imageUrl: "",
  isActive: true,
};

const EMPTY_SERVICE = {
  categoryId: "",
  name: "",
  description: "",
  imageUrl: "",
  pricePerUnit: "",
  unit: "PER_KG",
  estimatedHours: 24,
  isActive: true,
};

const UNIT_OPTIONS = [
  { value: "PER_KG", label: "Per kilogram (KG)" },
  { value: "PER_ITEM", label: "Per item" },
  { value: "PER_LOAD", label: "Per load" },
];

function formatPrice(value) {
  return `PKR ${Number(value || 0).toLocaleString("en-PK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function formatUnit(unit) {
  return (
    UNIT_OPTIONS.find((option) => option.value === unit)?.label ||
    unit ||
    "Not specified"
  );
}

function Field({ label, children, required = false }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500";

function StatusBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
        active
          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-emerald-500" : "bg-slate-400"
        }`}
      />
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function CategoryImage({ category }) {
  const [imageFailed, setImageFailed] = useState(false);

  const imageUrl = category.imageUrl?.trim();

  if (!imageUrl || imageFailed) {
    return (
      <div className="flex h-36 w-full items-center justify-center rounded-xl bg-gradient-to-br from-teal-50 to-cyan-100 text-teal-700 dark:from-teal-900/30 dark:to-cyan-900/30 dark:text-teal-400">
        <Layers3 size={36} />
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={category.name}
      onError={() => setImageFailed(true)}
      className="h-36 w-full rounded-xl object-cover"
      loading="lazy"
    />
  );
}

function ServiceImage({ service }) {
  const [imageFailed, setImageFailed] = useState(false);

  const imageUrl =
    service.imageUrl?.trim() || service.category?.imageUrl?.trim();

  if (!imageUrl || imageFailed) {
    return (
      <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-50 to-cyan-100 text-teal-700 dark:from-teal-900/30 dark:to-cyan-900/30 dark:text-teal-400">
        <Package size={28} />
      </div>
    );
  }

  return (
    <div className="flex h-20 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
      <img
        src={imageUrl}
        alt={service.name}
        onError={() => setImageFailed(true)}
        className="h-full w-full object-contain"
        loading="lazy"
      />
    </div>
  );
}

function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
        <Icon size={25} />
      </div>

      <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
        {title}
      </h3>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
        {description}
      </p>

      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

function ManagementModal({ type, item, categories, onClose, onSave, saving }) {
  const isCategory = type === "category";
  const isEditing = Boolean(item);

  const [form, setForm] = useState(() => {
    if (isCategory) {
      return item
        ? {
            name: item.name || "",
            description: item.description || "",
            imageUrl: item.imageUrl || "",
            isActive: item.isActive ?? true,
          }
        : { ...EMPTY_CATEGORY };
    }

    return item
      ? {
          categoryId: item.categoryId || item.category?.id || "",
          name: item.name || "",
          description: item.description || "",
          imageUrl: item.imageUrl || "",
          pricePerUnit: String(item.pricePerUnit ?? ""),
          unit: item.unit || "PER_KG",
          estimatedHours: item.estimatedHours ?? 24,
          isActive: item.isActive ?? true,
        }
      : {
          ...EMPTY_SERVICE,
          categoryId:
            categories.find((category) => category.isActive)?.id || "",
        };
  });

  const [imageFailed, setImageFailed] = useState(false);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));

    if (field === "imageUrl") {
      setImageFailed(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSave(form);
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="management-modal-title"
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              Service Catalog
            </p>

            <h2
              id="management-modal-title"
              className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white"
            >
              {isEditing ? "Edit" : "Add"} {isCategory ? "Category" : "Service"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close dialog"
            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">
          {!isCategory && (
            <Field label="Category" required>
              <select
                required
                value={form.categoryId}
                onChange={(event) =>
                  updateField("categoryId", event.target.value)
                }
                className={inputClass}
              >
                <option value="">Select a category</option>

                {categories
                  .filter(
                    (category) =>
                      category.isActive || category.id === form.categoryId,
                  )
                  .map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
              </select>
            </Field>
          )}

          <Field label={isCategory ? "Category name" : "Service name"} required>
            <input
              required
              maxLength={150}
              value={form.name}
              onChange={(event) => updateField("name", event.target.value)}
              placeholder={
                isCategory ? "e.g. Dry Cleaning" : "e.g. Suit Cleaning"
              }
              className={inputClass}
            />
          </Field>

          <Field label="Description">
            <textarea
              rows={3}
              maxLength={1000}
              value={form.description}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
              placeholder="Add a short description..."
              className={`${inputClass} resize-y`}
            />
          </Field>

          <Field label="Image URL">
            <input
              type="url"
              value={form.imageUrl}
              onChange={(event) => updateField("imageUrl", event.target.value)}
              placeholder="https://example.com/image.jpg"
              className={inputClass}
            />

            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Enter a direct HTTPS image URL to display an image.
            </p>
          </Field>

          {isCategory && (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Image Preview
              </p>

              {form.imageUrl.trim() && !imageFailed ? (
                <img
                  src={form.imageUrl}
                  alt="Category preview"
                  onError={() => setImageFailed(true)}
                  onLoad={() => setImageFailed(false)}
                  className="h-40 w-full rounded-xl border border-slate-200 object-cover dark:border-slate-700"
                />
              ) : (
                <div className="flex h-40 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-slate-800">
                  <Layers3 size={30} />
                  <span className="text-xs">
                    {imageFailed
                      ? "Unable to load this image"
                      : "Image preview will appear here"}
                  </span>
                </div>
              )}
            </div>
          )}

          {!isCategory && (
            <>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Price (PKR)" required>
                  <input
                    required
                    type="number"
                    min="0.01"
                    max="99999999"
                    step="0.01"
                    value={form.pricePerUnit}
                    onChange={(event) =>
                      updateField("pricePerUnit", event.target.value)
                    }
                    placeholder="e.g. 250"
                    className={inputClass}
                  />
                </Field>

                <Field label="Pricing unit" required>
                  <select
                    required
                    value={form.unit}
                    onChange={(event) =>
                      updateField("unit", event.target.value)
                    }
                    className={inputClass}
                  >
                    {UNIT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <Field label="Estimated completion (hours)" required>
                <input
                  required
                  type="number"
                  min="1"
                  max="8760"
                  step="1"
                  value={form.estimatedHours}
                  onChange={(event) =>
                    updateField("estimatedHours", event.target.value)
                  }
                  className={inputClass}
                />
              </Field>
            </>
          )}

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
            <div>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                Active status
              </p>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {form.isActive
                  ? "Visible and available to customers."
                  : "Hidden from the customer catalog."}
              </p>
            </div>

            <input
              type="checkbox"
              checked={Boolean(form.isActive)}
              onChange={(event) =>
                updateField("isActive", event.target.checked)
              }
              className="h-5 w-5 accent-teal-600"
            />
          </label>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <Check size={17} />
              )}

              {saving ? "Saving..." : isEditing ? "Save Changes" : "Create"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function ServiceManagementPage() {
  const [activeTab, setActiveTab] = useState("services");
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [modal, setModal] = useState(null);

  const fetchCatalog = useCallback(async (showToast = false) => {
    try {
      setLoading(true);
      setError("");

      const [categoryData, serviceData] = await Promise.all([
        serviceCatalogService.getAdminCategories(),
        serviceCatalogService.getAdminServices(),
      ]);

      setCategories(Array.isArray(categoryData) ? categoryData : []);
      setServices(Array.isArray(serviceData) ? serviceData : []);

      if (showToast) toast.success("Service catalog refreshed.");
    } catch (requestError) {
      const message =
        requestError.message || "Unable to load the service catalog.";

      setError(message);

      if (showToast) toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  const activeCategoryCount = categories.filter(
    (category) => category.isActive,
  ).length;

  const activeServiceCount = services.filter(
    (service) => service.isActive && service.category?.isActive !== false,
  ).length;

  const filteredServices = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return services.filter((service) => {
      const matchesCategory =
        categoryFilter === "ALL" || service.categoryId === categoryFilter;

      const matchesSearch =
        !normalizedSearch ||
        [
          service.name,
          service.description,
          service.category?.name,
          service.unit,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(normalizedSearch);

      return matchesCategory && matchesSearch;
    });
  }, [services, search, categoryFilter]);

  const filteredCategories = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return categories.filter((category) => {
      if (!normalizedSearch) return true;

      return [category.name, category.description]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(normalizedSearch);
    });
  }, [categories, search]);

  const openModal = (type, item = null) => {
    setModal({ type, item });
  };

  const closeModal = () => {
    if (!saving) setModal(null);
  };

  const handleSave = async (form) => {
    if (!modal) return;

    try {
      setSaving(true);

      if (modal.type === "category") {
        const payload = {
          name: form.name.trim(),
          description: form.description.trim() || null,
          imageUrl: form.imageUrl.trim() || null,
          isActive: Boolean(form.isActive),
        };

        if (modal.item) {
          await serviceCatalogService.updateCategory(modal.item.id, payload);

          toast.success("Category updated successfully.");
        } else {
          await serviceCatalogService.createCategory(payload);
          toast.success("Category created successfully.");
        }
      } else {
        const payload = {
          categoryId: form.categoryId,
          name: form.name.trim(),
          description: form.description.trim() || null,
          imageUrl: form.imageUrl.trim() || null,
          pricePerUnit: Number(form.pricePerUnit),
          unit: form.unit,
          estimatedHours: Number(form.estimatedHours),
          isActive: Boolean(form.isActive),
        };

        if (modal.item) {
          await serviceCatalogService.updateService(modal.item.id, payload);

          toast.success("Service updated successfully.");
        } else {
          await serviceCatalogService.createService(payload);
          toast.success("Service created successfully.");
        }
      }

      setModal(null);
      await fetchCatalog();
    } catch (requestError) {
      toast.error(requestError.message || "Unable to save changes.");
    } finally {
      setSaving(false);
    }
  };

  const toggleCategoryStatus = async (category) => {
    const nextStatus = !category.isActive;

    try {
      await serviceCatalogService.updateCategory(category.id, {
        isActive: nextStatus,
      });

      toast.success(
        nextStatus ? "Category activated." : "Category deactivated.",
      );

      await fetchCatalog();
    } catch (requestError) {
      toast.error(requestError.message || "Unable to update category.");
    }
  };

  const deleteCategory = async (category) => {
    const confirmed = window.confirm(
      `Delete "${category.name}"? This is only possible if the category has no services.`,
    );

    if (!confirmed) return;

    try {
      await serviceCatalogService.deleteCategory(category.id);
      toast.success("Category deleted successfully.");
      await fetchCatalog();
    } catch (requestError) {
      toast.error(
        requestError.message ||
          "Unable to delete this category. It may still contain services.",
      );
    }
  };

  const toggleServiceStatus = async (service) => {
    const nextStatus = !service.isActive;

    try {
      await serviceCatalogService.updateService(service.id, {
        isActive: nextStatus,
      });

      toast.success(nextStatus ? "Service activated." : "Service deactivated.");

      await fetchCatalog();
    } catch (requestError) {
      toast.error(requestError.message || "Unable to update service.");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-7">
        <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-teal-700 dark:text-teal-400">
              <Settings2 size={17} />
              Administration
            </div>

            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Service Management
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
              Manage your laundry categories, services, pricing, and customer
              availability from one place.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchCatalog(true)}
            disabled={loading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-teal-300 hover:text-teal-700 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-700 dark:hover:text-teal-400"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Total Categories
              </p>
              <Layers3 size={21} className="text-teal-600 dark:text-teal-400" />
            </div>

            <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
              {loading ? "—" : categories.length}
            </p>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {activeCategoryCount} active
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Total Services
              </p>
              <Package size={21} className="text-blue-600 dark:text-blue-400" />
            </div>

            <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
              {loading ? "—" : services.length}
            </p>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {activeServiceCount} active and available
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Inactive Services
              </p>
              <Tag size={21} className="text-amber-600 dark:text-amber-400" />
            </div>

            <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
              {loading ? "—" : services.length - activeServiceCount}
            </p>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Not currently available to customers
            </p>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-4 border-b border-slate-200 p-4 dark:border-slate-800 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("services");
                  setSearch("");
                }}
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold transition sm:flex-none ${
                  activeTab === "services"
                    ? "bg-white text-teal-700 shadow-sm dark:bg-slate-700 dark:text-teal-400"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <Package size={16} />
                Services
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("categories");
                  setSearch("");
                }}
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold transition sm:flex-none ${
                  activeTab === "categories"
                    ? "bg-white text-teal-700 shadow-sm dark:bg-slate-700 dark:text-teal-400"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <Layers3 size={16} />
                Categories
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                openModal(activeTab === "services" ? "service" : "category")
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-700"
            >
              <Plus size={17} />
              Add {activeTab === "services" ? "Service" : "Category"}
            </button>
          </div>

          <div className="grid gap-3 border-b border-slate-100 p-4 dark:border-slate-800 sm:grid-cols-2 sm:p-5">
            <div className="relative">
              <Search
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={
                  activeTab === "services"
                    ? "Search services or categories..."
                    : "Search categories..."
                }
                className={`${inputClass} pl-10`}
              />
            </div>

            {activeTab === "services" ? (
              <div className="relative">
                <select
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                  className={`${inputClass} appearance-none pr-10`}
                  aria-label="Filter services by category"
                >
                  <option value="ALL">All categories</option>

                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>

                <ChevronDown
                  size={17}
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                <CheckCircle2
                  size={17}
                  className="text-teal-600 dark:text-teal-400"
                />
                Manage the categories shown in your customer catalog.
              </div>
            )}
          </div>

          {error && (
            <div className="m-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900/50 dark:bg-red-950/30">
              <AlertCircle
                size={19}
                className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
              />

              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-red-800 dark:text-red-300">
                  Unable to load service catalog
                </p>

                <p className="mt-1 text-sm text-red-700 dark:text-red-400">
                  {error}
                </p>
              </div>

              <button
                type="button"
                onClick={() => fetchCatalog(true)}
                className="shrink-0 text-sm font-bold text-red-700 dark:text-red-400"
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-3 px-5 py-20 text-sm font-semibold text-slate-500 dark:text-slate-400">
              <LoaderCircle size={21} className="animate-spin text-teal-600" />
              Loading service catalog...
            </div>
          ) : activeTab === "services" ? (
            filteredServices.length === 0 ? (
              <div className="p-4 sm:p-5">
                <EmptyState
                  icon={Package}
                  title={
                    search || categoryFilter !== "ALL"
                      ? "No matching services"
                      : "No services yet"
                  }
                  description={
                    search || categoryFilter !== "ALL"
                      ? "Try changing your search or category filter."
                      : "Create your first laundry service to make it available in the customer order page."
                  }
                  action={
                    !search && categoryFilter === "ALL" ? (
                      <button
                        type="button"
                        onClick={() => openModal("service")}
                        className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700"
                      >
                        <CirclePlus size={16} />
                        Create Service
                      </button>
                    ) : null
                  }
                />
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredServices.map((service) => (
                  <article
                    key={service.id}
                    className="flex flex-col gap-4 p-4 transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30 sm:p-5 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <ServiceImage service={service} />

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                            {service.name}
                          </h3>
                          <StatusBadge active={service.isActive} />
                        </div>

                        <p className="mt-1 text-xs font-semibold text-teal-700 dark:text-teal-400">
                          {service.category?.name || "Uncategorized"}
                        </p>

                        {service.description && (
                          <p className="mt-2 line-clamp-2 max-w-xl text-sm text-slate-500 dark:text-slate-400">
                            {service.description}
                          </p>
                        )}

                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                          <span>{formatUnit(service.unit)}</span>
                          <span>{service.estimatedHours} hours estimated</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800 lg:border-0 lg:pt-0">
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Price
                        </p>

                        <p className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                          {formatPrice(service.pricePerUnit)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openModal("service", service)}
                          title="Edit service"
                          aria-label={`Edit ${service.name}`}
                          className="rounded-xl border border-slate-200 p-2.5 text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-teal-800 dark:hover:bg-teal-900/30 dark:hover:text-teal-400"
                        >
                          <Edit3 size={17} />
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleServiceStatus(service)}
                          title={
                            service.isActive
                              ? "Deactivate service"
                              : "Activate service"
                          }
                          className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                            service.isActive
                              ? "border-amber-200 text-amber-700 hover:bg-amber-50 dark:border-amber-900/60 dark:text-amber-400 dark:hover:bg-amber-900/20"
                              : "border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900/60 dark:text-emerald-400 dark:hover:bg-emerald-900/20"
                          }`}
                        >
                          {service.isActive ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )
          ) : filteredCategories.length === 0 ? (
            <div className="p-4 sm:p-5">
              <EmptyState
                icon={Layers3}
                title={search ? "No matching categories" : "No categories yet"}
                description={
                  search
                    ? "Try another search term."
                    : "Create categories such as Washing, Ironing, and Dry Cleaning to organize your services."
                }
                action={
                  !search ? (
                    <button
                      type="button"
                      onClick={() => openModal("category")}
                      className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700"
                    >
                      <CirclePlus size={16} />
                      Create Category
                    </button>
                  ) : null
                }
              />
            </div>
          ) : (
            <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
              {filteredCategories.map((category) => {
                const categoryServices = services.filter(
                  (service) => service.categoryId === category.id,
                );

                return (
                  <article
                    key={category.id}
                    className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-teal-200 hover:shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:hover:border-teal-900"
                  >
                    <CategoryImage category={category} />

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                        {category.name}
                      </h3>

                      <StatusBadge active={category.isActive} />
                    </div>

                    <p className="mt-2 min-h-10 text-sm leading-5 text-slate-500 dark:text-slate-400">
                      {category.description || "No description provided."}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {categoryServices.length}{" "}
                        {categoryServices.length === 1 ? "service" : "services"}
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openModal("category", category)}
                          title="Edit category"
                          aria-label={`Edit ${category.name}`}
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-teal-800 dark:hover:bg-teal-900/30 dark:hover:text-teal-400"
                        >
                          <Edit3 size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleCategoryStatus(category)}
                          className={`rounded-lg border px-2.5 py-2 text-xs font-bold transition ${
                            category.isActive
                              ? "border-amber-200 text-amber-700 hover:bg-amber-50 dark:border-amber-900/60 dark:text-amber-400"
                              : "border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900/60 dark:text-emerald-400"
                          }`}
                        >
                          {category.isActive ? "Deactivate" : "Activate"}
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteCategory(category)}
                          title="Delete category"
                          aria-label={`Delete ${category.name}`}
                          className="rounded-lg border border-red-200 p-2 text-red-600 transition hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-900/20"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
          <AlertCircle
            size={19}
            className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400"
          />

          <div>
            <p className="text-sm font-bold text-blue-900 dark:text-blue-300">
              Important
            </p>

            <p className="mt-1 text-sm leading-6 text-blue-800 dark:text-blue-400">
              Deactivating a category or service hides it from customers when
              they create orders. A category cannot be deleted while it still
              contains services.
            </p>
          </div>
        </div>
      </div>

      {modal && (
        <ManagementModal
          key={`${modal.type}-${modal.item?.id || "new"}`}
          type={modal.type}
          item={modal.item}
          categories={categories}
          onClose={closeModal}
          onSave={handleSave}
          saving={saving}
        />
      )}
    </DashboardLayout>
  );
}
