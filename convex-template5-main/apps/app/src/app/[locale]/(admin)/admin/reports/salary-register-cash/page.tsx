"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

const GROUP_BY_OPTIONS = ["Location", "Grade", "Division", "Designation", "Department", "Cost Center"];

export default function SalaryRegisterCashPage() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [periodMonth, setPeriodMonth] = useState("2026-12");
  const [groupBy, setGroupBy] = useState("");
  const [showOptions, setShowOptions] = useState(false);
  const [outputType, setOutputType] = useState<"PDF" | "Excel (.xls)" | "HTML">("PDF");
  const [submitted, setSubmitted] = useState(false);

  const data = useQuery(
    api.reports.getSalaryRegisterCash,
    submitted && workspaceId
      ? { workspaceId, periodMonth, groupBy: groupBy || undefined }
      : "skip"
  );

  const fmt = (n: number) => Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleExportPdf = () => {
    if (!data) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines = [`${data.companyName}`, `Salary Register For ${data.periodMonth}`];
    for (const grp of data.groups) {
      lines.push(`${data.groupBy.toUpperCase()} : ${grp.groupName}`);
      for (const r of grp.rows) {
        lines.push(`${r.slNo} | ${r.empNo} | ${r.name} | Income: ${fmt(r.totalIncome)} | Ded: ${fmt(r.totalDeduction)} | Net Pay: ${fmt(r.netPay)}`);
      }
    }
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
    a.download = "Salary Register (Cash).pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Salary Register (Cash).pdf");
  };

  const handleExportExcel = async () => {
    if (!data) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Salary Register (Cash)");
    ws.addRow([data.companyName]);
    ws.addRow([`Salary Register For ${data.periodMonth}`]);
    ws.addRow(["Sl No", "Employee No", "Name", "Department", "Designation", "Total Income", "Total Deduction", "Net Pay"]);
    for (const grp of data.groups) {
      ws.addRow([`${data.groupBy.toUpperCase()} : ${grp.groupName}`]);
      for (const r of grp.rows) {
        ws.addRow([r.slNo, r.empNo, r.name, r.department, r.designation, r.totalIncome, r.totalDeduction, r.netPay]);
      }
    }
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Salary Register (Cash).xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Salary Register (Cash).xlsx");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">Salary Register (Cash)</h1>
            <button type="button" onClick={() => setShowOptions((v) => !v)} className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50">
              Options
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-medium text-slate-600 mb-1">Payroll Month</label>
              <input type="month" value={periodMonth} onChange={(e) => setPeriodMonth(e.target.value)} className="w-full rounded border border-slate-300 px-2.5 py-1.5" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Group By</label>
              <select value={groupBy} onChange={(e) => setGroupBy(e.target.value)} className="w-full rounded border border-slate-300 px-2.5 py-1.5 bg-white">
                <option value="">--Select Group By--</option>
                {GROUP_BY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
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
            <button type="button" onClick={() => setSubmitted(true)} className="rounded bg-[#0284C7] px-4 py-1.5 font-semibold text-white hover:bg-sky-700">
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
          <div className="space-y-6">
            {data.groups.map((grp) => (
              <div key={grp.groupName} className="rounded-lg border border-slate-200 bg-white p-6 space-y-3">
                <div className="text-center space-y-0.5">
                  <div className="text-sm font-bold text-slate-900">{data.companyName}</div>
                  <div className="font-semibold text-slate-700">Salary Register For {data.periodMonth}</div>
                </div>
                <div className="font-bold text-slate-800">{data.groupBy.toUpperCase()} : {grp.groupName}</div>
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-300 px-2 py-1.5 text-left">Sl No</th>
                      <th className="border border-slate-300 px-2 py-1.5 text-left">Employee Info</th>
                      <th className="border border-slate-300 px-2 py-1.5 text-left">Income</th>
                      <th className="border border-slate-300 px-2 py-1.5 text-left">Deduction</th>
                      <th className="border border-slate-300 px-2 py-1.5 text-right">Net Pay</th>
                      <th className="border border-slate-300 px-2 py-1.5 text-center">Signature</th>
                    </tr>
                  </thead>
                  <tbody>
                    {grp.rows.map((r) => (
                      <tr key={r.slNo} className="align-top">
                        <td className="border border-slate-300 px-2 py-1.5">{r.slNo}</td>
                        <td className="border border-slate-300 px-2 py-1.5 space-y-0.5">
                          <div><strong>Name:</strong> {r.name}</div>
                          <div><strong>EmployeeNo:</strong> {r.empNo}</div>
                          <div><strong>LOP:</strong> {r.lop}</div>
                          <div><strong>Department:</strong> {r.department}</div>
                          <div><strong>Designation:</strong> {r.designation}</div>
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5">
                          {r.incomes.length === 0 ? "—" : r.incomes.map((inc: any) => (
                            <div key={inc.description} className="flex justify-between gap-4">
                              <span>{inc.description}</span><span>{fmt(inc.value)}</span>
                            </div>
                          ))}
                          <div className="border-t border-slate-200 mt-1 pt-1 font-bold flex justify-between">
                            <span>Total</span><span>{fmt(r.totalIncome)}</span>
                          </div>
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5">
                          {r.deductions.length === 0 ? "—" : r.deductions.map((ded: any) => (
                            <div key={ded.description} className="flex justify-between gap-4">
                              <span>{ded.description}</span><span>{fmt(ded.value)}</span>
                            </div>
                          ))}
                          <div className="border-t border-slate-200 mt-1 pt-1 font-bold flex justify-between">
                            <span>Total</span><span>{fmt(r.totalDeduction)}</span>
                          </div>
                        </td>
                        <td className="border border-slate-300 px-2 py-1.5 text-right font-bold">{fmt(r.netPay)}</td>
                        <td className="border border-slate-300 px-2 py-1.5 w-28"></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
