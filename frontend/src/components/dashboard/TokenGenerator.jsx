import { useState } from "react";
import { useAuth } from "@clerk/react";
import { Copy, KeyRound, LoaderCircle, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";

export default function TokenGenerator() {
  const { getToken } = useAuth();

  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);

  const generateToken = async () => {
    try {
      setLoading(true);

      const sessionToken = await getToken();

      if (!sessionToken) {
        throw new Error("No active session token found.");
      }

      setToken(sessionToken);
      toast.success("Session token generated successfully!");
    } catch (error) {
      toast.error(error.message || "Unable to generate token.");
    } finally {
      setLoading(false);
    }
  };

  const copyToken = async () => {
    try {
      await navigator.clipboard.writeText(token);
      toast.success("Token copied successfully!");
    } catch {
      toast.error("Unable to copy token.");
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors dark:border-slate-700 dark:bg-slate-900 md:p-8">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-900/40 dark:text-teal-400">
        <KeyRound size={24} />
      </div>

      <h2 className="mt-5 text-xl font-bold text-slate-900 dark:text-white">
        Clerk Session Token
      </h2>

      <p className="mt-2 text-sm leading-7 text-slate-500 dark:text-slate-400">
        Generate a secure session token to authenticate requests between your
        frontend and LaundryPro backend.
      </p>

      <button
        type="button"
        onClick={generateToken}
        disabled={loading}
        className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 py-3 font-semibold text-white transition hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:focus:ring-offset-slate-900"
      >
        {loading ? (
          <LoaderCircle size={18} className="animate-spin" />
        ) : (
          <KeyRound size={18} />
        )}

        {loading ? "Generating..." : "Generate Session Token"}
      </button>

      {token && (
        <div className="mt-7 border-t border-slate-100 pt-6 dark:border-slate-800">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              Generated Token
            </h3>

            <button
              type="button"
              onClick={copyToken}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-700 transition hover:bg-teal-100 dark:bg-teal-900/40 dark:text-teal-400 dark:hover:bg-teal-900/70"
            >
              <Copy size={16} />
              Copy
            </button>
          </div>

          <textarea
            value={token}
            readOnly
            rows={5}
            aria-label="Generated Clerk session token"
            className="w-full resize-y break-all rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-6 text-slate-700 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          />

          <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
            <ShieldCheck size={16} className="mt-0.5 shrink-0" />
            <p>
              Keep your session token private. Never share it or commit it to
              Git. Session tokens are temporary credentials and should be
              handled securely.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
