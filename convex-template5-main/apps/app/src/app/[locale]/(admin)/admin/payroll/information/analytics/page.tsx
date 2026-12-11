"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { Info } from "lucide-react";
import { useMemo, useState } from "react";
import {
  DataTable,
  HelpStrip,
  PayrollPage,
  PrimaryButton,
  downloadCsv,
  empName,
  empNo,
  money,
} from "../../_components/payroll-parity-ui";

const MONTH_MS = 1000 * 60 * 60 * 24 * 30.44;

function monthsSince(t: number) {
  return Math.max(0, Math.floor((Date.now() - t) / MONTH_MS));
}

export default function SalaryRevisionAnalyticsPage() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const [mode, setMode] = useState<"not" | "revised">("not");
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(12);

  const employees = useQuery(
    api.employees.list,
    ws ? { workspaceId: ws, status: "active" } : "skip",
  );
  const revisions = useQuery(
    api.payrollRevisionsHelper.listSalaryRevisions,
    ws ? { workspaceId: ws } : "skip",
  );

  const rows = useMemo(() => {
    const lastRevision = new Map<string, NonNullable<typeof revisions>[number]>();
    for (const r of revisions ?? []) {
      if (r.status !== "approved") continue;
      const prev = lastRevision.get(r.employeeId);
      if (!prev || r.effectiveDate > prev.effectiveDate) lastRevision.set(r.employeeId, r);
    }
    return (employees ?? []).map((e) => {
      const rev = lastRevision.get(e._id);
      const joined = e.joiningDate ? new Date(e.joiningDate).getTime() : e._creationTime;
      const since = monthsSince(rev ? new Date(rev.effectiveDate).getTime() : joined);
      const diff = rev ? rev.revisedGrossSalary - rev.previousGrossSalary : 0;
      return {
        e,
        rev,
        since,
        experience: monthsSince(joined),
        diff,
        pct: rev?.previousGrossSalary ? (diff / rev.previousGrossSalary) * 100 : 0,
      };
    });
  }, [employees, revisions]);

  // Not Revised: last revision (or joining) falls between from..to months ago.
  // Revised: an approved revision happened within the last `to` months.
  const filtered = rows.filter((r) =>
    mode === "not"
      ? r.since >= from && r.since <= to
      : Boolean(r.rev) && r.since <= to,
  );
  const gaps = rows.map((r) => r.since).sort((a, b) => a - b);
  const longest = gaps.at(-1) ?? 0;
  const median = gaps.length ? (gaps[Math.floor((gaps.length - 1) / 2)] ?? 0) : 0;

  return (
    <PayrollPage tab="info" subTitle="Salary Revision Analytics">
      <HelpStrip explore="Salary Revision Analytics">
        The <b>Salary Revision Analytics</b> page lets you quickly see which
        employees did <b>NOT</b> get a salary revision in the last 1 to 30
        months. You can easily flip the question and ask who are the people who
        had a salary revision in a given period by using the <b>Revised</b> and{" "}
        <b>Not Revised</b> buttons. Use the slider control to adjust the period
        for which you want the revision data.
      </HelpStrip>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="w-[460px] max-w-full">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-[#1F2D3D]">
              Revision {mode === "not" ? "not done" : "done"} between{" "}
              <span className="text-[#F59F00]">
                {from} to {to} months
              </span>
            </p>
            <div className="flex overflow-hidden rounded border border-[#CFD7E3] text-xs">
              <button
                type="button"
                onClick={() => setMode("not")}
                className={`px-2.5 py-1 ${mode === "not" ? "bg-[#3B5BDB] text-white" : "bg-white"}`}
              >
                Not Revised
              </button>
              <button
                type="button"
                onClick={() => setMode("revised")}
                className={`px-2.5 py-1 ${mode === "revised" ? "bg-[#3B5BDB] text-white" : "bg-white"}`}
              >
                Revised
              </button>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs">
            <input
              type="range"
              min={1}
              max={30}
              value={from}
              onChange={(e) => setFrom(Math.min(Number(e.target.value), to))}
              className="flex-1 accent-[#3B5BDB]"
              aria-label="From months"
            />
            <input
              type="range"
              min={1}
              max={30}
              value={to}
              onChange={(e) => setTo(Math.max(Number(e.target.value), from))}
              className="flex-1 accent-[#3B5BDB]"
              aria-label="To months"
            />
          </div>
        </div>
        <div className="flex gap-2">
          {[
            ["Longest Revision", longest],
            ["Median Revision", median],
          ].map(([label, v]) => (
            <div key={label} className="w-52 rounded border border-[#E4E7EC] bg-white px-3 py-2">
              <p className="flex items-center gap-1 text-[11px] text-[#6B7A90]">
                {label} <Info className="h-3 w-3" />
              </p>
              <p className="mt-1 text-sm font-semibold">{v} months</p>
            </div>
          ))}
        </div>
      </div>

      <DataTable
        columns={["#", "Employee Number", "Name", "Experience", "Designation", "Department", "Revised Salary", "Prior Salary", "Difference", "Percent"]}
        total={filtered.length}
      >
        {filtered.map((r, i) => (
          <tr key={r.e._id}>
            <td className="px-3 py-2">{i + 1}</td>
            <td className="px-3 py-2">{empNo(r.e)}</td>
            <td className="px-3 py-2">{empName(r.e)}</td>
            <td className="px-3 py-2">{r.experience} months</td>
            <td className="px-3 py-2">{r.e.designation ?? ""}</td>
            <td className="px-3 py-2">{r.e.department ?? ""}</td>
            <td className="px-3 py-2">{r.rev ? money(r.rev.revisedGrossSalary) : ""}</td>
            <td className="px-3 py-2">{r.rev ? money(r.rev.previousGrossSalary) : ""}</td>
            <td className="px-3 py-2">{r.rev ? money(r.diff) : ""}</td>
            <td className="px-3 py-2">{r.rev ? `${r.pct.toFixed(2)}%` : ""}</td>
          </tr>
        ))}
      </DataTable>
      <div className="flex justify-end">
        <PrimaryButton
          outline
          disabled={filtered.length === 0}
          onClick={() =>
            downloadCsv("Salary_Revision_Analytics.csv", [
              ["Employee Number", "Name", "Designation", "Department", "Revised Salary", "Prior Salary", "Difference", "Percent"],
              ...filtered.map((r) => [
                empNo(r.e),
                empName(r.e),
                r.e.designation ?? "",
                r.e.department ?? "",
                r.rev?.revisedGrossSalary ?? "",
                r.rev?.previousGrossSalary ?? "",
                r.rev ? r.diff : "",
                r.rev ? r.pct.toFixed(2) : "",
              ]),
            ])
          }
        >
          Export Excel
        </PrimaryButton>
      </div>
    </PayrollPage>
  );
}
