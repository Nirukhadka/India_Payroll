"use client";

import { usePathname } from "next/navigation";
import { SystemSettingsHeader } from "./system-settings-header";

interface SystemSettingsLayoutProps {
  children: React.ReactNode;
}

export default function SystemSettingsLayout({
  children,
}: SystemSettingsLayoutProps) {
  const pathname = usePathname();

  let currentPageTitle = "Company Settings";
  if (pathname?.includes("/general/preferences")) {
    currentPageTitle = "General Options";
  } else if (pathname?.includes("/general/lov")) {
    currentPageTitle = "List of Values";
  } else if (pathname?.includes("/general/bank-branch")) {
    currentPageTitle = "Bank Branch";
  } else if (pathname?.includes("/general/company-bank")) {
    currentPageTitle = "Company Bank Details";
  } else if (pathname?.includes("/general/state")) {
    currentPageTitle = "States";
  } else if (pathname?.includes("/employee/emp-no-series")) {
    currentPageTitle = "Employee No Series";
  } else if (pathname?.includes("/employee/transitiongroup")) {
    currentPageTitle = "Category Group";
  } else if (pathname?.includes("/employee/positions")) {
    currentPageTitle = "Employee Positions";
  } else if (pathname?.includes("/employee/leaving-reason")) {
    currentPageTitle = "Leaving Reasons";
  } else if (pathname?.includes("/employee/asset-group-settings")) {
    currentPageTitle = "Asset Group Settings";
  } else if (pathname?.includes("/employee/dirconfig")) {
    currentPageTitle = "Employee Directory Config";
  } else if (pathname?.includes("/employee/preferences")) {
    currentPageTitle = "Employee Options";
  } else if (pathname?.includes("/employee")) {
    currentPageTitle = "Employee Hub";
  } else if (pathname?.includes("/payroll")) {
    currentPageTitle = "Payroll Options";
  } else if (pathname?.includes("/income-tax")) {
    currentPageTitle = "Income Tax Options";
  } else if (pathname?.includes("/leave")) {
    currentPageTitle = "Leave Options";
  } else if (pathname?.includes("/integrations")) {
    currentPageTitle = "Event Notifications";
  }

  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] text-slate-800 antialiased select-none pb-20">
      {/* Exact single-row header + greytHR secondary bar */}
      <SystemSettingsHeader currentPageTitle={currentPageTitle} />

      <main className="mx-auto max-w-7xl px-6 py-6">{children}</main>
    </div>
  );
}
