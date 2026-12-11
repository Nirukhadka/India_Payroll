"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { Info, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { downloadCsv, useParityConfig } from "../../_components/payroll-parity-ui";
import {
  Btn,
  Card,
  PayrollPage,
  currentFy,
  empName,
  fyOptions,
  useEmployees,
} from "../ui";

// POI stage derived from the employee's tax declaration status.
const STAGES = [
  ["none", "Yet to be released"],
  ["draft", "Released"],
  ["submitted", "Pending for Review"],
  ["payroll", "Pending for Payroll"],
  ["approved", "Considered for Payroll"],
] as const;

const fyLabel = (fy: string) => `Apr ${fy.slice(0, 4)} - Mar ${Number(fy.slice(0, 4)) + 1}`;

export default function PoiOverviewPage() {
  const { ws, employees } = useEmployees();
  const [fy, setFy] = useState(currentFy());
  const [stage, setStage] = useState<string>("none");
  const [regime, setRegime] = useState("Both");
  const [active, setActive] = useState(true);
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [release, setRelease] = useState(false);
  // POI release status per FY (config "payroll.poi-release.<fy>": employeeId -> released at).
  const released = useParityConfig<Record<string, number>>(`payroll.poi-release.${fy}`, {});
  const decls = useQuery(
    api.declarations.listDeclarations,
    ws ? { workspaceId: ws, financialYear: fy } : "skip",
  );
  const declByEmp = useMemo(
    () => new Map((decls ?? []).map((d) => [d.employeeId as string, d])),
    [decls],
  );

  const pool = (employees ?? []).filter((e) => (e.status === "active") === active);
  // A rejected declaration goes back to the employee, i.e. "Released" again.
  const stageOf = (id: string) => {
    const s = declByEmp.get(id)?.status ?? (released.value[id] ? "draft" : "none");
    return s === "rejected" ? "draft" : s;
  };
  const list = pool.filter((e) => {
    const d = declByEmp.get(e._id);
    return (
      stageOf(e._id) === stage &&
      (regime === "Both" || d?.regime === regime.toLowerCase()) &&
      `${empName(e)} ${e.employeeIdNumber ?? ""}`.toLowerCase().includes(q.toLowerCase())
    );
  });

  return (
    <PayrollPage tab="admin" title="POI Overview">
      <div className="flex justify-end">
        <select
          value={fy}
          onChange={(e) => setFy(e.target.value)}
          aria-label="Financial year"
          className="rounded border border-[#CBD5E0] bg-white px-2 py-1 text-xs"
        >
          {fyOptions().map((f) => (
            <option key={f} value={f}>
              {fyLabel(f)}
            </option>
          ))}
        </select>
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-stretch gap-4">
          <div className="grid flex-1 grid-cols-5 border border-[#E4E7EC]">
            {STAGES.map(([k, l]) => (
              <button
                key={k}
                type="button"
                onClick={() => setStage(k)}
                className={`border-b-2 py-2 text-center text-[11px] ${
                  stage === k ? "border-[#3B5BDB] text-[#1F2937]" : "border-transparent text-[#8A94A6]"
                }`}
              >
                {l}
                <div className="text-xs font-semibold">
                  {pool.filter((e) => stageOf(e._id) === k).length}
                </div>
              </button>
            ))}
          </div>
          <div className="rounded border border-[#3B5BDB] px-3 py-2 text-[11px]">
            <div className="font-semibold text-[#3B5BDB]">Re-Release Requests</div>
            <div className="flex items-center gap-1 text-[#5A6A7C]">
              <Info className="h-3 w-3" /> You have 0 pending request(s)
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <label className="space-y-1 text-[11px] text-[#5A6A7C]">
            <div>Filter employees as per regime</div>
            <select
              value={regime}
              onChange={(e) => setRegime(e.target.value)}
              className="w-40 rounded border border-[#CBD5E0] bg-white px-2 py-1 text-xs text-[#394657]"
            >
              {["Both", "Old", "New"].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <div className="flex overflow-hidden rounded border border-[#3B5BDB] text-xs">
            {[true, false].map((a) => (
              <button
                key={String(a)}
                type="button"
                onClick={() => setActive(a)}
                className={`px-3 py-1 ${active === a ? "bg-[#3B5BDB] text-white" : "text-[#3B5BDB]"}`}
              >
                {a ? "Active" : "Resigned"}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-2 flex justify-end">
          <Btn
            disabled={list.length === 0}
            onClick={() =>
              downloadCsv(`poi-overview-${fy}.csv`, [
                ["Employee No", "Name", "Stage"],
                ...list.map((e) => [
                  e.employeeIdNumber ?? "",
                  empName(e),
                  STAGES.find(([k]) => k === stageOf(e._id))?.[1] ?? "",
                ]),
              ])
            }
          >
            Excel Export
          </Btn>
        </div>

        <div className="mt-3 grid gap-4 lg:grid-cols-[3fr_2fr]">
          <div className="rounded border border-[#E4E7EC]">
            <div className="flex items-center justify-between px-3 py-2 text-xs">
              <span>{list.length} records</span>
              <label className="flex items-center gap-1 rounded border border-[#CBD5E0] px-2 py-1">
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Enter Emp. Name or ID"
                  className="w-44 text-xs outline-none"
                />
                <Search className="h-3 w-3 text-slate-400" />
              </label>
            </div>
            <div className="flex items-center gap-2 bg-[#EEF1F6] px-3 py-2 text-xs text-[#5A6A7C]">
              <input
                type="checkbox"
                aria-label="Select all"
                checked={list.length > 0 && selected.size === list.length}
                onChange={(e) => setSelected(e.target.checked ? new Set(list.map((x) => x._id)) : new Set())}
              />
              Employee Name
            </div>
            <div className="max-h-[50vh] overflow-auto">
              {list.map((e) => (
                <label key={e._id} className="flex items-center gap-2 border-t border-[#EEF1F6] px-3 py-2.5 text-xs">
                  <input
                    type="checkbox"
                    checked={selected.has(e._id)}
                    onChange={() =>
                      setSelected((s) => {
                        const n = new Set(s);
                        n.has(e._id) ? n.delete(e._id) : n.add(e._id);
                        return n;
                      })
                    }
                  />
                  {empName(e)}
                  <span className="text-[#8A94A6]">(#{e.employeeIdNumber ?? ""})</span>
                </label>
              ))}
              {employees !== undefined && list.length === 0 && (
                <p className="py-12 text-center text-xs text-[#8A94A6]">No records to view</p>
              )}
            </div>
          </div>
          <div className="h-fit rounded border border-[#E4E7EC] text-xs">
            <div className="border-b border-[#E4E7EC] px-3 py-2">
              <b>{selected.size}</b> Employees Selected
            </div>
            <label className="flex items-center gap-2 px-3 py-3">
              <input
                type="checkbox"
                checked={release}
                onChange={(e) => setRelease(e.target.checked)}
              />{" "}
              Release
            </label>
            <div className="flex justify-center pb-3">
              <Btn
                primary
                disabled={selected.size === 0}
                onClick={async () => {
                  const next = { ...released.value };
                  for (const id of selected) {
                    if (release) next[id] = Date.now();
                    else delete next[id];
                  }
                  await released.save(next);
                  setSelected(new Set());
                }}
              >
                Submit
              </Btn>
            </div>
          </div>
        </div>
      </Card>
    </PayrollPage>
  );
}
