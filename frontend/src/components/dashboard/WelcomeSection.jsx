import { useAppAuth } from "../../context/AuthContext";
import { ShieldCheck } from "lucide-react";

export default function WelcomeSection() {
  const { user } = useAppAuth();

  const firstName = user?.firstName || user?.fullName?.split(" ")[0] || "there";

  return (
    <section className="mb-8 flex items-center justify-between gap-4">
      <div>
        <span className="text-xs font-bold tracking-[0.2em] text-teal-700 dark:text-teal-400">
          CUSTOMER WORKSPACE
        </span>

        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white md:text-4xl">
          Welcome, {firstName}!
        </h1>

        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 md:text-base">
          Your laundry care, organized in one place.
        </p>
      </div>

      <div className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-400 sm:flex">
        <ShieldCheck size={34} />
      </div>
    </section>
  );
}
