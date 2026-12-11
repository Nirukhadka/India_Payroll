"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

const CATEGORY_OPTIONS = ["Division", "Cost Center", "Grade", "Designation", "Location", "Department"];

export default function PayrollJvPage() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [periodMonth, setPeriodMonth] = useState("2026-12");
  const [groupBy, setGroupBy] = useState("");
  const [employeesIn, setEmployeesIn] = useState("");
  const [consolidated, setConsolidated] = useState(false);
  const [employeeType, setEmployeeType] = useState("Active Employees");
  const [reportType, setReportType] = useState("Journal Voucher (JV)");
  const [showOptions, setShowOptions] = useState(false);
  const [debitHeader, setDebitHeader] = useState("Debit");
  const [creditHeader, setCreditHeader] = useState("Credit");
  const [outputType, setOutputType] = useState<"PDF" | "Excel (.xls)" | "HTML">("PDF");
  const [submitted, setSubmitted] = useState(false);

  const data = useQuery(
    api.reports.getPayrollJv,
    submitted && workspaceId && groupBy && employeesIn
      ? { workspaceId, periodMonth, groupBy, employeesIn, consolidated, employeeType, reportType }
      : "skip"
  );

  const splitAmt = (n: number) => {
    const [r, p] = Number(n || 0).toFixed(2).split(".");
    return { rupees: Number(r).toLocaleString("en-IN"), paise: p ?? "00" };
  };

  const handleGenerate = () => {
    if (!groupBy) return toast.error("Please select group");
    if (!employeesIn) return toast.error("Please enter a valid value");
    setSubmitted(true);
  };

  const handleExportPdf = () => {
    if (!data) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines: string[] = [`${data.companyName}`, `Payroll JV - ${data.periodMonth}`];
    for (const grp of data.groups) {
      lines.push(`${data.periodMonth} Salary For ${grp.groupName}`);
      for (const r of grp.rows) {
        lines.push(`${r.name} | ${r.count ?? ""} | ${r.debit.toFixed(2)} | ${r.credit.toFixed(2)}`);
      }
      lines.push(`Total | ${grp.totalDebit.toFixed(2)} | ${grp.totalCredit.toFixed(2)}`);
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
    a.download = "Payroll JV.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Payroll JV.pdf");
  };

  const handleExportExcel = async () => {
    if (!data) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Payroll JV");
    ws.addRow([data.companyName]);
    for (const grp of data.groups) {
      ws.addRow([`${data.periodMonth} Salary For ${grp.groupName}`]);
      ws.addRow(["Description Of Account Head", "No Of Employees", debitHeader, creditHeader]);
      for (const r of grp.rows) ws.addRow([r.name, r.count ?? "", r.debit, r.credit]);
      ws.addRow(["Total", "", grp.totalDebit, grp.totalCredit]);
    }
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Payroll JV.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Payroll JV.xlsx");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-5xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">Payroll JV</h1>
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
              {!groupBy && <p className="text-[11px] text-rose-500 mt-0.5">Please select group</p>}
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Employees In <span className="text-rose-500">*</span></label>
              <select value={employeesIn} onChange={(e) => setEmployeesIn(e.target.value)} className="w-full rounded border border-slate-300 px-2.5 py-1.5 bg-white">
                <option value="">Category Type</option>
                {CATEGORY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
              {!employeesIn && <p className="text-[11px] text-rose-500 mt-0.5">Please enter a valid value</p>}
            </div>
          </div>

          <label className="flex items-center gap-1.5">
            <input type="checkbox" checked={consolidated} onChange={(e) => setConsolidated(e.target.checked)} />
            Prepare a consolidated report (no details)
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="font-medium text-slate-600 mb-1">Employees Type</div>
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
            <div className="rounded border border-slate-200 bg-slate-50 p-3 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="font-medium text-slate-600">Debit Header:</span>
                <input value={debitHeader} onChange={(e) => setDebitHeader(e.target.value)} className="rounded border border-slate-300 px-2 py-1 bg-white" />
              </div>
              <div className="flex items-center gap-2">
                <span className="font-medium text-slate-600">Credit Header:</span>
                <input value={creditHeader} onChange={(e) => setCreditHeader(e.target.value)} className="rounded border border-slate-300 px-2 py-1 bg-white" />
              </div>
              <div className="flex items-center gap-2">
                <span className="font-medium text-slate-600">Report Output Type:</span>
                <select value={outputType} onChange={(e) => setOutputType(e.target.value as any)} className="rounded border border-slate-300 px-2 py-1 bg-white">
                  <option value="PDF">PDF</option>
                  <option value="Excel (.xls)">Excel (.xls)</option>
                  <option value="HTML">HTML</option>
                </select>
              </div>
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
          <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-6">
            {data.groups.map((grp) => {
              const totD = splitAmt(grp.totalDebit);
              const totC = splitAmt(grp.totalCredit);
              return (
                <div key={grp.groupName} className="space-y-2">
                  <div className="text-center space-y-0.5">
                    <div className="text-sm font-bold text-slate-900">{data.companyName}</div>
                    <div className="font-semibold text-slate-700">{data.periodMonth} Salary For {grp.groupName}</div>
                  </div>
                  <table className="w-full border-collapse border border-slate-300 text-xs">
                    <thead>
                      <tr className="bg-slate-100">
                        <th rowSpan={2} className="border border-slate-300 px-2 py-1.5 text-left">Description Of Account Head</th>
                        <th rowSpan={2} className="border border-slate-300 px-2 py-1.5 text-right">No Of Employees</th>
                        <th colSpan={2} className="border border-slate-300 px-2 py-1 text-center">{debitHeader}</th>
                        <th colSpan={2} className="border border-slate-300 px-2 py-1 text-center">{creditHeader}</th>
                      </tr>
                      <tr className="bg-slate-50">
                        <th className="border border-slate-300 px-2 py-1 text-right">Rupees</th>
                        <th className="border border-slate-300 px-2 py-1 text-right">Paise</th>
                        <th className="border border-slate-300 px-2 py-1 text-right">Rupees</th>
                        <th className="border border-slate-300 px-2 py-1 text-right">Paise</th>
                      </tr>
                    </thead>
                    <tbody>
                      {grp.rows.map((r) => {
                        const d = splitAmt(r.debit);
                        const c = splitAmt(r.credit);
                        return (
                          <tr key={r.name}>
                            <td className="border border-slate-300 px-2 py-1">{r.name}</td>
                            <td className="border border-slate-300 px-2 py-1 text-right">{r.count ?? ""}</td>
                            <td className="border border-slate-300 px-2 py-1 text-right">{d.rupees}</td>
                            <td className="border border-slate-300 px-2 py-1 text-right">{d.paise}</td>
                            <td className="border border-slate-300 px-2 py-1 text-right">{c.rupees}</td>
                            <td className="border border-slate-300 px-2 py-1 text-right">{c.paise}</td>
                          </tr>
                        );
                      })}
                      <tr className="bg-slate-100 font-bold">
                        <td colSpan={2} className="border border-slate-300 px-2 py-1">Total</td>
                        <td className="border border-slate-300 px-2 py-1 text-right">{totD.rupees}</td>
                        <td className="border border-slate-300 px-2 py-1 text-right">{totD.paise}</td>
                        <td className="border border-slate-300 px-2 py-1 text-right">{totC.rupees}</td>
                        <td className="border border-slate-300 px-2 py-1 text-right">{totC.paise}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              );
            })}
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
