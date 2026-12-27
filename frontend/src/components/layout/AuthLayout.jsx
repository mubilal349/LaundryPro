import BrandLogo from "../common/BrandLogo";

export default function AuthLayout({ children, title, description }) {
  return (
    <main className="flex min-h-screen flex-col items-center bg-slate-50 px-5 py-10 transition-colors duration-300 dark:bg-slate-950">
      <BrandLogo />

      <div className="mb-7 mt-12 text-center">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
          {title}
        </h1>

        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>

      <div className="w-full max-w-md">{children}</div>

      <p className="mt-10 text-xs text-slate-400 dark:text-slate-500">
        © {new Date().getFullYear()} LaundryPro. All rights reserved.
      </p>
    </main>
  );
}
