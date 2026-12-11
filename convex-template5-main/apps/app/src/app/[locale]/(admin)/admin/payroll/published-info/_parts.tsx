"use client";

import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { Download } from "lucide-react";
import { type ReactNode, useMemo } from "react";
import {
  type Employee,
  MiniSelect,
  type RunItem,
  empCode,
  empName,
  inr,
  periodLabel,
  recentPeriods,
  useEmployeeItems,
} from "../_shared/payroll-screen";

/** greytHR light-blue notice ("Payroll not Published for Dec 2026!"). */
export function Notice({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="w-full rounded-sm bg-[#DCEEFB] px-3 py-2 text-[12px] text-[#3B6FA0] lg:w-[82%]">
      {children}
      {action && <div className="mt-2 pl-24">{action}</div>}
    </div>
  );
}

export function PeriodSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <MiniSelect
      label="Month:"
      value={value}
      onChange={onChange}
      options={recentPeriods().map((p) => ({
        value: p,
        label: periodLabel(p),
      }))}
    />
  );
}

export function PdfButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="flex items-center gap-1 rounded border border-[#3B5BDB] bg-white px-2.5 py-1 text-[12px] font-medium text-[#3B5BDB] hover:bg-[#EEF2FF]"
    >
      <Download className="h-3.5 w-3.5" /> Download As PDF
    </button>
  );
}

/** Two-column employee header grid used on YTD / IT statements. */
export function EmpInfoGrid({ emp, lop }: { emp: Employee; lop?: number }) {
  const rows: [string, string, string, string][] = [
    ["Name", empName(emp), "Employee No", empCode(emp)],
    ["Designation", emp.designation ?? "", "Bank Name", emp.bankName ?? ""],
    [
      "Department",
      emp.department ?? "",
      "Bank Account No",
      emp.bankAccountNumber ?? "",
    ],
    ["Join Date", emp.joiningDate ?? "", "PAN Number", emp.pan ?? ""],
    ["Effective Work Days", "", "PF No", emp.pfMemberId ?? ""],
    ["LOP", (lop ?? 0).toFixed(2), "PF UAN", emp.uan ?? ""],
  ];
  return (
    <table className="w-full border border-[#E4E7EC] bg-white text-[12px]">
      <tbody>
        {rows.map((r) => (
          <tr key={r[0]} className="border-b border-[#EEF0F4]">
            <td className="w-[18%] px-3 py-1 text-right text-[#8A96A8]">
              {r[0]}
            </td>
            <td className="w-[32%] border-r border-[#EEF0F4] px-3 py-1">
              {r[1]}
            </td>
            <td className="w-[18%] px-3 py-1 text-right text-[#8A96A8]">
              {r[2]}
            </td>
            <td className="w-[32%] px-3 py-1">{r[3]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export type Line = { name: string; amount: number };

export function earningsOf(item: RunItem): Line[] {
  return [
    { name: "BASIC", amount: item.basicSalary },
    ...item.allowances.map((a) => ({
      name: a.name.toUpperCase(),
      amount: a.amount,
    })),
  ];
}

export function deductionsOf(item: RunItem): Line[] {
  return [
    ...item.statutoryDeductions.map((d) => ({
      name: d.name,
      amount: d.amount,
    })),
    ...item.customDeductions,
    ...(item.lopDeduction ? [{ name: "LOP", amount: item.lopDeduction }] : []),
    ...(item.loanDeductions ?? []).map((l) => ({
      name: `LOAN (${l.loanType})`,
      amount: l.deductedAmount,
    })),
  ].filter((d) => d.amount);
}

/** Employee payslip, greytHR ESS layout: earnings | deductions + net pay. */
export function PayslipDoc({
  emp,
  item,
  period,
}: {
  emp: Employee;
  item: RunItem;
  period: string;
}) {
  const earn = earningsOf(item);
  const ded = deductionsOf(item);
  const rows = Math.max(earn.length, ded.length);
  return (
    <div className="w-full rounded border border-[#E4E7EC] bg-white p-4 lg:w-[82%]">
      <div className="mb-3 text-center text-[13px] font-semibold">
        Payslip for the month of {periodLabel(period)}
      </div>
      <EmpInfoGrid emp={emp} lop={item.lopDays} />
      <table className="mt-3 w-full border border-[#E4E7EC] text-[12px]">
        <thead>
          <tr className="bg-[#E8ECF3]">
            <th className="px-3 py-1.5 text-left font-medium">Earnings</th>
            <th className="px-3 py-1.5 text-right font-medium">Amount</th>
            <th className="px-3 py-1.5 text-left font-medium">Deductions</th>
            <th className="px-3 py-1.5 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: positional rows
            <tr key={i}>
              <td className="px-3 py-1">{earn[i]?.name}</td>
              <td className="px-3 py-1 text-right">
                {earn[i] && inr(earn[i].amount)}
              </td>
              <td className="px-3 py-1">{ded[i]?.name}</td>
              <td className="px-3 py-1 text-right">
                {ded[i] && inr(ded[i].amount)}
              </td>
            </tr>
          ))}
          <tr className="border-t border-[#E4E7EC] font-semibold">
            <td className="px-3 py-1.5">Total Earnings: INR.</td>
            <td className="px-3 py-1.5 text-right">{inr(item.grossSalary)}</td>
            <td className="px-3 py-1.5">Total Deductions: INR.</td>
            <td className="px-3 py-1.5 text-right">
              {inr(item.totalDeductions)}
            </td>
          </tr>
        </tbody>
      </table>
      <div className="mt-3 text-[12px]">
        Net Pay for the month: <strong>{inr(item.netSalary, true)}</strong>
      </div>
    </div>
  );
}

export type Ws = Id<"workspaces">;

/** One employee's finalized payroll item for a period. */
export function usePeriodItem(
  ws: Ws,
  employeeId: Id<"employees">,
  period: string,
) {
  const periods = useMemo(() => [period], [period]);
  const { loading, byPeriod } = useEmployeeItems(ws, employeeId, periods);
  return { loading, item: byPeriod[period] };
}

export function Loading() {
  return <div className="text-[12px] text-[#8A96A8]">Loading...</div>;
}
