import DashboardHeader from "../components/layout/DashboardHeader";
import WelcomeSection from "../components/dashboard/WelcomeSection";
import TokenGenerator from "../components/dashboard/TokenGenerator";
import AccountInformation from "../components/dashboard/AccountInformation";

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardHeader />

      <main className="mx-auto max-w-7xl px-5 py-10 lg:px-8 lg:py-12">
        <WelcomeSection />

        <div className="grid grid-cols-1 gap-6">
          <TokenGenerator />
          <AccountInformation />
        </div>
      </main>
    </div>
  );
}
