"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

export default function EmployeeReconciliationReportPage() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [payrollMonth, setPayrollMonth] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showPrevious, setShowPrevious] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [outputType, setOutputType] = useState<"PDF" | "Excel (.xls)" | "HTML">("PDF");
  const [submitted, setSubmitted] = useState(false);

  const data = useQuery(
    api.reports.getEmployeeReconciliationReport,
    submitted && workspaceId && payrollMonth
      ? { workspaceId, payrollMonth, showCurrent, showPrevious }
      : "skip"
  );

  const handleGenerate = () => {
    if (!payrollMonth) return toast.error("Please select Payroll");
    setSubmitted(true);
  };

  const handleExportPdf = () => {
    if (!data) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines = [
      `${data.companyName}`,
      `Employee Reconciliation Report For ${data.payrollMonth}`,
      "Employee Summary",
      ...data.summary.map((s) => `${s.no}. ${s.label} : ${s.count}`),
    ];
    const stream = "BT /F1 9 Tf 40 750 Td 14 TL " + lines.map((l, i) => `${i === 0 ? "" : "T* "}(${esc(l)}) Tj`).join(" ") + " ET";
    const objects = [
      "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
      "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
      "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj",
      `4 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`,
      "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
    ];
    let pdf = "%PDF-1.4\n";
    const offsets: number[] = [];
    for (const obj of objects) { offsets.push(pdf.length); pdf += obj + "\n"; }
    const xrefPos = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (const off of offsets) pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
    pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
    const blob = new Blob([pdf], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Employee Reconciliation Report.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Employee Reconciliation Report.pdf");
  };

  const handleExportExcel = async () => {
    if (!data) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Employee Reconciliation");
    ws.addRow([data.companyName]);
    ws.addRow([`Employee Reconciliation Report For ${data.payrollMonth}`]);
    ws.addRow(["Item No", "Description", "Count"]);
    for (const s of data.summary) ws.addRow([s.no, s.label, s.count]);
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Employee Reconciliation Report.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Employee Reconciliation Report.xlsx");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-5xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">Employee Reconciliation Report</h1>
            <button type="button" onClick={() => setShowOptions((v) => !v)} className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50">
              Options
            </button>
          </div>

          <div className="max-w-xs">
            <label className="block font-medium text-slate-600 mb-1">Payroll <span className="text-rose-500">*</span></label>
            <input type="month" value={payrollMonth} onChange={(e) => setPayrollMonth(e.target.value)} className="w-full rounded border border-slate-300 px-2.5 py-1.5" />
            {!payrollMonth && <p className="text-[11px] text-rose-500 mt-0.5">Please select Payroll</p>}
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={showCurrent} onChange={(e) => setShowCurrent(e.target.checked)} />
              Show employees processed in current payroll month
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={showPrevious} onChange={(e) => setShowPrevious(e.target.checked)} />
              Show employees processed in previous payroll month
            </label>
          </div>

          <div className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
            Note: This report is generated using data from Processed Payrolls.
          </div>

          {showOptions && (
            <div className="rounded border border-slate-200 bg-slate-50 p-3 flex items-center gap-3">
              <span className="font-medium text-slate-600">Report Output Type:</span>
              <select value={outputType} onChange={(e) => setOutputType(e.target.value as any)} className="rounded border border-slate-300 px-2 py-1 bg-white">
                <option value="PDF">PDF</option>
                <option value="Excel (.xls)">Excel (.xls)</option>
                <option value="HTML">HTML</option>
              </select>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button type="button" disabled={!payrollMonth} onClick={handleGenerate} className="rounded bg-[#0284C7] px-4 py-1.5 font-semibold text-white hover:bg-sky-700 disabled:opacity-50">
              Generate
            </button>
            {data && (
              <>
                <button type="button" onClick={handleExportPdf} className="rounded border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50">Download PDF (.pdf)</button>
                <button type="button" onClick={handleExportExcel} className="rounded border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50">Download Excel (.xlsx)</button>
              </>
            )}
          </div>
        </div>

        {data && (
          <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-5">
            <div className="text-center space-y-0.5">
              <div className="text-sm font-bold text-slate-900">{data.companyName}</div>
              <div className="font-semibold text-slate-700">Employee Reconciliation Report For {data.payrollMonth}</div>
            </div>

            <div>
              <div className="font-bold text-slate-800 mb-2">Employee Summary</div>
              <table className="w-full border-collapse border border-slate-300 text-xs">
                <tbody>
                  {data.summary.map((s) => (
                    <tr key={s.no} className={s.no === 12 ? "bg-slate-100 font-bold" : ""}>
                      <td className="border border-slate-300 px-2 py-1 w-10 text-center">{s.no}</td>
                      <td className="border border-slate-300 px-2 py-1">{s.label}</td>
                      <td className="border border-slate-300 px-2 py-1 w-24 text-right">{s.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-1.5 text-xs text-slate-700">
              {[3, 4, 5, 6, 7, 8, 9, 10, 11].map((n) => (
                <div key={n} className="border-b border-slate-100 pb-1">
                  <span className="font-semibold">Schedule {n}.</span> — <span className="text-slate-500">--Nil--</span>
                </div>
              ))}
            </div>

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
