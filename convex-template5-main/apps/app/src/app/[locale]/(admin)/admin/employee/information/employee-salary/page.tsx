"use client";

import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import Link from "next/link";
import { btnOutline, btnPrimary } from "../../../_hr-kit/hr-kit";
import {
  type Employee,
  downloadCsv,
  empName,
  empNo,
  fmtDate,
  money,
} from "../../../payroll/_components/payroll-parity-ui";
import {
  EmployeeRecordPage,
  experience,
  useEmployees,
} from "../../_components/employee-ui";

const monthsBetween = (a: number, b: number) => {
  const x = new Date(a);
  const y = new Date(b);
  return Math.max(
    0,
    (y.getFullYear() - x.getFullYear()) * 12 + y.getMonth() - x.getMonth(),
  );
};

const payoutMonth = (t: number) =>
  new Date(t)
    .toLocaleString("en-US", { month: "short", year: "numeric" })
    .toUpperCase();

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex-1 border-r border-[#E4E7EC] last:border-r-0">
      <p className="bg-[#F5F6F8] py-1.5 text-center text-[11px] font-semibold text-[#394657]">
        {label}
      </p>
      <p className="py-2 text-center text-xs text-[#394657]">{value}</p>
    </div>
  );
}

const th =
  "px-3 py-2 font-semibold text-[11px] text-[#394657] whitespace-nowrap";

function SalaryRecord({ e, ws }: { e: Employee; ws: Id<"workspaces"> }) {
  const history = useQuery(api.salaries.listByEmployee, {
    workspaceId: ws,
    employeeId: e._id,
  });
  const current = useQuery(api.salaries.getCurrentSalaries, {
    workspaceId: ws,
  });
  const { employees } = useEmployees();

  const asc = [...(history ?? [])].reverse();
  const gaps = asc
    .slice(1)
    .map((s, i) => monthsBetween(asc[i]?.effectiveDate ?? 0, s.effectiveDate))
    .sort((a, b) => a - b);
  const median = gaps.length ? gaps[Math.floor(gaps.length / 2)] ?? 0 : 0;
  const last = history?.[0];
  const prev = history?.[1];

  const peers = (employees ?? []).filter(
    (p) =>
      p.status === "active" &&
      (p._id === e._id || (!!e.designation && p.designation === e.designation)),
  );
  const ctcOf = (id: string) => current?.find((s) => s.employeeId === id);
  const peerRows = peers.map((p) => {
    const cur = ctcOf(p._id);
    const before = p._id === e._id ? prev?.grossSalary : undefined;
    return {
      p,
      cur,
      before,
      diff: cur && before !== undefined ? cur.grossSalary - before : undefined,
    };
  });

  const exportPeers = () =>
    downloadCsv("peer-comparison.csv", [
      [
        "Employee Number",
        "Employee Name",
        "Experience",
        "Designation",
        "Last Revision",
        "MONTHLY CTC",
        "Prev MONTHLY CTC",
        "Difference",
      ],
      ...peerRows.map(({ p, cur, before, diff }) => [
        empNo(p),
        empName(p),
        experience(p.joiningDate),
        p.designation ?? "",
        cur ? fmtDate(cur.effectiveDate) : "",
        cur?.grossSalary ?? "",
        before ?? "",
        diff ?? "",
      ]),
    ]);

  return (
    <>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="rounded border border-[#E4E7EC] bg-white">
          <div className="flex border-b border-[#E4E7EC]">
            <Stat
              label="Last Revision"
              value={
                last
                  ? `${monthsBetween(last.effectiveDate, Date.now())} Month`
                  : "-"
              }
            />
            <Stat label="Median Revision Period" value={`${median} Month`} />
            <Stat
              label="Max Revision Period"
              value={`${gaps.length ? Math.max(...gaps) : 0} Month`}
            />
          </div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E4E7EC]">
                <th className={th}>Effective Date</th>
                <th className={th}>Payout Month</th>
                <th className={th}>MONTHLY CTC</th>
                <th className={th}>Designation</th>
                <th className={th}>Department</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF0F4]">
              {(history ?? []).map((s, i) => {
                const older = history?.[i + 1];
                const pct =
                  older?.grossSalary
                    ? ((s.grossSalary - older.grossSalary) /
                        older.grossSalary) *
                      100
                    : 0;
                return (
                  <tr key={s._id}>
                    <td className="px-3 py-2">{fmtDate(s.effectiveDate)}</td>
                    <td className="px-3 py-2">
                      {payoutMonth(s.effectiveDate)}
                    </td>
                    <td className="px-3 py-2">
                      ₹{money(s.grossSalary)}
                      <span className="block text-[10px] text-[#6B7A90]">
                        {pct.toFixed(2)}% (₹
                        {money(
                          s.grossSalary - (older?.grossSalary ?? s.grossSalary),
                        )}
                        )
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      {i === 0 ? e.designation : ""}
                    </td>
                    <td className="px-3 py-2">{i === 0 ? e.department : ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {history?.length === 0 && (
            <p className="py-6 text-center text-xs text-[#6B7A90]">
              No records to view
            </p>
          )}
        </div>
        <div>
          <Link
            href="/admin/payroll/inputs/salary-revisions"
            className={btnPrimary}
          >
            Revise Salary
          </Link>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2">
        <span className="text-[13px] font-semibold text-[#394657]">
          Peer Comparison
        </span>
        <div className="flex gap-2">
          <button type="button" className={btnOutline}>
            Define Peers
          </button>
          <button type="button" onClick={exportPeers} className={btnOutline}>
            Export Excel
          </button>
        </div>
      </div>
      <div className="overflow-x-auto rounded border border-[#E4E7EC] bg-white">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-[#E8ECF3]">
              {[
                "#",
                "Employee Number",
                "Employee Name",
                "Experience",
                "Designation",
                "Last Revision",
                "MONTHLY CTC",
                "Prev MONTHLY CTC",
                "Difference",
              ].map((c) => (
                <th key={c} className={th}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF0F4]">
            {peerRows.map(({ p, cur, before, diff }, i) => (
              <tr key={p._id}>
                <td className="px-3 py-2">{i + 1}</td>
                <td className="px-3 py-2">{empNo(p)}</td>
                <td className="px-3 py-2">{empName(p)}</td>
                <td className="px-3 py-2">{experience(p.joiningDate)}</td>
                <td className="px-3 py-2">{p.designation}</td>
                <td className="px-3 py-2">
                  {cur ? fmtDate(cur.effectiveDate) : ""}
                </td>
                <td className="px-3 py-2">
                  {cur ? `₹${money(cur.grossSalary)}` : ""}
                </td>
                <td className="px-3 py-2">
                  {before !== undefined ? `₹${money(before)}` : ""}
                </td>
                <td className="px-3 py-2">
                  {diff !== undefined ? `₹${money(diff)}` : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function EmployeeSalaryPage() {
  return (
    <EmployeeRecordPage
      title="Employee Salary"
      help={
        <>
          <p>
            The <b>Employee Salary</b> page allows you to filter employees and
            view their <b>Salary Revision History</b>. Select the employee and
            click <b>Revise Salary</b> to revise the salary of employees.
          </p>
          <p>
            You can also <b>Compare the Salary</b> of an employee against their
            peers. Specify who the peers of an employee are by clicking on{" "}
            <b>Define Peers</b>. Click on <b>Export Excel</b> to download the
            data in an Excel file.
          </p>
        </>
      }
    >
      {(e, ws) => <SalaryRecord e={e} ws={ws} />}
    </EmployeeRecordPage>
  );
}
