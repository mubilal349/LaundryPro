import { useCallback, useEffect, useState } from "react";
import { useUser } from "@clerk/react";
import {
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  Mail,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import toast from "react-hot-toast";

import DashboardLayout from "../../components/dashboard/DashboardLayout";
import { customerService } from "../../services/customerService";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-white";

const labelClass =
  "mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300";

export default function ProfilePage() {
  const { user: clerkUser } = useUser();

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await customerService.getMyProfile();

      if (!data) {
        throw new Error("Unable to retrieve your profile.");
      }

      setProfile(data);
      setForm({
        firstName: data.firstName || "",
        lastName: data.lastName || "",
      });
    } catch (requestError) {
      setError(requestError.message || "Unable to load your profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();

    if (!firstName || !lastName) {
      toast.error("First name and last name are required.");
      return;
    }

    try {
      setSaving(true);

      const updatedProfile = await customerService.updateMyProfile({
        firstName,
        lastName,
      });

      if (!updatedProfile) {
        throw new Error("Unable to update your profile.");
      }

      setProfile(updatedProfile);
      setForm({
        firstName: updatedProfile.firstName || "",
        lastName: updatedProfile.lastName || "",
      });

      await clerkUser?.reload();

      toast.success("Profile updated successfully.");
    } catch (requestError) {
      toast.error(requestError.message || "Unable to update your profile.");
    } finally {
      setSaving(false);
    }
  };

  const email = profile?.email || clerkUser?.primaryEmailAddress?.emailAddress;
  const imageUrl = profile?.imageUrl || clerkUser?.imageUrl;

  const fullName =
    [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") ||
    "Your account";

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[55vh] items-center justify-center">
          <div className="flex flex-col items-center gap-3 text-slate-500 dark:text-slate-400">
            <LoaderCircle size={32} className="animate-spin text-teal-600" />
            <p className="text-sm font-medium">Loading your profile...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-5xl space-y-7">
        <div>
          <p className="text-sm font-semibold text-teal-600 dark:text-teal-400">
            Account Settings
          </p>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Personal Information
          </h1>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Manage your personal details and LaundryPro account information.
          </p>
        </div>

        {error && (
          <div className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/50 dark:bg-red-950/30 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 shrink-0 text-red-600 dark:text-red-400" />

              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>

            <button
              type="button"
              onClick={fetchProfile}
              className="shrink-0 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
              Try again
            </button>
          </div>
        )}

        {!error && (
          <>
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="h-28 bg-gradient-to-r from-teal-700 via-teal-600 to-cyan-600" />

              <div className="px-6 pb-6 sm:px-8">
                <div className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end">
                  <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-teal-50 text-3xl font-bold text-teal-700 shadow-md dark:border-slate-900 dark:bg-teal-950 dark:text-teal-300">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={fullName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      (profile?.firstName?.[0] || "U").toUpperCase()
                    )}
                  </div>

                  <div className="pb-1">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                      {fullName}
                    </h2>

                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      {email || "Email not available"}
                    </p>
                  </div>

                  <div className="sm:ml-auto sm:pb-2">
                    <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                      <CheckCircle2 size={14} />
                      Active Account
                    </span>
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
              <div className="mb-7 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-400">
                  <UserRound size={21} />
                </div>

                <div>
                  <h2 className="font-bold text-slate-900 dark:text-white">
                    Basic Details
                  </h2>

                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Update the name associated with your account.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="firstName" className={labelClass}>
                      First Name
                    </label>

                    <input
                      id="firstName"
                      name="firstName"
                      type="text"
                      value={form.firstName}
                      onChange={handleChange}
                      maxLength={100}
                      required
                      placeholder="Enter first name"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="lastName" className={labelClass}>
                      Last Name
                    </label>

                    <input
                      id="lastName"
                      name="lastName"
                      type="text"
                      value={form.lastName}
                      onChange={handleChange}
                      maxLength={100}
                      required
                      placeholder="Enter last name"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="email" className={labelClass}>
                    Email Address
                  </label>

                  <div className="relative">
                    <Mail
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      id="email"
                      type="email"
                      value={email || ""}
                      readOnly
                      className={`${inputClass} cursor-not-allowed bg-slate-50 pl-11 dark:bg-slate-950/60`}
                    />
                  </div>

                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    Your email is managed by your authentication account.
                  </p>
                </div>

                <div className="flex flex-col gap-3 border-t border-slate-100 pt-6 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <ShieldCheck size={16} className="text-teal-600" />
                    Your account information is protected.
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? (
                      <LoaderCircle size={17} className="animate-spin" />
                    ) : (
                      <Save size={17} />
                    )}

                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-bold text-slate-900 dark:text-white">
                Account Details
              </h2>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Account Role
                  </p>

                  <p className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {profile?.role || "CUSTOMER"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Account Status
                  </p>

                  <p className="mt-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                    {profile?.isActive ? "Active" : "Inactive"}
                  </p>
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
