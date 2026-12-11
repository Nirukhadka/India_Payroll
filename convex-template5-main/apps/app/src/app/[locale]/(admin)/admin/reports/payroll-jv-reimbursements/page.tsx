"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

const CATEGORY_OPTIONS = ["Division", "Cost Center", "Grade", "Designation", "Location", "Department"];

export default function PayrollJvReimbursementsPage() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [periodMonth, setPeriodMonth] = useState("2026-12");
  const [groupBy, setGroupBy] = useState("");
  const [employeesIn, setEmployeesIn] = useState("");
  const [employeeType, setEmployeeType] = useState("Active Employees");
  const [reportType, setReportType] = useState("Journal Voucher (JV)");
  const [showOptions, setShowOptions] = useState(false);
  const [outputType, setOutputType] = useState<"PDF" | "Excel (.xls)" | "HTML">("PDF");
  const [submitted, setSubmitted] = useState(false);

  const data = useQuery(
    api.reports.getPayrollJvReimbursements,
    submitted && workspaceId && groupBy && employeesIn
      ? { workspaceId, periodMonth, groupBy, employeesIn, employeeType, reportType }
      : "skip"
  );

  const fmt = (n: number) =>
    Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleGenerate = () => {
    if (!groupBy) return toast.error("Please Select Group By field");
    if (!employeesIn) return toast.error("Please Select Employees In field");
    setSubmitted(true);
  };

  const handleExportPdf = () => {
    if (!data) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines = [
      `${data.companyName}`,
      `Payroll JV - Reimbursements (${data.reportType}) - ${data.periodMonth}`,
      ...data.rows.map((r) => `${r.groupName} | Claims: ${r.count} | Debit: ${fmt(r.debit)} | Credit: ${fmt(r.credit)}`),
      `Total Debit: ${fmt(data.totalDebit)} | Total Credit: ${fmt(data.totalCredit)}`,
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
    a.download = "Payroll JV - Reimbursements.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Payroll JV - Reimbursements.pdf");
  };

  const handleExportExcel = async () => {
    if (!data) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Payroll JV - Reimbursements");
    ws.addRow([data.companyName]);
    ws.addRow([`Payroll JV - Reimbursements (${data.reportType}) - ${data.periodMonth}`]);
    ws.addRow([data.groupBy, "Claims", "Debit", "Credit"]);
    for (const r of data.rows) ws.addRow([r.groupName, r.count, r.debit, r.credit]);
    ws.addRow(["Total", "", data.totalDebit, data.totalCredit]);
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Payroll JV - Reimbursements.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Payroll JV - Reimbursements.xlsx");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-5xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">Payroll JV - Reimbursements</h1>
            <button type="button" onClick={() => setShowOptions((v) => !v)} className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50">
              Options
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block font-medium text-slate-600 mb-1">Payroll Month</label>
              <input type="month" value={periodMonth} onChange={(e) => setPeriodMonth(e.target.value)} className="w-full rounded border border-slate-300 px-2.5 py-1.5" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Group By <span className="text-rose-500">*</span></label>
              <select value={groupBy} onChange={(e) => setGroupBy(e.target.value)} className="w-full rounded border border-slate-300 px-2.5 py-1.5 bg-white">
                <option value="">Category Type</option>
                {CATEGORY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
              {!groupBy && <p className="text-[11px] text-rose-500 mt-0.5">Please Select Group By field</p>}
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Employees In <span className="text-rose-500">*</span></label>
              <select value={employeesIn} onChange={(e) => setEmployeesIn(e.target.value)} className="w-full rounded border border-slate-300 px-2.5 py-1.5 bg-white">
                <option value="">Category Type</option>
                {CATEGORY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
              {!employeesIn && <p className="text-[11px] text-rose-500 mt-0.5">Please Select Employees In field</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="font-medium text-slate-600 mb-1">Employee Type</div>
              <div className="flex gap-4">
                {["Active Employees", "Past Employees", "Both"].map((opt) => (
                  <label key={opt} className="flex items-center gap-1.5">
                    <input type="radio" checked={employeeType === opt} onChange={() => setEmployeeType(opt)} />
                    {opt}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <div className="font-medium text-slate-600 mb-1">Report Type</div>
              <div className="flex gap-4">
                {["Journal Voucher (JV)", "Payroll Control Statement"].map((opt) => (
                  <label key={opt} className="flex items-center gap-1.5">
                    <input type="radio" checked={reportType === opt} onChange={() => setReportType(opt)} />
                    {opt}
                  </label>
                ))}
              </div>
            </div>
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
            <button type="button" disabled={!groupBy || !employeesIn} onClick={handleGenerate} className="rounded bg-[#0284C7] px-4 py-1.5 font-semibold text-white hover:bg-sky-700 disabled:opacity-50">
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
          <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
            {data.rows.length === 0 ? (
              <div className="text-center text-slate-500 py-6">No reimbursement JV records for {data.periodMonth}.</div>
            ) : (
              <table className="w-full border-collapse border border-slate-300 text-xs">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-300 px-3 py-1.5 text-left">{data.groupBy}</th>
                    <th className="border border-slate-300 px-3 py-1.5 text-right">Claims</th>
                    <th className="border border-slate-300 px-3 py-1.5 text-right">Debit</th>
                    <th className="border border-slate-300 px-3 py-1.5 text-right">Credit</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((r) => (
                    <tr key={r.groupName}>
                      <td className="border border-slate-300 px-3 py-1.5">{r.groupName}</td>
                      <td className="border border-slate-300 px-3 py-1.5 text-right">{r.count}</td>
                      <td className="border border-slate-300 px-3 py-1.5 text-right">{fmt(r.debit)}</td>
                      <td className="border border-slate-300 px-3 py-1.5 text-right">{fmt(r.credit)}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-100 font-bold">
                    <td className="border border-slate-300 px-3 py-1.5" colSpan={2}>Total</td>
                    <td className="border border-slate-300 px-3 py-1.5 text-right">{fmt(data.totalDebit)}</td>
                    <td className="border border-slate-300 px-3 py-1.5 text-right">{fmt(data.totalCredit)}</td>
                  </tr>
                </tbody>
              </table>
            )}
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
