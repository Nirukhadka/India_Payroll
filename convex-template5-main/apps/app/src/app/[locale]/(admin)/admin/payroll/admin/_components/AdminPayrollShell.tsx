"use client";

import { PayrollHeader } from "../../payroll-header";
import type { ReactNode } from "react";

export function AdminPayrollShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <PayrollHeader currentTab="admin" currentSubTitle={title} />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-16">
        <h2 className="text-sm font-bold text-slate-900">{title}</h2>
        {children}
      </div>
    </div>
  );
}
