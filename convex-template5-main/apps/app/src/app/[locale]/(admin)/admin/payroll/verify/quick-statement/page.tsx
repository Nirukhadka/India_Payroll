"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import Link from "next/link";
import { useState } from "react";
import {
  DataTable,
  EmptyState,
  FilterSelect,
  HelpStrip,
  PayrollPage,
  PrimaryButton,
  currentPeriod,
  downloadCsv,
  empNo,
  fmtDate,
  money,
  periodLabel,
} from "../../_components/payroll-parity-ui";

export default function QuickSalaryStatementPage() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const [status, setStatus] = useState("all");
  const [department, setDepartment] = useState("all");

  const employees = useQuery(api.employees.list, ws ? { workspaceId: ws } : "skip");
  const runs = useQuery(api.payroll.listRuns, ws ? { workspaceId: ws } : "skip");
  // Latest run for the current payroll month (or the most recent before it).
  const period = currentPeriod();
  const run = runs
    ?.filter((r) => r.periodMonth <= period)
    .sort((a, b) => b.periodMonth.localeCompare(a.periodMonth))[0];
  const details = useQuery(
    api.payroll.getRunDetails,
    ws && run ? { workspaceId: ws, payrollRunId: run._id } : "skip",
  );

  const empById = new Map((employees ?? []).map((e) => [e._id as string, e]));
  const [y, m] = (run?.periodMonth ?? period).split("-").map(Number);
  const daysInMonth = new Date(y ?? 0, m ?? 1, 0).getDate();

  const items = (details?.items ?? []).filter((i) => {
    const e = empById.get(i.employeeId);
    return (
      (status === "all" || e?.status === status) &&
      (department === "all" || i.department === department)
    );
  });
  const allowanceNames = [...new Set(items.flatMap((i) => i.allowances.map((a) => a.name)))];
  const deductionNames = [
    ...new Set(
      items.flatMap((i) => [...i.statutoryDeductions, ...i.customDeductions].map((d) => d.name)),
    ),
  ];
  const departments = [...new Set((details?.items ?? []).map((i) => i.department))];

  const columns = [
    "#", "EMPLOYEE NO", "NAME", "JOIN DATE", "DAYS IN MONTH", "EMP EFFECTIVE WORKDAYS", "BASIC",
    ...allowanceNames.map((n) => n.toUpperCase()), "GROSS",
    ...deductionNames.map((n) => n.toUpperCase()), "TOTAL DEDUCTIONS", "NET PAY",
  ];
  const rowValues = (i: (typeof items)[number], idx: number) => {
    const e = empById.get(i.employeeId);
    const ded = [...i.statutoryDeductions, ...i.customDeductions];
    return [
      idx + 1, empNo(e), i.employeeName, fmtDate(e?.joiningDate), daysInMonth.toFixed(2),
      (daysInMonth - i.lopDays).toFixed(2), money(i.basicSalary),
      ...allowanceNames.map((n) => money(i.allowances.find((a) => a.name === n)?.amount)),
      money(i.grossSalary),
      ...deductionNames.map((n) => money(ded.find((d) => d.name === n)?.amount)),
      money(i.totalDeductions), money(i.netSalary),
    ];
  };

  return (
    <PayrollPage tab="verify" subTitle="Quick Salary Statement">
      <HelpStrip explore="Quick Salary Statement">
        After the Payroll for the selected month is run, greytHR provides a
        snapshot of employees&apos; salary statements on the{" "}
        <b>Quick Salary Statement</b> page. You can further customize the list
        and download it as a spreadsheet.
      </HelpStrip>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <FilterSelect
            label="Category"
            value={department}
            onChange={setDepartment}
            options={[{ value: "all", label: "All" }, ...departments.map((d) => ({ value: d, label: d }))]}
          />
          <FilterSelect
            label="Employment Status"
            value={status}
            onChange={setStatus}
            options={[
              { value: "all", label: "All" },
              { value: "active", label: "Active" },
              { value: "inactive", label: "Inactive" },
            ]}
          />
          <FilterSelect
            label="Employee Filter"
            value="all"
            onChange={() => {}}
            options={[{ value: "all", label: "All" }]}
          />
        </div>
        <div className="flex gap-2">
          <Link
            href="/admin/payroll/differences"
            className="rounded border border-[#3B5BDB] bg-white px-3 py-1.5 text-xs font-medium text-[#3B5BDB] hover:bg-[#EEF2FF]"
          >
            Compare Monthly Salary Statement
          </Link>
          <PrimaryButton
            outline
            disabled={items.length === 0}
            onClick={() =>
              downloadCsv(`Quick_Salary_Statement_${run?.periodMonth ?? period}.csv`, [
                columns,
                ...items.map(rowValues),
              ])
            }
          >
            Export to Excel
          </PrimaryButton>
        </div>
      </div>
      {run && run.periodMonth !== period && (
        <p className="text-[11px] text-[#6B7A90]">
          Payroll for {periodLabel(period)} has not been run. Showing{" "}
          {periodLabel(run.periodMonth)}.
        </p>
      )}

      <DataTable
        columns={columns}
        total={items.length}
        minHeight={0}
        empty={
          runs !== undefined && (!run || details !== undefined) ? (
            <EmptyState title="No records to view" />
          ) : (
            <p className="p-6 text-xs text-[#6B7A90]">Loading...</p>
          )
        }
      >
        {items.map((i, idx) => (
          <tr key={i._id}>
            {rowValues(i, idx).map((v, c) => (
              <td
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed column order
                key={c}
                className={`whitespace-nowrap px-3 py-2 ${c > 3 ? "text-right" : ""}`}
              >
                {v}
              </td>
            ))}
          </tr>
        ))}
      </DataTable>
    </PayrollPage>
  );
}
