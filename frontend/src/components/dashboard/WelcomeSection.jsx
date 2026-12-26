import { useUser } from "@clerk/react";
import { ShieldCheck } from "lucide-react";

export default function WelcomeSection() {
  const { user } = useUser();

  return (
    <section className="mb-9 flex items-center justify-between">
      <div>
        <span className="text-xs font-bold tracking-[0.2em] text-teal-700">
          YOUR WORKSPACE
        </span>

        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 md:text-4xl">
          Welcome, {user?.firstName || "User"}!
        </h1>

        <p className="mt-2 text-sm text-slate-500 md:text-base">
          Manage your LaundryPro account and authentication.
        </p>
      </div>

      <div className="hidden h-16 w-16 items-center justify-center rounded-2xl bg-teal-100 text-teal-700 sm:flex">
        <ShieldCheck size={34} />
      </div>
    </section>
  );
}
