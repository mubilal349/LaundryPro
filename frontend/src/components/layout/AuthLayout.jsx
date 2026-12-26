import BrandLogo from "../common/BrandLogo";

export default function AuthLayout({ children, title, description }) {
  return (
    <main className="min-h-screen bg-slate-50 flex flex-col items-center px-5 py-10">
      <BrandLogo />

      <div className="mt-12 mb-7 text-center">
        <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
        <p className="mt-2 text-sm text-slate-500">{description}</p>
      </div>

      <div className="w-full max-w-md">{children}</div>

      <p className="mt-10 text-xs text-slate-400">
        © {new Date().getFullYear()} LaundryPro. All rights reserved.
      </p>
    </main>
  );
}
