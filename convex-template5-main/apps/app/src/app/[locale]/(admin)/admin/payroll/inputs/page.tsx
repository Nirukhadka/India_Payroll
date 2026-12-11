"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import {
  type Employee,
  EmployeeSearchCard,
  EmptyState,
  HelpStrip,
  PayrollPage,
  currentPeriod,
  fmtDate,
  money,
  periodLabel,
} from "../_components/payroll-parity-ui";

export default function PayrollSalaryPage() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const [selected, setSelected] = useState<Employee | null>(null);
  const period = currentPeriod();

  const employees = useQuery(api.employees.list, ws ? { workspaceId: ws } : "skip");
  const history = useQuery(
    api.salaries.listByEmployee,
    ws && selected ? { workspaceId: ws, employeeId: selected._id } : "skip",
  );
  const runs = useQuery(api.payroll.listRuns, ws ? { workspaceId: ws } : "skip");
  const run = runs?.find((r) => r.periodMonth === period);
  const runDetails = useQuery(
    api.payroll.getRunDetails,
    ws && run && selected ? { workspaceId: ws, payrollRunId: run._id } : "skip",
  );
  const item = runDetails?.items.find((i) => i.employeeId === selected?._id);
  const salary = history?.[0];

  const earnings = salary
    ? [{ name: "Basic", amount: salary.basicSalary }, ...salary.allowances]
    : [];
  const deductions = item
    ? [...item.statutoryDeductions, ...item.customDeductions]
    : (salary?.deductions ?? []);
  const totalDeduction = item
    ? item.totalDeductions
    : deductions.reduce((s, d) => s + d.amount, 0);

  return (
    <PayrollPage tab="inputs" subTitle="Salary">
      <HelpStrip explore="Salary">
        The <b>Salary</b> page provides information on an employee&apos;s salary
        such as Net pay, Gross, Total deduction, and Loss of pay for the
        selected payroll month. The page enables you to add/revise an
        employee&apos;s salary, edit the values of salary components, and
        process the revised salary.
      </HelpStrip>

      <EmployeeSearchCard
        employees={employees}
        selected={selected}
        onSelect={setSelected}
      />

      <div className="rounded border border-[#E4E7EC] bg-white">
        {!selected ? (
          <EmptyState
            title="Get going!"
            subtitle="When you select an employee, salary details will show up here"
          />
        ) : history === undefined ? (
          <p className="p-6 text-xs text-[#6B7A90]">Loading...</p>
        ) : !salary ? (
          <EmptyState
            title="No records to view"
            subtitle="Salary has not been defined for this employee"
          />
        ) : (
          <div className="p-5">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                ["Net Pay", item ? money(item.netSalary) : money(salary.grossSalary - totalDeduction)],
                ["Gross", money(item?.grossSalary ?? salary.grossSalary)],
                ["Total Deduction", money(totalDeduction)],
                ["Loss of Pay", `${item?.lopDays ?? 0} days`],
              ].map(([label, value]) => (
                <div key={label} className="rounded border border-[#E4E7EC] px-4 py-3">
                  <p className="text-[11px] text-[#6B7A90]">{label}</p>
                  <p className="mt-1 text-base font-semibold text-[#1F2D3D]">{value}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-[#6B7A90]">
              Effective from {fmtDate(salary.effectiveDate)} ·{" "}
              {item
                ? `Payroll ${periodLabel(period)}`
                : `Payroll for ${periodLabel(period)} not yet processed`}
            </p>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {[
                ["Earnings", earnings],
                ["Deductions", deductions],
              ].map(([title, list]) => (
                <div key={title as string} className="rounded border border-[#E4E7EC]">
                  <p className="bg-[#E8ECF3] px-3 py-2 text-xs font-medium">{title as string}</p>
                  {(list as { name: string; amount: number }[]).length === 0 ? (
                    <p className="px-3 py-3 text-xs text-[#6B7A90]">No records to view</p>
                  ) : (
                    (list as { name: string; amount: number }[]).map((c) => (
                      <div
                        key={c.name}
                        className="flex justify-between border-t border-[#EEF0F4] px-3 py-2 text-xs"
                      >
                        <span>{c.name}</span>
                        <span>{money(c.amount)}</span>
                      </div>
                    ))
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </PayrollPage>
  );
}
