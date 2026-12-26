import { useUser } from "@clerk/react";
import { ShieldCheck } from "lucide-react";

export default function WelcomeSection() {
  const { user } = useUser();

  return (
    <section className="mb-9 flex items-center justify-between gap-4">
      <div>
        <span className="text-xs font-bold tracking-[0.2em] text-teal-700 dark:text-teal-400">
          YOUR WORKSPACE
        </span>

        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white md:text-4xl">
          Welcome, {user?.firstName || "User"}!
        </h1>

        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 md:text-base">
          Manage your LaundryPro account and authentication.
        </p>
      </div>

      <div className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-400 sm:flex">
        <ShieldCheck size={34} />
      </div>
    </section>
  );
}
