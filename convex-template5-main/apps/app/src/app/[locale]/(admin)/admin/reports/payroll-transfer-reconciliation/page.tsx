"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

const GROUP_BY_OPTIONS = ["Location", "Grade", "Division", "Designation", "Department", "Cost Center"];

export default function PayrollTransferReconciliationPage() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [periodMonth, setPeriodMonth] = useState("2026-12");
  const [groupBy, setGroupBy] = useState("");
  const [paymentOptions, setPaymentOptions] = useState("Both");
  const [showOptions, setShowOptions] = useState(false);
  const [showEmployeeDetails, setShowEmployeeDetails] = useState(false);
  const [outputType, setOutputType] = useState<"PDF" | "Excel (.xls)" | "HTML">("PDF");
  const [submitted, setSubmitted] = useState(false);

  const data = useQuery(
    api.reports.getPayrollTransferReconciliation,
    submitted && workspaceId
      ? {
          workspaceId,
          periodMonth,
          groupBy: groupBy || undefined,
          paymentOptions,
          showEmployeeDetails,
        }
      : "skip"
  );

  const fmt = (n: number) =>
    Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleExportPdf = () => {
    if (!data) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines: string[] = [
      `${data.companyName}`,
      `Payroll Reconciliation For ${data.periodMonth}`,
      "Payment Mode | No Of Employees | Total Cost",
    ];
    for (const grp of data.groups) {
      if (data.groupBy) lines.push(`${data.groupBy}: ${grp.groupName}`);
      for (const r of grp.rows) {
        lines.push(`${r.paymentMode} | ${r.noOfEmployees} | ${r.noOfEmployees > 0 ? fmt(r.totalCost) : ""}`);
      }
      lines.push(`Total | ${grp.totalEmployees} | ${fmt(grp.totalCost)}`);
    }
    const stream =
      "BT /F1 9 Tf 40 750 Td 14 TL " +
      lines.map((l, i) => `${i === 0 ? "" : "T* "}(${esc(l)}) Tj`).join(" ") +
      " ET";
    const objects = [
      "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
      "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
      "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj",
      `4 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`,
      "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
    ];
    let pdf = "%PDF-1.4\n";
    const offsets: number[] = [];
    for (const obj of objects) {
      offsets.push(pdf.length);
      pdf += obj + "\n";
    }
    const xrefPos = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (const off of offsets) {
      pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
    }
    pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
    const blob = new Blob([pdf], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Payroll Transfer Reconciliation.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Payroll Transfer Reconciliation.pdf");
  };

  const handleExportExcel = async () => {
    if (!data) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Payroll Transfer Reconciliation");
    ws.addRow([data.companyName]);
    ws.addRow([`Payroll Reconciliation For ${data.periodMonth}`]);
    ws.addRow(["Payment Mode", "No Of Employees", "Total Cost"]);
    for (const grp of data.groups) {
      if (data.groupBy) ws.addRow([`${data.groupBy}: ${grp.groupName}`]);
      for (const r of grp.rows) {
        ws.addRow([r.paymentMode, r.noOfEmployees, r.noOfEmployees > 0 ? r.totalCost : ""]);
      }
      ws.addRow(["Total", grp.totalEmployees, grp.totalCost]);
    }
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Payroll Transfer Reconciliation.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Payroll Transfer Reconciliation.xlsx");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-5xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">Payroll Transfer Reconciliation (Payment Type-Wise)</h1>
            <button
              type="button"
              onClick={() => setShowOptions((v) => !v)}
              className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              Options
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block font-medium text-slate-600 mb-1">Payroll Month</label>
              <input
                type="month"
                value={periodMonth}
                onChange={(e) => setPeriodMonth(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Group By</label>
              <select
                value={groupBy}
                onChange={(e) => setGroupBy(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 bg-white"
              >
                <option value="">--Select Group By--</option>
                {GROUP_BY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Payment Options</label>
              <select
                value={paymentOptions}
                onChange={(e) => setPaymentOptions(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 bg-white"
              >
                <option value="Both">Both</option>
                <option value="Regular">Regular</option>
                <option value="Reimbursement">Reimbursement</option>
              </select>
            </div>
          </div>

          {showOptions && (
            <div className="rounded border border-slate-200 bg-slate-50 p-4 flex flex-wrap items-center gap-6">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={showEmployeeDetails}
                  onChange={(e) => setShowEmployeeDetails(e.target.checked)}
                />
                Show Employee Details
              </label>
              <div className="flex items-center gap-2">
                <span className="font-medium text-slate-600">Report Output Type:</span>
                <select
                  value={outputType}
                  onChange={(e) => setOutputType(e.target.value as any)}
                  className="rounded border border-slate-300 px-2 py-1 bg-white"
                >
                  <option value="PDF">PDF</option>
                  <option value="Excel (.xls)">Excel (.xls)</option>
                  <option value="HTML">HTML</option>
                </select>
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setSubmitted(true)}
              className="rounded bg-[#0284C7] px-4 py-1.5 font-semibold text-white hover:bg-sky-700"
            >
              Generate
            </button>
            {data && (
              <>
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="rounded border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50"
                >
                  Download PDF (.pdf)
                </button>
                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="rounded border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50"
                >
                  Download Excel (.xlsx)
                </button>
              </>
            )}
          </div>
        </div>

        {data && (
          <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
            <div className="text-center space-y-0.5">
              <div className="text-sm font-bold text-slate-900">{data.companyName}</div>
              <div className="font-semibold text-slate-700">Payroll Reconciliation For {data.periodMonth}</div>
            </div>

            {data.groups.map((grp) => (
              <div key={grp.groupName} className="space-y-2">
                {data.groupBy && (
                  <div className="font-bold text-slate-800">{data.groupBy}: {grp.groupName}</div>
                )}
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-300 px-3 py-1.5 text-left">Payment Mode</th>
                      <th className="border border-slate-300 px-3 py-1.5 text-right">No Of Employees</th>
                      <th className="border border-slate-300 px-3 py-1.5 text-right">Total Cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {grp.rows.map((r) => (
                      <tr key={r.paymentMode}>
                        <td className="border border-slate-300 px-3 py-1.5">{r.paymentMode}</td>
                        <td className="border border-slate-300 px-3 py-1.5 text-right">{r.noOfEmployees}</td>
                        <td className="border border-slate-300 px-3 py-1.5 text-right">
                          {r.noOfEmployees > 0 ? fmt(r.totalCost) : ""}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-slate-100 font-bold">
                      <td className="border border-slate-300 px-3 py-1.5">Total</td>
                      <td className="border border-slate-300 px-3 py-1.5 text-right">{grp.totalEmployees}</td>
                      <td className="border border-slate-300 px-3 py-1.5 text-right">{fmt(grp.totalCost)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ))}

            <div className="flex justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-200">
              <span>Created on: {new Date().toLocaleString("en-IN")}</span>
              <span>Page 1 of 1</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
