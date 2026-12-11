"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { Pencil } from "lucide-react";
import { useState } from "react";
import {
  DataTable,
  EmptyState,
  HelpStrip,
  PayrollPage,
  PrimaryButton,
  currentPeriod,
  downloadCsv,
  empName,
  empNo,
  money,
  useParityRecords,
} from "../../_components/payroll-parity-ui";

// greytHR's two built-in public statements.
const STATEMENTS = ["CTC Report", "Salary Register"] as const;
type Statement = (typeof STATEMENTS)[number];
const BASE_COLUMNS: Record<Statement, string[]> = {
  "CTC Report": ["#", "Employee No", "Name", "Department", "Monthly Gross", "Annual CTC"],
  "Salary Register": ["#", "Employee No", "Name", "Department", "Gross", "LOP Days", "Total Deductions", "Net Pay"],
};
// Custom statements: saved definitions (parityRecords "payroll.statement") = base statement + chosen columns.
type Def = { name: string; base: Statement; columns: string[]; isPublic: boolean };

export default function PayrollStatementPage() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const [openName, setOpenName] = useState<string | null>(null);
  const [draft, setDraft] = useState<Def | null>(null);
  const [editingId, setEditingId] = useState<Id<"parityRecords">>();
  const custom = useParityRecords<Def>("payroll.statement");
  const defs: (Def & { id?: Id<"parityRecords"> })[] = [
    ...STATEMENTS.map((s) => ({ name: s, base: s, columns: BASE_COLUMNS[s], isPublic: true })),
    ...(custom.rows ?? []).map((r) => ({ ...r.data, id: r._id })),
  ];
  const def = defs.find((d) => d.name === openName);
  const open = def?.base ?? null;

  const employees = useQuery(api.employees.list, ws && open ? { workspaceId: ws } : "skip");
  const salaries = useQuery(
    api.salaries.getCurrentSalaries,
    ws && open === "CTC Report" ? { workspaceId: ws } : "skip",
  );
  const runs = useQuery(
    api.payroll.listRuns,
    ws && open === "Salary Register" ? { workspaceId: ws } : "skip",
  );
  const period = currentPeriod();
  const run = runs
    ?.filter((r) => r.periodMonth <= period)
    .sort((a, b) => b.periodMonth.localeCompare(a.periodMonth))[0];
  const details = useQuery(
    api.payroll.getRunDetails,
    ws && run && open === "Salary Register" ? { workspaceId: ws, payrollRunId: run._id } : "skip",
  );
  const empById = new Map((employees ?? []).map((e) => [e._id as string, e]));

  let columns: string[] = open ? BASE_COLUMNS[open] : [];
  let rows: (string | number)[][] = [];
  if (open === "CTC Report") {
    rows = (salaries ?? []).map((s, i) => {
      const e = empById.get(s.employeeId);
      return [i + 1, empNo(e), empName(e), e?.department ?? "", money(s.grossSalary), money(s.grossSalary * 12)];
    });
  } else if (open === "Salary Register") {
    rows = (details?.items ?? []).map((it, i) => [
      i + 1, empNo(empById.get(it.employeeId)), it.employeeName, it.department,
      money(it.grossSalary), it.lopDays, money(it.totalDeductions), money(it.netSalary),
    ]);
  }
  if (def?.columns.length) {
    const idx = columns.map((c, i) => (c === "#" || def.columns.includes(c) ? i : -1)).filter((i) => i >= 0);
    columns = idx.map((i) => columns[i] as string);
    rows = rows.map((r) => idx.map((i) => r[i] as string | number));
  }

  return (
    <PayrollPage tab="verify" subTitle="Payroll Statement">
      <HelpStrip explore="Payroll Statement">
        You can create a customized payroll report as per your need from the{" "}
        <b>Payroll Statement</b> page. Click <b>Add Statement</b> to create a new
        statement.
      </HelpStrip>

      <div className="max-w-[900px] space-y-2">
        <div className="flex justify-end">
          <PrimaryButton
            outline
            onClick={() => setDraft({ name: "", base: "CTC Report", columns: BASE_COLUMNS["CTC Report"], isPublic: true })}
          >
            Add Statement
          </PrimaryButton>
        </div>
        {draft && (
          <div className="space-y-2 rounded border border-[#E4E7EC] bg-white p-3 text-xs">
            <div className="flex flex-wrap gap-3">
              <input
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="Statement name"
                className="w-56 rounded border border-[#CFD7E3] px-2 py-1"
              />
              <select
                value={draft.base}
                onChange={(e) => {
                  const base = e.target.value as Statement;
                  setDraft({ ...draft, base, columns: BASE_COLUMNS[base] });
                }}
                className="rounded border border-[#CFD7E3] px-2 py-1"
              >
                {STATEMENTS.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={draft.isPublic}
                  onChange={(e) => setDraft({ ...draft, isPublic: e.target.checked })}
                />
                Public
              </label>
            </div>
            <div className="flex flex-wrap gap-3">
              {BASE_COLUMNS[draft.base]
                .filter((c) => c !== "#")
                .map((c) => (
                  <label key={c} className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={draft.columns.includes(c)}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          columns: e.target.checked ? [...draft.columns, c] : draft.columns.filter((x) => x !== c),
                        })
                      }
                    />
                    {c}
                  </label>
                ))}
            </div>
            <div className="flex gap-2">
              <PrimaryButton
                disabled={!draft.name.trim() || defs.some((d) => d.name === draft.name.trim() && d.id !== editingId)}
                onClick={async () => {
                  if (await custom.save({ ...draft, name: draft.name.trim() }, { id: editingId })) {
                    setDraft(null);
                    setEditingId(undefined);
                  }
                }}
              >
                Save
              </PrimaryButton>
              <PrimaryButton
                outline
                onClick={() => {
                  setDraft(null);
                  setEditingId(undefined);
                }}
              >
                Cancel
              </PrimaryButton>
            </div>
          </div>
        )}
        <div className="rounded border border-[#E4E7EC] bg-white">
          {defs.map((d) => (
            <div
              key={d.name}
              className="flex items-center justify-between border-b border-[#EEF0F4] px-3 py-2.5 last:border-b-0"
            >
              <button
                type="button"
                onClick={() => setOpenName(openName === d.name ? null : d.name)}
                className="text-xs font-medium text-[#3B5BDB] hover:underline"
              >
                {d.name}
              </button>
              <span className="flex items-center gap-3">
                <span className="rounded bg-[#3B8ED0] px-1.5 py-0.5 text-[10px] font-medium text-white">
                  {d.isPublic ? "Public" : "Private"}
                </span>
                {d.id && (
                  <>
                    <button
                      type="button"
                      aria-label="Edit statement"
                      onClick={() => {
                        setDraft({ name: d.name, base: d.base, columns: d.columns, isPublic: d.isPublic });
                        setEditingId(d.id);
                      }}
                    >
                      <Pencil className="h-3 w-3 text-[#6B7A90]" />
                    </button>
                    <button
                      type="button"
                      className="text-[10px] text-[#E5484D] hover:underline"
                      onClick={() => d.id && confirm(`Delete ${d.name}?`) && custom.remove(d.id)}
                    >
                      Delete
                    </button>
                  </>
                )}
              </span>
            </div>
          ))}
        </div>
      </div>

      {open && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">{def?.name}</p>
            <PrimaryButton
              outline
              disabled={rows.length === 0}
              onClick={() => downloadCsv(`${(def?.name ?? open).replace(/ /g, "_")}.csv`, [columns, ...rows])}
            >
              Export to Excel
            </PrimaryButton>
          </div>
          <DataTable
            columns={columns}
            total={rows.length}
            minHeight={0}
            empty={<EmptyState title="No records to view" />}
          >
            {rows.map((r) => (
              <tr key={String(r[0])}>
                {r.map((v, c) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: fixed column order
                  <td key={c} className="whitespace-nowrap px-3 py-2">
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </DataTable>
        </div>
      )}
    </PayrollPage>
  );
}
