import { useEffect, useState } from "react";
import { SignUp } from "@clerk/react";
import { dark } from "@clerk/themes";
import { Moon, Sun } from "lucide-react";

import AuthLayout from "../../components/layout/AuthLayout";

export default function SignUpPage() {
  const [isDark, setIsDark] = useState(() => {
    const savedTheme = localStorage.getItem("theme");

    return savedTheme
      ? savedTheme === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  function toggleTheme() {
    const nextTheme = !isDark;

    setIsDark(nextTheme);

    try {
      localStorage.setItem("theme", nextTheme ? "dark" : "light");
    } catch {
      // Theme remains active for this session.
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      description="Join LaundryPro and get started today."
    >
      <div className="fixed right-5 top-5 z-50">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
          aria-pressed={isDark}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {isDark ? (
            <>
              <Sun size={17} className="text-amber-400" />
              <span>Light mode</span>
            </>
          ) : (
            <>
              <Moon size={17} className="text-indigo-500" />
              <span>Dark mode</span>
            </>
          )}
        </button>
      </div>

      <div className="flex justify-center">
        <SignUp
          routing="hash"
          signInUrl="/sign-in"
          forceRedirectUrl="/dashboard"
          appearance={{
            baseTheme: isDark ? dark : undefined,
            elements: {
              rootBox: "w-full",
              card: "shadow-none border-0 bg-transparent",
            },
          }}
        />
      </div>
    </AuthLayout>
  );
}
