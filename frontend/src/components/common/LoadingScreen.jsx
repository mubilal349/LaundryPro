import { LoaderCircle } from "lucide-react";

export default function LoadingScreen() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-50">
      <LoaderCircle className="animate-spin text-teal-700" size={38} />
      <p className="text-sm font-medium text-slate-500">
        Loading LaundryPro...
      </p>
    </div>
  );
}
