import { WashingMachine } from "lucide-react";

export default function BrandLogo({ className = "", collapsed = false }) {
  return (
    <div
      className={`flex items-center ${
        collapsed ? "justify-center" : "gap-3"
      } text-2xl font-extrabold text-teal-700 transition-all dark:text-teal-400 ${className}`}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 dark:bg-teal-900/40">
        <WashingMachine
          size={26}
          strokeWidth={2.2}
          className="text-teal-700 dark:text-teal-400"
        />
      </div>

      {!collapsed && (
        <span className="whitespace-nowrap tracking-tight">LaundryPro</span>
      )}
    </div>
  );
}
