import { useState } from "react";

import DashboardSidebar from "./DashboardSidebar";
import DashboardHeader from "../layout/DashboardHeader";
import BackToTop from "../common/BackToTop";

export default function DashboardLayout({ children }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  function closeSidebar() {
    setIsSidebarOpen(false);
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100">
      <DashboardSidebar isOpen={isSidebarOpen} onClose={closeSidebar} />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <DashboardHeader onMenuClick={() => setIsSidebarOpen(true)} />

        <main className="w-full flex-1 px-5 py-8 sm:px-7 lg:px-10 lg:py-10">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>

      <BackToTop />
    </div>
  );
}
