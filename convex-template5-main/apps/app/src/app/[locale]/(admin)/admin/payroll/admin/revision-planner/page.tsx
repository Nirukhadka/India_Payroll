"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { LineChart } from "lucide-react";
import { useState } from "react";
import {
  InlineForm,
  downloadCsv,
  money,
  useParityRecords,
} from "../../_components/payroll-parity-ui";
import { Btn, DataTable, HelpLinks, HelpStrip, PayrollPage, empName, fmtDate, useEmployees } from "../ui";

type Analysis = { name: string; type: string; percent: number; createdAt: number };

// What-if analyses (parityRecords "payroll.revision-planner") applied to current salaries; nothing is changed.
export default function RevisionPlannerPage() {
  const { ws, employees } = useEmployees();
  const salaries = useQuery(api.salaries.getCurrentSalaries, ws ? { workspaceId: ws } : "skip");
  const { rows, save, remove } = useParityRecords<Analysis>("payroll.revision-planner");
  const [adding, setAdding] = useState(false);
  const factor = (a: Analysis) => 1 + ((a.type === "Increment" ? 1 : -1) * a.percent) / 100;
  const current = (salaries ?? []).reduce((s, x) => s + x.grossSalary, 0) * 12;
  const empById = new Map((employees ?? []).map((e) => [e._id as string, e]));

  return (
    <PayrollPage tab="admin" title="Revision Planner">
      <HelpStrip>
        <p>
          The <b>Revision Planner</b> is an integrated tool for what-if
          analysis in terms of salary revision. Admin can create numerous
          scenarios based on different criteria of salary slabs. You can{" "}
          <b>generate and download the reports</b> based on the Salary
          Increment/Salary Deferment/Salary Cut percentage and Salary Slabs.
          You can also download the employee-wise report as per your
          requirements.
        </p>
        <HelpLinks page="Revision Planner" />
      </HelpStrip>

      <div className="flex items-center gap-6 rounded border border-[#D6E9F8] bg-[#E8F3FC] px-6 py-4">
        <LineChart className="h-10 w-10 shrink-0 text-[#3B9BDB]" />
        <p className="flex-1 text-xs">
          Generate, analyze &amp; compare various salary revision plans to
          choose the best fit for your budget. Take the tool for a spin and
          start your revision planner now!{" "}
          <span className="text-[#3B5BDB]">Learn more</span>
        </p>
        <Btn primary onClick={() => setAdding(true)}>
          Create new analysis
        </Btn>
      </div>

      {adding && (
        <InlineForm
          fields={[
            { key: "name", label: "Analysis Name", required: true },
            { key: "type", label: "Type", options: ["Increment", "Deferment", "Cut"], required: true },
            { key: "percent", label: "Percentage", type: "number", required: true },
          ]}
          onSubmit={async (v) => {
            const ok = await save({
              name: v.name ?? "",
              type: v.type ?? "Increment",
              percent: Number(v.percent),
              createdAt: Date.now(),
            });
            if (ok) setAdding(false);
          }}
          onCancel={() => setAdding(false)}
        />
      )}

      {rows && rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-[#5A6A7C]">
          No analysis reports yet ! Click <b>Create new analysis</b> to get
          started !
        </p>
      ) : (
        <DataTable
          loading={rows === undefined || salaries === undefined}
          cols={["Analysis", "Type", "%", "Current Annual Gross", "Revised Annual Gross", "Impact", "Created On", ""]}
          rows={(rows ?? []).map((r) => {
            const revised = current * factor(r.data);
            return [
              r.data.name,
              r.data.type,
              r.data.percent,
              money(current),
              money(revised),
              money(revised - current),
              fmtDate(r.data.createdAt),
              <span key="a" className="flex gap-2">
                <button
                  type="button"
                  className="text-[#3B5BDB] hover:underline"
                  onClick={() =>
                    downloadCsv(`${r.data.name}.csv`, [
                      ["Employee No", "Name", "Current Monthly Gross", "Revised Monthly Gross"],
                      ...(salaries ?? []).map((s) => {
                        const e = empById.get(s.employeeId);
                        return [
                          e?.employeeIdNumber ?? "",
                          e ? empName(e) : "",
                          s.grossSalary.toFixed(2),
                          (s.grossSalary * factor(r.data)).toFixed(2),
                        ];
                      }),
                    ])
                  }
                >
                  Download
                </button>
                <button
                  type="button"
                  className="text-[#E5484D] hover:underline"
                  onClick={() => confirm(`Delete ${r.data.name}?`) && remove(r._id)}
                >
                  Delete
                </button>
              </span>,
            ];
          })}
        />
      )}
    </PayrollPage>
  );
}
