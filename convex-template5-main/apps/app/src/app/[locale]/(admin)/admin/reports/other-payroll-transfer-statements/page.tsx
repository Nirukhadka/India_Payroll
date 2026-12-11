"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

const GROUP_BY_OPTIONS = ["Location", "Grade", "Division", "Designation", "Department", "Cost Center"];
const PAYMENT_TYPES = ["Cash", "Cheque", "Demand Draft", "Hold Salary", "Stop Pay - DD"];

export default function OtherPayrollTransferStatementsPage() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [periodMonth, setPeriodMonth] = useState("2026-12");
  const [groupBy, setGroupBy] = useState("");
  const [paymentType, setPaymentType] = useState("");
  const [paymentOptions, setPaymentOptions] = useState("Both");
  const [sortOrder, setSortOrder] = useState("Employee No");
  const [showOptions, setShowOptions] = useState(false);
  const [outputType, setOutputType] = useState<"Excel (.xls)" | "HTML" | "PDF">("Excel (.xls)");
  const [submitted, setSubmitted] = useState(false);

  const data = useQuery(
    api.reports.getOtherPayrollTransferStatements,
    submitted && workspaceId && groupBy && paymentType
      ? { workspaceId, periodMonth, groupBy, paymentType, paymentOptions, sortOrder }
      : "skip"
  );

  const fmt = (n: number) =>
    Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleGenerate = () => {
    if (!groupBy || !paymentType) return toast.error("Please select Group By and Payment Type");
    setSubmitted(true);
  };

  const handleExportPdf = () => {
    if (!data) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines = [
      `${data.companyName}`,
      `Payroll Transfer Statement For ${data.periodMonth}`,
      `Payment Type : ${data.paymentType}`,
    ];
    for (const grp of data.groups) {
      lines.push(`${data.groupBy} : ${grp.groupName}`);
      for (const r of grp.rows) lines.push(`${r.slNo} | ${r.empNo} | ${r.name} | ${fmt(r.amount)}`);
      lines.push(`Total: ${fmt(grp.total)}`);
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
    a.download = "Other Payroll Transfer Statements.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Other Payroll Transfer Statements.pdf");
  };

  const handleExportExcel = async () => {
    if (!data) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Other Payroll Transfer");
    ws.addRow([data.companyName]);
    ws.addRow([`Payroll Transfer Statement For ${data.periodMonth}`]);
    ws.addRow([`Payment Type : ${data.paymentType}`]);
    ws.addRow(["Sl.No", "Employee No", "Name", "Amount"]);
    for (const grp of data.groups) {
      ws.addRow([`${data.groupBy} : ${grp.groupName}`]);
      for (const r of grp.rows) ws.addRow([r.slNo, r.empNo, r.name, r.amount]);
      ws.addRow(["Total", "", "", grp.total]);
    }
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Other Payroll Transfer Statements.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Other Payroll Transfer Statements.xlsx");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-5xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">Other Payroll Transfer Statements</h1>
            <button type="button" onClick={() => setShowOptions((v) => !v)} className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50">
              Options
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-5">
            <div>
              <label className="block font-medium text-slate-600 mb-1">Payroll Month</label>
              <input type="month" value={periodMonth} onChange={(e) => setPeriodMonth(e.target.value)} className="w-full rounded border border-slate-300 px-2.5 py-1.5" />
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Group By <span className="text-rose-500">*</span></label>
              <select value={groupBy} onChange={(e) => setGroupBy(e.target.value)} className="w-full rounded border border-slate-300 px-2.5 py-1.5 bg-white">
                <option value="">--Select Group By--</option>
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
              <label className="block font-medium text-slate-600 mb-1">Payment Options</label>
              <select value={paymentOptions} onChange={(e) => setPaymentOptions(e.target.value)} className="w-full rounded border border-slate-300 px-2.5 py-1.5 bg-white">
                <option value="Both">Both</option>
                <option value="Regular">Regular</option>
                <option value="Reimbursement">Reimbursement</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Sort Order</label>
              <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="w-full rounded border border-slate-300 px-2.5 py-1.5 bg-white">
                <option value="Employee No">Employee No</option>
                <option value="Name">Name</option>
              </select>
            </div>
          </div>

          {showOptions && (
            <div className="rounded border border-slate-200 bg-slate-50 p-3 flex items-center gap-3">
              <span className="font-medium text-slate-600">Report Output Type:</span>
              <select value={outputType} onChange={(e) => setOutputType(e.target.value as any)} className="rounded border border-slate-300 px-2 py-1 bg-white">
                <option value="Excel (.xls)">Excel (.xls)</option>
                <option value="HTML">HTML</option>
                <option value="PDF">PDF</option>
              </select>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button type="button" disabled={!groupBy || !paymentType} onClick={handleGenerate} className="rounded bg-[#0284C7] px-4 py-1.5 font-semibold text-white hover:bg-sky-700 disabled:opacity-50">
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
              <div className="font-semibold text-slate-700">Payroll Transfer Statement For {data.periodMonth}</div>
              <div className="text-slate-600">Payment Type : {data.paymentType}</div>
            </div>

            {data.groups.length === 0 ? (
              <div className="text-center text-slate-500 py-6">No employees with Payment Type {data.paymentType} for {data.periodMonth}.</div>
            ) : (
              data.groups.map((grp) => (
                <div key={grp.groupName} className="space-y-2">
                  <div className="font-bold text-slate-800">{data.groupBy} : {grp.groupName}</div>
                  <table className="w-full border-collapse border border-slate-300 text-xs">
                    <thead>
                      <tr className="bg-slate-100">
                        <th className="border border-slate-300 px-2 py-1.5 text-left">Sl.No</th>
                        <th className="border border-slate-300 px-2 py-1.5 text-left">Employee No</th>
                        <th className="border border-slate-300 px-2 py-1.5 text-left">Name</th>
                        <th className="border border-slate-300 px-2 py-1.5 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {grp.rows.map((r) => (
                        <tr key={r.slNo}>
                          <td className="border border-slate-300 px-2 py-1">{r.slNo}</td>
                          <td className="border border-slate-300 px-2 py-1">{r.empNo}</td>
                          <td className="border border-slate-300 px-2 py-1">{r.name}</td>
                          <td className="border border-slate-300 px-2 py-1 text-right">{fmt(r.amount)}</td>
                        </tr>
                      ))}
                      <tr className="bg-slate-100 font-bold">
                        <td colSpan={3} className="border border-slate-300 px-2 py-1 text-right">Total</td>
                        <td className="border border-slate-300 px-2 py-1 text-right">{fmt(grp.total)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              ))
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
