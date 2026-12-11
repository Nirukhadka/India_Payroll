"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

export default function HoldReleaseSalaryReportPage() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [fromPayroll, setFromPayroll] = useState("");
  const [toPayroll, setToPayroll] = useState("");
  const [type, setType] = useState("Hold Salary");
  const [showOptions, setShowOptions] = useState(false);
  const [outputType, setOutputType] = useState<"PDF" | "Excel (.xls)" | "HTML">("PDF");
  const [submitted, setSubmitted] = useState(false);

  const data = useQuery(
    api.reports.getHoldReleaseSalaryReport,
    submitted && workspaceId && fromPayroll && toPayroll
      ? { workspaceId, fromPayroll, toPayroll, type }
      : "skip"
  );

  const fmt = (n: number) => Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleGenerate = () => {
    if (!fromPayroll) return toast.error("Please Select From Payroll");
    if (!toPayroll) return toast.error("Please select To Payroll");
    setSubmitted(true);
  };

  const handleExportPdf = () => {
    if (!data) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines = [
      `${data.companyName}`,
      `Hold Salary Payout Report for the period from ${data.fromPayroll} To ${data.toPayroll}`,
      "Employee No | Employee Name | Hold Month | Release Month | Is Released | Holded Salary | Released Salary",
      ...data.rows.map((r) => `${r.empNo} | ${r.empName} | ${r.holdMonth} | ${r.releaseMonth} | ${r.isReleased} | ${fmt(r.holdedSalary)} | ${fmt(r.releasedSalary)}`),
    ];
    const stream = "BT /F1 8 Tf 28 575 Td 12 TL " + lines.map((l, i) => `${i === 0 ? "" : "T* "}(${esc(l)}) Tj`).join(" ") + " ET";
    const objects = [
      "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
      "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
      "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 792 612] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj",
      `4 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`,
      "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Courier >> endobj",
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
    a.download = "Hold-Release Salary Report.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Hold-Release Salary Report.pdf");
  };

  const handleExportExcel = async () => {
    if (!data) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Hold-Release Salary");
    ws.addRow([data.companyName]);
    ws.addRow([`Hold Salary Payout Report for the period from ${data.fromPayroll} To ${data.toPayroll}`]);
    ws.addRow([
      "Employee No", "Employee Name", "Hold Month", "Release Month", "Is Released",
      "Hold Remarks", "Release Remarks", "Hold Reason", "Release Reason",
      "Holded Salary", "Released Salary", "Bank Name(As On Released Month)", "Bank Account No(As On Released Month)",
    ]);
    for (const r of data.rows) {
      ws.addRow([
        r.empNo, r.empName, r.holdMonth, r.releaseMonth, r.isReleased,
        r.holdRemarks, r.releaseRemarks, r.holdReason, r.releaseReason,
        r.holdedSalary, r.releasedSalary, r.bankName, r.bankAccountNo,
      ]);
    }
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Hold-Release Salary Report.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Hold-Release Salary Report.xlsx");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">Hold-Release Salary Report</h1>
            <button type="button" onClick={() => setShowOptions((v) => !v)} className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50">
              Options
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block font-medium text-slate-600 mb-1">From Payroll <span className="text-rose-500">*</span></label>
              <input type="month" value={fromPayroll} onChange={(e) => setFromPayroll(e.target.value)} className="w-full rounded border border-slate-300 px-2.5 py-1.5" />
              {!fromPayroll && <p className="text-[11px] text-rose-500 mt-0.5">Please Select From Payroll</p>}
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">To Payroll <span className="text-rose-500">*</span></label>
              <input type="month" value={toPayroll} onChange={(e) => setToPayroll(e.target.value)} className="w-full rounded border border-slate-300 px-2.5 py-1.5" />
              {!toPayroll && <p className="text-[11px] text-rose-500 mt-0.5">Please select To Payroll</p>}
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Type</label>
              <select value={type} onChange={(e) => setType(e.target.value)} className="w-full rounded border border-slate-300 px-2.5 py-1.5 bg-white">
                <option value="Hold Salary">Hold Salary</option>
                <option value="Release Salary">Release Salary</option>
                <option value="Both">Both</option>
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
            <button type="button" disabled={!fromPayroll || !toPayroll} onClick={handleGenerate} className="rounded bg-[#0284C7] px-4 py-1.5 font-semibold text-white hover:bg-sky-700 disabled:opacity-50">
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
          <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4 overflow-x-auto">
            <div className="text-center space-y-0.5">
              <div className="text-sm font-bold text-slate-900">{data.companyName}</div>
              <div className="font-semibold text-slate-700">
                Hold Salary Payout Report for the period from {data.fromPayroll} To {data.toPayroll}
              </div>
            </div>

            <table className="w-full border-collapse border border-slate-300 text-[11px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Employee No</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Employee Name</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Hold Month</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Release Month</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Is Released</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Hold Remarks</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Release Remarks</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Hold Reason</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Release Reason</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-right">Holded Salary</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-right">Released Salary</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Bank Name(As On Released Month)</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Bank Account No(As On Released Month)</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="border border-slate-300 px-2 py-4 text-center text-slate-500">
                      No hold/release salary records for {data.fromPayroll} to {data.toPayroll}.
                    </td>
                  </tr>
                ) : (
                  data.rows.map((r, i) => (
                    <tr key={`${r.empNo}-${i}`}>
                      <td className="border border-slate-300 px-2 py-1">{r.empNo}</td>
                      <td className="border border-slate-300 px-2 py-1">{r.empName}</td>
                      <td className="border border-slate-300 px-2 py-1">{r.holdMonth}</td>
                      <td className="border border-slate-300 px-2 py-1">{r.releaseMonth}</td>
                      <td className="border border-slate-300 px-2 py-1">{r.isReleased}</td>
                      <td className="border border-slate-300 px-2 py-1">{r.holdRemarks}</td>
                      <td className="border border-slate-300 px-2 py-1">{r.releaseRemarks}</td>
                      <td className="border border-slate-300 px-2 py-1">{r.holdReason}</td>
                      <td className="border border-slate-300 px-2 py-1">{r.releaseReason}</td>
                      <td className="border border-slate-300 px-2 py-1 text-right">{fmt(r.holdedSalary)}</td>
                      <td className="border border-slate-300 px-2 py-1 text-right">{fmt(r.releasedSalary)}</td>
                      <td className="border border-slate-300 px-2 py-1">{r.bankName}</td>
                      <td className="border border-slate-300 px-2 py-1">{r.bankAccountNo}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-200">
              Created on: {new Date().toLocaleString("en-IN")}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
