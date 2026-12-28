import { useCallback, useEffect, useState } from "react";
import {
  MapPin,
  Plus,
  Pencil,
  Trash2,
  Star,
  Home,
  BriefcaseBusiness,
  MapPinned,
  X,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { customerService } from "../../services/customerService";

const emptyForm = {
  label: "Home",
  recipientName: "",
  phone: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  postalCode: "",
  instructions: "",
  isDefault: false,
};

const getAddressIcon = (label) => {
  const value = label?.toLowerCase();

  if (value === "home") return Home;
  if (value === "office" || value === "work") return BriefcaseBusiness;

  return MapPin;
};

function AddressForm({ initialData, onSave, onCancel, saving }) {
  const [form, setForm] = useState(initialData || emptyForm);
  const [error, setError] = useState("");

  useEffect(() => {
    setForm(initialData || emptyForm);
    setError("");
  }, [initialData]);

  const updateField = (event) => {
    const { name, value, type, checked } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (
      !form.label.trim() ||
      !form.recipientName.trim() ||
      !form.phone.trim() ||
      !form.addressLine1.trim() ||
      !form.city.trim()
    ) {
      setError("Please complete all required fields.");
      return;
    }

    try {
      await onSave({
        ...form,
        label: form.label.trim(),
        recipientName: form.recipientName.trim(),
        phone: form.phone.trim(),
        addressLine1: form.addressLine1.trim(),
        addressLine2: form.addressLine2.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        postalCode: form.postalCode.trim(),
        instructions: form.instructions.trim(),
      });
    } catch (err) {
      setError(err.message || "Unable to save this address.");
    }
  };

  const fieldClass =
    "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white";

  const labelClass =
    "mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      <div>
        <label className={labelClass}>Address Label *</label>
        <select
          name="label"
          value={form.label}
          onChange={updateField}
          className={fieldClass}
          required
        >
          <option value="Home">Home</option>
          <option value="Office">Office</option>
          <option value="Other">Other</option>
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass}>Recipient Name *</label>
          <input
            name="recipientName"
            value={form.recipientName}
            onChange={updateField}
            className={fieldClass}
            placeholder="Full name"
            required
          />
        </div>

        <div>
          <label className={labelClass}>Phone Number *</label>
          <input
            name="phone"
            value={form.phone}
            onChange={updateField}
            className={fieldClass}
            placeholder="03XXXXXXXXX"
            required
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>Address Line 1 *</label>
        <input
          name="addressLine1"
          value={form.addressLine1}
          onChange={updateField}
          className={fieldClass}
          placeholder="House number, street name"
          required
        />
      </div>

      <div>
        <label className={labelClass}>Address Line 2</label>
        <input
          name="addressLine2"
          value={form.addressLine2}
          onChange={updateField}
          className={fieldClass}
          placeholder="Apartment, floor, landmark (optional)"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass}>City *</label>
          <input
            name="city"
            value={form.city}
            onChange={updateField}
            className={fieldClass}
            placeholder="City"
            required
          />
        </div>

        <div>
          <label className={labelClass}>State / Province</label>
          <input
            name="state"
            value={form.state}
            onChange={updateField}
            className={fieldClass}
            placeholder="Province"
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>Postal Code</label>
        <input
          name="postalCode"
          value={form.postalCode}
          onChange={updateField}
          className={fieldClass}
          placeholder="Postal code"
        />
      </div>

      <div>
        <label className={labelClass}>Delivery Instructions</label>
        <textarea
          name="instructions"
          value={form.instructions}
          onChange={updateField}
          className={fieldClass}
          rows={3}
          placeholder="Any special instructions for pickup or delivery?"
        />
      </div>

      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-200 p-4 dark:border-gray-700">
        <input
          type="checkbox"
          name="isDefault"
          checked={Boolean(form.isDefault)}
          onChange={updateField}
          className="h-4 w-4 rounded accent-blue-600"
        />
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Set as my default address
        </span>
      </label>

      <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 dark:border-gray-800 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving && <LoaderCircle size={17} className="animate-spin" />}
          {saving ? "Saving..." : "Save Address"}
        </button>
      </div>
    </form>
  );
}

export default function AddressesPage() {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [notice, setNotice] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [defaultingId, setDefaultingId] = useState(null);

  const loadAddresses = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      const result = await customerService.getMyAddresses();
      setAddresses(Array.isArray(result) ? result : []);
    } catch (err) {
      setPageError(err.message || "Unable to load your saved addresses.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  const openCreateForm = () => {
    setEditingAddress(null);
    setShowForm(true);
    setNotice("");
  };

  const openEditForm = (address) => {
    setEditingAddress(address);
    setShowForm(true);
    setNotice("");
  };

  const closeForm = () => {
    if (saving) return;
    setShowForm(false);
    setEditingAddress(null);
  };

  const handleSave = async (formData) => {
    setSaving(true);

    try {
      if (editingAddress) {
        await customerService.updateAddress(editingAddress.id, formData);
        setNotice("Address updated successfully.");
      } else {
        await customerService.createAddress(formData);
        setNotice("Address added successfully.");
      }

      setShowForm(false);
      setEditingAddress(null);
      await loadAddresses();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (address) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete the ${address.label} address?`,
    );

    if (!confirmed) return;

    setDeletingId(address.id);
    setNotice("");

    try {
      await customerService.deleteAddress(address.id);
      setNotice("Address deleted successfully.");
      await loadAddresses();
    } catch (err) {
      setPageError(err.message || "Unable to delete this address.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleSetDefault = async (address) => {
    setDefaultingId(address.id);
    setNotice("");

    try {
      await customerService.setDefaultAddress(address.id);
      setNotice("Default address updated.");
      await loadAddresses();
    } catch (err) {
      setPageError(err.message || "Unable to update the default address.");
    } finally {
      setDefaultingId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto w-full max-w-6xl space-y-6 pb-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
              <MapPinned size={16} />
              Customer Account
              <span>/</span>
              Saved Addresses
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
              Saved Addresses
            </h1>

            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Manage the addresses used for your laundry pickups and deliveries.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <Plus size={18} />
            Add New Address
          </button>
        </div>

        {notice && (
          <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700 dark:border-green-900/50 dark:bg-green-950/30 dark:text-green-300">
            <CheckCircle2 size={18} />
            {notice}
            <button
              type="button"
              onClick={() => setNotice("")}
              className="ml-auto"
              aria-label="Dismiss notification"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {pageError && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <div className="flex-1">{pageError}</div>
            <button
              type="button"
              onClick={loadAddresses}
              className="inline-flex shrink-0 items-center gap-1 font-semibold"
            >
              <RefreshCw size={15} />
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex min-h-64 items-center justify-center rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400">
              <LoaderCircle size={22} className="animate-spin" />
              Loading your addresses...
            </div>
          </div>
        ) : addresses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center dark:border-gray-700 dark:bg-gray-900">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
              <MapPin size={30} />
            </div>

            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              No saved addresses yet
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-gray-500 dark:text-gray-400">
              Add an address to make scheduling your laundry pickups and
              deliveries easier.
            </p>

            <button
              type="button"
              onClick={openCreateForm}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus size={17} />
              Add Your First Address
            </button>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {addresses.map((address) => {
              const AddressIcon = getAddressIcon(address.label);

              return (
                <article
                  key={address.id}
                  className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                        <AddressIcon size={22} />
                      </div>

                      <div>
                        <h2 className="font-bold text-gray-900 dark:text-white">
                          {address.label}
                        </h2>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {address.recipientName}
                        </p>
                      </div>
                    </div>

                    {address.isDefault && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700 dark:bg-green-950/40 dark:text-green-300">
                        <Star size={13} fill="currentColor" />
                        Default
                      </span>
                    )}
                  </div>

                  <div className="mt-5 space-y-2 text-sm text-gray-600 dark:text-gray-300">
                    <p>{address.addressLine1}</p>

                    {address.addressLine2 && <p>{address.addressLine2}</p>}

                    <p>
                      {[address.city, address.state, address.postalCode]
                        .filter(Boolean)
                        .join(", ")}
                    </p>

                    <p className="pt-1 font-medium text-gray-800 dark:text-gray-200">
                      {address.phone}
                    </p>

                    {address.instructions && (
                      <p className="border-t border-gray-100 pt-3 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
                        Instructions: {address.instructions}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
                    {!address.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(address)}
                        disabled={defaultingId === address.id}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 disabled:opacity-50 dark:text-blue-400 dark:hover:bg-blue-950/40"
                      >
                        {defaultingId === address.id ? (
                          <LoaderCircle size={14} className="animate-spin" />
                        ) : (
                          <Star size={14} />
                        )}
                        Set as Default
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openEditForm(address)}
                      className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(address)}
                      disabled={deletingId === address.id}
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/30"
                    >
                      {deletingId === address.id ? (
                        <LoaderCircle size={14} className="animate-spin" />
                      ) : (
                        <Trash2 size={14} />
                      )}
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl dark:bg-gray-950 sm:p-7">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  {editingAddress ? "Edit Address" : "Add New Address"}
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Enter the details for your pickup and delivery location.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 dark:hover:bg-gray-800"
                aria-label="Close address form"
              >
                <X size={20} />
              </button>
            </div>

            <AddressForm
              key={editingAddress?.id || "new-address"}
              initialData={editingAddress || emptyForm}
              onSave={handleSave}
              onCancel={closeForm}
              saving={saving}
            />
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
