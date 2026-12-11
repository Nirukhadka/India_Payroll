"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

export default function PfCombinedChallanPage() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [periodMonth, setPeriodMonth] = useState("2026-12");
  const [includePastEmployees, setIncludePastEmployees] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [pfAdminPct, setPfAdminPct] = useState("1.10");
  const [edliPct, setEdliPct] = useState("0.50");
  const [edliAdminPct, setEdliAdminPct] = useState("0.005");
  const [bankName, setBankName] = useState("STATE BANK OF INDIA");
  const [paymentType, setPaymentType] = useState("Cash");
  const [depositorName, setDepositorName] = useState("");
  const [outputType, setOutputType] = useState<"PDF" | "Excel (.xls)" | "HTML">("PDF");
  const [submitted, setSubmitted] = useState(false);
  const isPeriodMonthValid = periodMonth.trim().length > 0;

  const data = useQuery(
    api.reports.getPfCombinedChallan,
    submitted && workspaceId && isPeriodMonthValid
      ? {
          workspaceId,
          periodMonth,
          includePastEmployees,
          pfAdminPct: Number(pfAdminPct) || 1.1,
          edliPct: Number(edliPct) || 0.5,
          edliAdminPct: Number(edliAdminPct) || 0.005,
        }
      : "skip"
  );

  const fmt = (n: number) => Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleExportPdf = () => {
    if (!data || !isPeriodMonthValid) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines = [
      "COMBINED CHALLAN OF A/C.NO.1, 2, 10, 21 & 22",
      `${bankName} | ${data.companyName} | Month: ${data.periodMonth}`,
      `Subscribers: ${data.subscriberCount} | PF Wages: ${fmt(data.totalPfWages)}`,
      `A/c 1: ${fmt(data.ac1)} | A/c 2: ${fmt(data.ac2)} | A/c 10: ${fmt(data.ac10)} | A/c 21: ${fmt(data.ac21)} | A/c 22: ${fmt(data.ac22)}`,
      `TOTAL: ${fmt(data.grandTotal)}`,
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
    a.download = "PF - Combined Challan Report.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded PF - Combined Challan Report.pdf");
  };

  const handleExportExcel = async () => {
    if (!data || !isPeriodMonthValid) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Combined Challan");
    ws.addRow(["COMBINED CHALLAN OF A/C.NO.1, 2, 10, 21 & 22"]);
    ws.addRow([data.companyName, data.periodMonth]);
    ws.addRow(["A/c 1", "A/c 2", "A/c 10", "A/c 21", "A/c 22", "TOTAL"]);
    ws.addRow([data.ac1, data.ac2, data.ac10, data.ac21, data.ac22, data.grandTotal]);
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "PF - Combined Challan Report.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded PF - Combined Challan Report.xlsx");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-5xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">PF - Combined Challan Report</h1>
            <button type="button" onClick={() => setShowOptions((v) => !v)} className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50">
              Options
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div>
              <label className="block font-medium text-slate-600 mb-1">
                Payroll Month <span className="text-red-500">*</span>
              </label>
              <input
                type="month"
                required
                value={periodMonth}
                onChange={(e) => {
                  setPeriodMonth(e.target.value);
                  if (!e.target.value.trim()) setSubmitted(false);
                }}
                className="rounded border border-slate-300 px-2.5 py-1.5"
              />
              {!isPeriodMonthValid && (
                <p role="alert" className="mt-1 text-[11px] font-medium text-red-600">
                  Please select Payroll Month
                </p>
              )}
            </div>
            <label className="flex items-center gap-1.5 pt-4">
              <input type="checkbox" checked={includePastEmployees} onChange={(e) => setIncludePastEmployees(e.target.checked)} />
              Include Past Employees
            </label>
          </div>

          {showOptions && (
            <div className="rounded border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">PF Admin Percentage</label>
                  <input value={pfAdminPct} onChange={(e) => setPfAdminPct(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white" />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">Percentage of EDLI</label>
                  <input value={edliPct} onChange={(e) => setEdliPct(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white" />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">EDLI Admin Percentage</label>
                  <input value={edliAdminPct} onChange={(e) => setEdliAdminPct(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white" />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">ESI Bank Name</label>
                  <input value={bankName} onChange={(e) => setBankName(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white" />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">Payment Type</label>
                  <select value={paymentType} onChange={(e) => setPaymentType(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white">
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">Depositor Name</label>
                  <input value={depositorName} onChange={(e) => setDepositorName(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white" />
                </div>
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
            <button
              type="button"
              disabled={!isPeriodMonthValid}
              onClick={() => {
                if (!isPeriodMonthValid) return;
                setSubmitted(true);
              }}
              className="rounded bg-[#0284C7] px-4 py-1.5 font-semibold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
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
            <div className="text-center space-y-0.5 border-b border-slate-200 pb-3">
              <div className="font-bold text-sm">COMBINED CHALLAN OF A/C.NO.1, 2, 10, 21 &amp; 22</div>
              <div className="font-semibold text-slate-700">{bankName}</div>
              <div className="font-bold underline">EMPLOYEES&apos; PROVIDENT FUND ORGANISATION</div>
              <div className="text-[11px] text-slate-500">(USE SEPARATE CHALLAN FOR EACH MONTH)</div>
            </div>

            <table className="w-full border-collapse border border-slate-300 text-xs">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Account</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-right">A/c 1</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-right">A/c 2</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-right">A/c 10</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-right">A/c 21</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-right">A/c 22</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-right">TOTAL</th>
                </tr>
              </thead>
              <tbody>
                <tr className="font-bold">
                  <td className="border border-slate-300 px-2 py-1.5">TOTAL</td>
                  <td className="border border-slate-300 px-2 py-1.5 text-right">{fmt(data.ac1)}</td>
                  <td className="border border-slate-300 px-2 py-1.5 text-right">{fmt(data.ac2)}</td>
                  <td className="border border-slate-300 px-2 py-1.5 text-right">{fmt(data.ac10)}</td>
                  <td className="border border-slate-300 px-2 py-1.5 text-right">{fmt(data.ac21)}</td>
                  <td className="border border-slate-300 px-2 py-1.5 text-right">{fmt(data.ac22)}</td>
                  <td className="border border-slate-300 px-2 py-1.5 text-right">{fmt(data.grandTotal)}</td>
                </tr>
              </tbody>
            </table>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[11px] pt-2">
              <div className="rounded border border-slate-200 p-3 space-y-1">
                <div className="font-bold">(for Bank&apos;s use only)</div>
                <div>Name of Establishment : <strong>{data.companyName}</strong></div>
                <div>Amount Received Rs. : <strong>{fmt(data.grandTotal)}</strong></div>
                <div>Name of the Depositor : {depositorName || "—"}</div>
              </div>
              <div className="rounded border border-slate-200 p-3 space-y-1">
                <div className="font-bold">(TO BE FILLED IN BY EMPLOYER)</div>
                <div>Name of the Bank : {bankName}</div>
                <div>Payment Type : {paymentType}</div>
                <div>Month : {data.periodMonth}</div>
              </div>
            </div>

            <div className="text-right text-[11px] text-slate-500 pt-2 border-t border-slate-200">
              Page 1 of 1
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
