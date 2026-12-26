import { useUser } from "@clerk/react";
import { Mail, UserRound, ShieldCheck } from "lucide-react";

export default function AccountInformation() {
  const { user } = useUser();

  const information = [
    {
      label: "Full Name",
      value: user?.fullName || "Not provided",
      icon: UserRound,
    },
    {
      label: "Email Address",
      value: user?.primaryEmailAddress?.emailAddress || "Not available",
      icon: Mail,
    },
    {
      label: "Authentication",
      value: "Authenticated",
      icon: ShieldCheck,
    },
  ];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors dark:border-slate-700 dark:bg-slate-900 md:p-8">
      <h2 className="text-xl font-bold text-slate-900 dark:text-white">
        Account Information
      </h2>

      <p className="mt-2 mb-5 text-sm text-slate-500 dark:text-slate-400">
        Your LaundryPro account details.
      </p>

      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {information.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between"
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
                  ? "text-emerald-600 dark:text-emerald-400"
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
