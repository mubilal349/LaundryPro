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
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
        <KeyRound size={24} />
      </div>

      <h2 className="mt-5 text-xl font-bold text-slate-900">
        Clerk Session Token
      </h2>

      <p className="mt-2 text-sm leading-7 text-slate-500">
        Generate a secure session token to authenticate requests between your
        frontend and LaundryPro backend.
      </p>

      <button
        type="button"
        onClick={generateToken}
        disabled={loading}
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-3 font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <LoaderCircle size={18} className="animate-spin" />
        ) : (
          <KeyRound size={18} />
        )}

        {loading ? "Generating..." : "Generate Session Token"}
      </button>

      {token && (
        <div className="mt-7 border-t border-slate-100 pt-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-slate-800">
              Generated Token
            </h3>

            <button
              type="button"
              onClick={copyToken}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-700 hover:bg-teal-100"
            >
              <Copy size={16} />
              Copy
            </button>
          </div>

          <textarea
            value={token}
            readOnly
            rows={5}
            className="w-full resize-y break-all rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-700 outline-none"
          />

          <div className="mt-3 flex items-start gap-2 text-xs text-amber-700">
            <ShieldCheck size={16} className="shrink-0" />
            <p>
              Keep your session token private. Never share it or commit it to
              Git.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
