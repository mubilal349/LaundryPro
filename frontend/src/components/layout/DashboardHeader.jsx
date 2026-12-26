import { UserButton } from "@clerk/react";
import BrandLogo from "../common/BrandLogo";

export default function DashboardHeader() {
  return (
    <header className="sticky top-0 z-40 h-20 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-5 lg:px-8">
        <BrandLogo />

        <div className="flex items-center gap-4">
          <span className="hidden text-sm font-medium text-slate-600 sm:block">
            My Account
          </span>
          <UserButton />
        </div>
      </div>
    </header>
  );
}
