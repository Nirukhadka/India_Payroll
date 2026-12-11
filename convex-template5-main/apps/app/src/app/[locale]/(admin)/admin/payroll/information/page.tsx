"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import Link from "next/link";
import { useState } from "react";
import {
  DataTable,
  type Employee,
  EmployeeSearchCard,
  EmptyState,
  HelpStrip,
  PayrollPage,
  PrimaryButton,
  downloadCsv,
  empName,
  fmtDate,
  money,
} from "../_components/payroll-parity-ui";

export default function SalaryRevisionHistoryPage() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const [selected, setSelected] = useState<Employee | null>(null);

  const employees = useQuery(api.employees.list, ws ? { workspaceId: ws } : "skip");
  const history = useQuery(
    api.salaries.listByEmployee,
    ws && selected ? { workspaceId: ws, employeeId: selected._id } : "skip",
  );

  // history is newest-first; the "prior" salary of row i is row i+1.
  const rows = (history ?? []).map((s, i, all) => {
    const prior = all[i + 1]?.grossSalary ?? 0;
    const diff = prior ? s.grossSalary - prior : 0;
    return {
      id: s._id,
      effective: fmtDate(s.effectiveDate),
      gross: s.grossSalary,
      basic: s.basicSalary,
      prior,
      diff,
      pct: prior ? (diff / prior) * 100 : 0,
    };
  });

  return (
    <PayrollPage tab="info" subTitle="Salary Revision History">
      <HelpStrip explore="Salary Revision History">
        The <b>Salary Revision History</b> page allows you to filter your
        employees and view their salary revision history. Click{" "}
        <b>Revise Salary</b> to revise the salary of your employees. You can
        also compare the salary of an employee against their peers. To compare,
        specify who the peers of an employee are, by clicking{" "}
        <b>Define Peers</b>. Click <b>Export Excel</b> to download the data in
        an Excel file.
      </HelpStrip>

      <EmployeeSearchCard
        employees={employees}
        selected={selected}
        onSelect={setSelected}
      />

      {selected && (
        <>
          <div className="flex justify-end gap-2">
            <Link
              href="/admin/payroll/inputs"
              className="rounded border border-[#3B5BDB] bg-white px-3 py-1.5 text-xs font-medium text-[#3B5BDB] hover:bg-[#EEF2FF]"
            >
              Revise Salary
            </Link>
            <PrimaryButton
              outline
              disabled={rows.length === 0}
              onClick={() =>
                downloadCsv(`Salary_Revision_History_${empName(selected)}.csv`, [
                  ["Effective From", "Basic", "Gross", "Prior Gross", "Difference", "Percent"],
                  ...rows.map((r) => [
                    r.effective,
                    r.basic,
                    r.gross,
                    r.prior,
                    r.diff,
                    r.pct.toFixed(2),
                  ]),
                ])
              }
            >
              Export Excel
            </PrimaryButton>
          </div>
          <DataTable
            columns={["#", "Effective From", "Basic", "Gross Salary", "Prior Salary", "Difference", "Percent"]}
            total={rows.length}
            minHeight={160}
            empty={<EmptyState title="No records to view" />}
          >
            {rows.map((r, i) => (
              <tr key={r.id}>
                <td className="px-3 py-2">{i + 1}</td>
                <td className="px-3 py-2">{r.effective}</td>
                <td className="px-3 py-2">{money(r.basic)}</td>
                <td className="px-3 py-2">{money(r.gross)}</td>
                <td className="px-3 py-2">{r.prior ? money(r.prior) : "-"}</td>
                <td className="px-3 py-2">{r.prior ? money(r.diff) : "-"}</td>
                <td className="px-3 py-2">{r.prior ? `${r.pct.toFixed(2)}%` : "-"}</td>
              </tr>
            ))}
          </DataTable>
        </>
      )}
    </PayrollPage>
  );
}
