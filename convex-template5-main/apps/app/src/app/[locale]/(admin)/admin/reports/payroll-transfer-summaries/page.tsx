"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

const GROUP_BY_OPTIONS = ["Bank", "Cost Center", "Department", "Designation", "Division", "Grade", "Location"];
const PAYMENT_TYPES = ["ALL", "Bank Transfer", "Cash", "Cheque", "Demand Draft", "Hold Salary", "Stop Pay - DD"];
const PAYMENT_OPTIONS = ["Both", "Regular", "Reimbursement"];

export default function PayrollTransferSummariesPage() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [periodMonth, setPeriodMonth] = useState("2026-12");
  const [groupBy, setGroupBy] = useState("");
  const [paymentType, setPaymentType] = useState("");
  const [paymentOptions, setPaymentOptions] = useState("");
  const [showOptions, setShowOptions] = useState(false);
  const [outputType, setOutputType] = useState<"PDF" | "Excel (.xls)" | "HTML">("PDF");
  const [submitted, setSubmitted] = useState(false);

  const data = useQuery(
    api.reports.getPayrollTransferSummaries,
    submitted && workspaceId && groupBy && paymentType && paymentOptions
      ? { workspaceId, periodMonth, groupBy, paymentType, paymentOptions }
      : "skip"
  );

  const fmt = (n: number) =>
    Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleGenerate = () => {
    if (!groupBy || !paymentType || !paymentOptions) return toast.error("Please select all required fields");
    setSubmitted(true);
  };

  const handleExportPdf = () => {
    if (!data) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines = [
      `${data.companyName}`,
      `${data.paymentType === "ALL" ? "All" : data.paymentType} Transfer For ${data.periodMonth}`,
      `${data.groupBy} | No Of Employees | Total Cost`,
      ...data.rows.map((r) => `${r.groupName} | ${r.noOfEmployees} | ${fmt(r.totalCost)}`),
      `Total | ${data.totalEmployees} | ${fmt(data.totalCost)}`,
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
    a.download = "Payroll Transfer Summaries.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Payroll Transfer Summaries.pdf");
  };

  const handleExportExcel = async () => {
    if (!data) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Payroll Transfer Summaries");
    ws.addRow([data.companyName]);
    ws.addRow([`${data.paymentType === "ALL" ? "All" : data.paymentType} Transfer For ${data.periodMonth}`]);
    ws.addRow([data.groupBy, "No Of Employees", "Total Cost"]);
    for (const r of data.rows) ws.addRow([r.groupName, r.noOfEmployees, r.totalCost]);
    ws.addRow(["Total", data.totalEmployees, data.totalCost]);
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Payroll Transfer Summaries.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Payroll Transfer Summaries.xlsx");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-5xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">Payroll Transfer Summaries</h1>
            <button type="button" onClick={() => setShowOptions((v) => !v)} className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50">
              Options
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="block font-medium text-slate-600 mb-1">Payroll Month</label>
              <input type="month" value={periodMonth} onChange={(e) => setPeriodMonth(e.target.value)} className="w-full rounded border border-slate-300 px-2.5 py-1.5" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Group By <span className="text-rose-500">*</span></label>
              <select value={groupBy} onChange={(e) => setGroupBy(e.target.value)} className="w-full rounded border border-slate-300 px-2.5 py-1.5 bg-white">
                <option value="">--Select--</option>
                {GROUP_BY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Payment Type <span className="text-rose-500">*</span></label>
              <select value={paymentType} onChange={(e) => setPaymentType(e.target.value)} className="w-full rounded border border-slate-300 px-2.5 py-1.5 bg-white">
                <option value="">--Select--</option>
                {PAYMENT_TYPES.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
              {!paymentType && <p className="text-[11px] text-rose-500 mt-0.5">Please select Payment Type</p>}
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Payment Options <span className="text-rose-500">*</span></label>
              <select value={paymentOptions} onChange={(e) => setPaymentOptions(e.target.value)} className="w-full rounded border border-slate-300 px-2.5 py-1.5 bg-white">
                <option value="">--Select--</option>
                {PAYMENT_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
              {!paymentOptions && <p className="text-[11px] text-rose-500 mt-0.5">Please select Payment Option</p>}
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
            <button type="button" disabled={!groupBy || !paymentType || !paymentOptions} onClick={handleGenerate} className="rounded bg-[#0284C7] px-4 py-1.5 font-semibold text-white hover:bg-sky-700 disabled:opacity-50">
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
            <div className="text-center space-y-0.5">
              <div className="text-sm font-bold text-slate-900">{data.companyName}</div>
              <div className="font-semibold text-slate-700">
                {data.paymentType === "ALL" ? "All" : data.paymentType} Transfer For {data.periodMonth}
              </div>
            </div>

            <table className="w-full border-collapse border border-slate-300 text-xs">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-3 py-1.5 text-left">{data.groupBy}</th>
                  <th className="border border-slate-300 px-3 py-1.5 text-right">No Of Employees</th>
                  <th className="border border-slate-300 px-3 py-1.5 text-right">Total Cost</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.groupName}>
                    <td className="border border-slate-300 px-3 py-1.5">{r.groupName}</td>
                    <td className="border border-slate-300 px-3 py-1.5 text-right">{r.noOfEmployees}</td>
                    <td className="border border-slate-300 px-3 py-1.5 text-right">{fmt(r.totalCost)}</td>
                  </tr>
                ))}
                <tr className="bg-slate-100 font-bold">
                  <td className="border border-slate-300 px-3 py-1.5">Total</td>
                  <td className="border border-slate-300 px-3 py-1.5 text-right">{data.totalEmployees}</td>
                  <td className="border border-slate-300 px-3 py-1.5 text-right">{fmt(data.totalCost)}</td>
                </tr>
              </tbody>
            </table>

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
