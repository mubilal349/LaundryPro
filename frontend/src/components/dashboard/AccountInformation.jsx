import { useUser } from "@clerk/react";
import { useAppAuth } from "../../context/AuthContext";
import { Mail, UserRound, ShieldCheck } from "lucide-react";

export default function AccountInformation() {
  const { user: clerkUser } = useUser();
  const { user: backendUser, isAuthenticated } = useAppAuth();

  const firstName = backendUser?.firstName || clerkUser?.firstName || "";
  const lastName = backendUser?.lastName || clerkUser?.lastName || "";

  const fullName =
    [firstName, lastName].filter(Boolean).join(" ") ||
    backendUser?.fullName ||
    clerkUser?.fullName ||
    "Not provided";

  const email =
    backendUser?.email ||
    clerkUser?.primaryEmailAddress?.emailAddress ||
    "Not available";

  const information = [
    {
      label: "Full Name",
      value: fullName,
      icon: UserRound,
    },
    {
      label: "Email Address",
      value: email,
      icon: Mail,
    },
    {
      label: "Authentication",
      value: isAuthenticated ? "Authenticated" : "Not authenticated",
      icon: ShieldCheck,
    },
  ];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900 md:p-7">
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
        Account Information
      </h2>

      <p className="mt-2 mb-5 text-sm text-slate-500 dark:text-slate-400">
        Your LaundryPro account details.
      </p>

      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {information.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="flex flex-col gap-3 py-5 first:pt-2 last:pb-2 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-slate-50 p-2 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <Icon size={18} />
              </div>

              <span className="text-sm text-slate-500 dark:text-slate-400">
                {label}
              </span>
            </div>

            <span
              className={`break-all text-sm font-semibold ${
                label === "Authentication"
                  ? isAuthenticated
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-red-600 dark:text-red-400"
                  : "text-slate-800 dark:text-slate-200"
              }`}
            >
              {value}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
