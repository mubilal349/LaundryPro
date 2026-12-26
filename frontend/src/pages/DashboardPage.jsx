import DashboardHeader from "../components/layout/DashboardHeader";
import WelcomeSection from "../components/dashboard/WelcomeSection";
import TokenGenerator from "../components/dashboard/TokenGenerator";
import AccountInformation from "../components/dashboard/AccountInformation";
import ThemeToggle from "../components/layout/ThemeToggle";

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100">
      <DashboardHeader />

      <main className="mx-auto max-w-7xl px-5 py-8 lg:px-8 lg:py-10">
        {/* Dashboard actions */}
        <div className="mb-6 flex items-center justify-end">
          <ThemeToggle />
        </div>

        {/* Welcome section */}
        <WelcomeSection />

        {/* Dashboard content */}
        <div className="mt-8 grid grid-cols-1 gap-6">
          <TokenGenerator />
          <AccountInformation />
        </div>
      </main>
    </div>
  );
}
