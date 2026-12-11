"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { User } from "lucide-react";
import { useState } from "react";
import {
  HelpStrip,
  PayrollPage,
  empName,
  empNo,
  money,
  useParityRecords,
} from "../../_components/payroll-parity-ui";

export default function IncomeTaxPage() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const [employeeId, setEmployeeId] = useState("");
  const [edit, setEdit] = useState<Record<string, string> | null>(null);
  // Admin overrides of the computed tax lines, one record per employee (kind "payroll.income-tax").
  const { rows: overrides, save } = useParityRecords<Record<string, number>>("payroll.income-tax");
  const override = overrides?.find((r) => r.employeeId === employeeId);

  const employees = useQuery(
    api.employees.list,
    ws ? { workspaceId: ws, status: "active" } : "skip",
  );
  const args =
    ws && employeeId
      ? { workspaceId: ws, employeeId: employeeId as Id<"employees"> }
      : "skip";
  const compliance = useQuery(api.compliance.getEmployeeCompliance, args);
  const tds = useQuery(api.compliance.previewTdsProjection, args);

  const lines: [string, number | undefined][] = tds
    ? [
        ["Annual Gross Salary", tds.annualGrossSalary],
        ["Standard Deduction", tds.standardDeduction],
        ["Exemptions & Deductions", tds.totalExemptionsAndDeductions],
        ["Net Taxable Income", tds.netTaxableIncome],
        ["Tax Before Rebate", tds.grossTaxBeforeRebate],
        ["Rebate u/s 87A", tds.rebateSection87A],
        ["Surcharge", tds.surcharge],
        ["Health & Education Cess", tds.cess],
        ["Total Tax Liability", tds.totalAnnualTaxLiability],
        ["Tax Already Deducted", tds.ytdTdsAlreadyDeducted],
        ["Balance Tax", tds.remainingTaxToDeduct],
        ["Monthly Tax (TDS)", tds.estimatedMonthlyTds],
      ]
    : [];

  return (
    <PayrollPage tab="inputs" subTitle="Income Tax">
      <HelpStrip explore="Income tax">
        The <b>Income Tax</b> page displays the income tax component details of
        the selected employee and allows you to modify the same. You can also
        view the current Tax Regime selected for the employee.
      </HelpStrip>

      <div className="flex items-center gap-3 rounded bg-[#D9ECF9] px-4 py-2.5">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#AFC3DA]">
          <User className="h-3.5 w-3.5 text-white" />
        </span>
        <select
          value={employeeId}
          onChange={(e) => setEmployeeId(e.target.value)}
          className="min-w-72 cursor-pointer bg-transparent text-xs font-medium text-[#3B5BDB] outline-none"
          aria-label="Select employee"
        >
          <option value="">select an employee...</option>
          {(employees ?? []).map((e) => (
            <option key={e._id} value={e._id}>
              {empName(e)}
              {empNo(e) ? ` [${empNo(e)}]` : ""}
            </option>
          ))}
        </select>
      </div>

      {employeeId && (
        <div className="rounded border border-[#E4E7EC] bg-white p-5">
          <p className="text-xs text-[#6B7A90]">
            Tax Regime:{" "}
            <span className="font-semibold text-[#1F2D3D]">
              {compliance
                ? compliance.taxRegime === "new"
                  ? "New Regime"
                  : "Old Regime"
                : "..."}
            </span>
          </p>
          <div className="mt-4 max-w-xl rounded border border-[#E4E7EC]">
            <p className="bg-[#E8ECF3] px-3 py-2 text-xs font-medium">
              Income Tax Components {tds ? `(${tds.taxRegime === "new" ? "New" : "Old"} Regime)` : ""}
            </p>
            {tds === undefined ? (
              <p className="px-3 py-3 text-xs text-[#6B7A90]">Loading...</p>
            ) : (
              lines.map(([label, value]) => {
                const o = override?.data[label];
                return (
                  <div
                    key={label}
                    className="flex items-center justify-between border-t border-[#EEF0F4] px-3 py-2 text-xs"
                  >
                    <span>{label}</span>
                    {edit ? (
                      <input
                        type="number"
                        value={edit[label] ?? ""}
                        placeholder={String(value ?? 0)}
                        onChange={(e) => setEdit({ ...edit, [label]: e.target.value })}
                        className="w-32 rounded border border-[#CFD7E3] px-2 py-0.5 text-right"
                      />
                    ) : (
                      <span title={o !== undefined ? `Computed: ${money(value)}` : undefined}>
                        {money(o ?? value)}
                        {o !== undefined && " *"}
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
          <div className="mt-3 flex items-center gap-2">
            {edit ? (
              <>
                <button
                  type="button"
                  className="rounded bg-[#3B5BDB] px-3 py-1.5 text-xs font-medium text-white"
                  onClick={async () => {
                    const data: Record<string, number> = {};
                    for (const [k, v] of Object.entries(edit)) if (v !== "") data[k] = Number(v);
                    if (await save(data, { id: override?._id, employeeId })) setEdit(null);
                  }}
                >
                  Save
                </button>
                <button type="button" className="text-xs text-[#3B5BDB]" onClick={() => setEdit(null)}>
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={!tds}
                className="rounded border border-[#3B5BDB] px-3 py-1.5 text-xs font-medium text-[#3B5BDB] disabled:opacity-50"
                onClick={() =>
                  setEdit(
                    Object.fromEntries(
                      Object.entries(override?.data ?? {}).map(([k, v]) => [k, String(v)]),
                    ),
                  )
                }
              >
                Modify
              </button>
            )}
            {override && !edit && (
              <span className="text-[11px] text-[#6B7A90]">* overridden by admin (leave blank to use computed value)</span>
            )}
          </div>
        </div>
      )}
    </PayrollPage>
  );
}
