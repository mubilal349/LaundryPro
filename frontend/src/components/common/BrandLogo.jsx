import { WashingMachine } from "lucide-react";

export default function BrandLogo({ className = "" }) {
  return (
    <div
      className={`flex items-center gap-3 text-2xl font-extrabold text-teal-700 ${className}`}
    >
      <WashingMachine size={29} />
      <span>LaundryPro</span>
    </div>
  );
}
