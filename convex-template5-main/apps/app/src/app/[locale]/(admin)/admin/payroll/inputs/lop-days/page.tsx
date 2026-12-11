"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { CalendarX } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  DataTable,
  EmptyState,
  PayrollPage,
  empNo,
  money,
} from "../../_components/payroll-parity-ui";

const TABS = ["LOP", "LOP Reversal", "Retrospective LOP"] as const;

export default function EmployeeLopDaysPage() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const [tab, setTab] = useState<(typeof TABS)[number]>("LOP");

  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const days = new Date(y, m + 1, 0).getDate();
  const mm = String(m + 1).padStart(2, "0");

  const employees = useQuery(api.employees.list, ws ? { workspaceId: ws } : "skip");
  const lop = useQuery(
    api.lop.calculateLOP,
    ws && tab === "LOP"
      ? {
          workspaceId: ws,
          startDate: `${y}-${mm}-01`,
          endDate: `${y}-${mm}-${days}`,
          daysInPeriod: days,
        }
      : "skip",
  );
  const empById = new Map((employees ?? []).map((e) => [e._id as string, e]));
  const rows = tab === "LOP" ? (lop?.employeeSummary ?? []).filter((r) => r.lopDays > 0) : [];

  return (
    <PayrollPage tab="inputs" subTitle="Employee LOP Days">
      <div className="flex gap-6 border-b border-[#E4E7EC] text-xs">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`-mb-px border-b-2 pb-2 ${
              tab === t
                ? "border-[#3B5BDB] font-medium text-[#3B5BDB]"
                : "border-transparent text-[#394657]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3 rounded border border-[#E4E7EC] bg-gradient-to-r from-[#F5F7FF] to-white px-4 py-3 text-xs">
        <CalendarX className="h-5 w-5 text-[#3B5BDB]" />
        Loss of Pay (LOP) is when salary is reduced for unpaid days.
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title={`No ${tab} records found`}
          subtitle="Add Loss of Pay (LOP) details to record unpaid days and ensure accurate salary processing."
        >
          <Link
            href="/admin/attendance"
            className="rounded-full bg-[#3B5BDB] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#2F4AC0]"
          >
            Add LOP Days
          </Link>
        </EmptyState>
      ) : (
        <DataTable
          columns={["#", "Employee No", "Employee Name", "Gross Salary", "LOP Days", "Per Day", "LOP Amount"]}
          total={rows.length}
        >
          {rows.map((r, i) => (
            <tr key={r.employeeId}>
              <td className="px-3 py-2">{i + 1}</td>
              <td className="px-3 py-2">{empNo(empById.get(r.employeeId))}</td>
              <td className="px-3 py-2">{r.employeeName}</td>
              <td className="px-3 py-2">{money(r.grossSalary)}</td>
              <td className="px-3 py-2">{r.lopDays}</td>
              <td className="px-3 py-2">{money(r.dailyRate)}</td>
              <td className="px-3 py-2">{money(r.deductionAmount)}</td>
            </tr>
          ))}
        </DataTable>
      )}
    </PayrollPage>
  );
}
