import { Navigate } from "react-router-dom";

import { useAppAuth } from "../../context/AuthContext";
import LoadingScreen from "../common/LoadingScreen";

export default function ProtectedRoute({ children, allowedRoles }) {
  const { isLoading, isAuthenticated, role, error } = useAppAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/sign-in" replace />;
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 dark:bg-slate-950">
        <div className="max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm dark:border-red-900 dark:bg-slate-900">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Unable to load your account
          </h1>

          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            {error}
          </p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700"
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  if (allowedRoles?.length && !allowedRoles.includes(role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
