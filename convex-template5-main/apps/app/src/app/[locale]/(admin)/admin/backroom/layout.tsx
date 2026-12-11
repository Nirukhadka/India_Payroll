"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { type MenuGroup, ModuleHeader } from "../_hr-kit/hr-kit";

const MENUS: MenuGroup[] = [
  { label: "Minor Puppetry", items: [{ label: "Update Employee Info", href: "/admin/backroom/update-employee-info" }] },
  { label: "Payroll Tools", items: [{ label: "Payroll Inputs Cleanup", href: "/admin/backroom/payroll-inputs-cleanup" }] },
  {
    label: "Income Tax Utils",
    items: [
      { label: "IT Carry Forward", href: "/admin/backroom/it-carry-forward" },
      { label: "Recalculate Income Tax", href: "/admin/backroom/it-recalculate" },
    ],
  },
  { label: "System Log", items: [{ label: "Email Log", href: "/admin/backroom/email-log" }] },
];

/** Sys Admin Backroom header (shared by every backroom screen). */
export default function BackroomLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const crumb =
    MENUS.flatMap((m) => m.items).find((i) => pathname.endsWith(i.href))?.label ?? "Sys Admin Backroom";
  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F5F6F8] text-slate-800">
      <ModuleHeader appName="Sys Admin Backroom" menus={MENUS} crumb={crumb} />
      <div className="space-y-4 px-4 py-4 pb-16 sm:px-6">{children}</div>
    </div>
  );
}
