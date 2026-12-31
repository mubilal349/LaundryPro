import { useEffect, useState } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  Copy,
  RefreshCw,
  Clock3,
  Truck,
  Package,
} from "lucide-react";
import { fulfillmentService } from "../../services/fulfillmentService";

const formatRemaining = (seconds) => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds,
  ).padStart(2, "0")}`;
};

function FulfillmentOtpCard({ fulfillment }) {
  const [otp, setOtp] = useState("");
  const [expiresAt, setExpiresAt] = useState(null);
  const [remaining, setRemaining] = useState(0);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const type = String(fulfillment.type || "").toUpperCase();
  const isPickup = type === "PICKUP";
  const isTerminal = ["COMPLETED", "FAILED", "CANCELLED"].includes(
    String(fulfillment.status || "").toUpperCase(),
  );

  useEffect(() => {
    if (!expiresAt) {
      setRemaining(0);
      return;
    }

    const updateRemaining = () => {
      const seconds = Math.max(
        0,
        Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000),
      );

      setRemaining(seconds);

      if (seconds === 0) {
        setOtp("");
      }
    };

    updateRemaining();

    const timer = window.setInterval(updateRemaining, 1000);

    return () => window.clearInterval(timer);
  }, [expiresAt]);

  const handleRequestOtp = async () => {
    try {
      setLoading(true);
      setError("");
      setSuccess("");
      setCopied(false);
      setOtp("");
      setExpiresAt(null);

      const response = await fulfillmentService.requestOtp(fulfillment.id);

      const result = response?.data ?? response;
      const code = result?.code;
      const expiry = result?.expiresAt;

      if (!code || !expiry) {
        throw new Error("The server did not return a valid OTP response.");
      }

      setOtp(String(code));
      setExpiresAt(expiry);
      setSuccess("Your verification code has been generated.");
    } catch (requestError) {
      setError(
        requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to generate your verification code. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(otp);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy the code. Please copy it manually.");
    }
  };

  if (!fulfillment.id || !["PICKUP", "DELIVERY"].includes(type)) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800/40 sm:p-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400">
          {isPickup ? <Package size={20} /> : <Truck size={20} />}
        </div>

        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            {isPickup ? "Pickup Verification" : "Delivery Verification"}
          </h4>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {isPickup
              ? "Share this code with your assigned staff member when your laundry is collected."
              : "Share this code with your assigned staff member when your laundry is delivered."}
          </p>

          <div className="mt-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Fulfillment status:
            </span>{" "}
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
              {String(fulfillment.status || "UNKNOWN").replaceAll("_", " ")}
            </span>
          </div>
        </div>
      </div>

      {isTerminal ? (
        <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400">
          <ShieldCheck size={18} />
          This fulfillment is {String(fulfillment.status).toLowerCase()}.
        </div>
      ) : (
        <>
          {otp && remaining > 0 && (
            <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50/70 p-4 dark:border-teal-900/50 dark:bg-teal-900/20">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
                  Your verification code
                </p>

                <span className="flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-400">
                  <Clock3 size={13} />
                  {formatRemaining(remaining)}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="font-mono text-3xl font-extrabold tracking-[0.3em] text-slate-900 dark:text-white">
                  {otp}
                </p>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-teal-200 bg-white px-3 py-2 text-xs font-semibold text-teal-700 transition hover:bg-teal-50 dark:border-teal-800 dark:bg-slate-900 dark:text-teal-400 dark:hover:bg-slate-800"
                >
                  <Copy size={14} />
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>

              <p className="mt-3 text-xs text-teal-800 dark:text-teal-300">
                Keep this code private. Only share it with your assigned
                LaundryPro staff member during verification.
              </p>
            </div>
          )}

          {otp && remaining === 0 && (
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-xs font-medium text-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
              <Clock3 size={16} />
              Your code has expired. Generate a new one to continue.
            </div>
          )}

          {success && (
            <p className="mt-3 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {success}
            </p>
          )}

          {error && (
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-700 dark:bg-red-900/20 dark:text-red-400">
              <ShieldAlert size={16} className="shrink-0" />
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleRequestOtp}
            disabled={loading}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <RefreshCw size={16} className="animate-spin" />
            ) : (
              <ShieldCheck size={16} />
            )}

            {loading
              ? "Generating code..."
              : otp && remaining > 0
                ? "Generate New Code"
                : "Generate Verification Code"}
          </button>

          <p className="mt-2 text-center text-[11px] text-slate-400 dark:text-slate-500">
            Each code expires after 10 minutes and can only be used once.
          </p>
        </>
      )}
    </div>
  );
}

export default function FulfillmentOtpPanel({ fulfillments = [] }) {
  const supportedFulfillments = fulfillments.filter((fulfillment) =>
    ["PICKUP", "DELIVERY"].includes(
      String(fulfillment.type || "").toUpperCase(),
    ),
  );

  if (!supportedFulfillments.length) {
    return null;
  }

  return (
    <section className="space-y-3">
      <div>
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
          <ShieldCheck size={18} className="text-teal-600 dark:text-teal-400" />
          Secure Fulfillment Verification
        </h3>

        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Generate a one-time verification code for your pickup or delivery.
        </p>
      </div>

      <div className="grid gap-3">
        {supportedFulfillments.map((fulfillment) => (
          <FulfillmentOtpCard key={fulfillment.id} fulfillment={fulfillment} />
        ))}
      </div>
    </section>
  );
}
