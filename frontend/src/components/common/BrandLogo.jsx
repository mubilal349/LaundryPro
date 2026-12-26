import { WashingMachine } from "lucide-react";

export default function BrandLogo({ className = "" }) {
  return (
    <div
      className={`flex items-center gap-3 text-2xl font-extrabold text-teal-700 transition-colors dark:text-teal-400 ${className}`}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 dark:bg-teal-900/40">
        <WashingMachine
          size={26}
          strokeWidth={2.2}
          className="text-teal-700 dark:text-teal-400"
        />
      </div>

      <span className="tracking-tight">LaundryPro</span>
    </div>
  );
}
