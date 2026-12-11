"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

export default function PfCombinedChallanV1Page() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [pfFilingLocation, setPfFilingLocation] = useState("");
  const [periodMonth, setPeriodMonth] = useState("2026-12");
  const [includePastEmployees, setIncludePastEmployees] = useState(false);
  const [showOptions, setShowOptions] = useState(false);

  // 6 Options checkboxes (all default false)
  const [showEpsBasic, setShowEpsBasic] = useState(false);
  const [suppressEmpAc21, setSuppressEmpAc21] = useState(false);
  const [suppressAdminAc21, setSuppressAdminAc21] = useState(false);
  const [includeVpfInPf, setIncludeVpfInPf] = useState(false);
  const [showZeroPfEmployees, setShowZeroPfEmployees] = useState(false);
  const [generateWithPfArrears, setGenerateWithPfArrears] = useState(false);

  // 3 Options textboxes
  const [depositorName, setDepositorName] = useState("");
  const [accountGroupNo, setAccountGroupNo] = useState("");
  const [bankName, setBankName] = useState("STATE BANK OF INDIA");

  // 2 Options dropdowns
  const [paymentType, setPaymentType] = useState("Cash");
  const [outputType, setOutputType] = useState<"PDF" | "Excel (.xls)" | "HTML">("PDF");

  const [submitted, setSubmitted] = useState(false);
  const isFormValid = pfFilingLocation.trim().length > 0 && periodMonth.trim().length > 0;

  const data = useQuery(
    api.reports.getPfCombinedChallanV1,
    submitted && workspaceId && isFormValid
      ? {
          workspaceId,
          periodMonth,
          pfFilingLocation,
          includePastEmployees,
          showEpsBasic,
          suppressEmpAc21,
          suppressAdminAc21,
          includeVpfInPf,
          showZeroPfEmployees,
          generateWithPfArrears,
        }
      : "skip"
  );

  const fmt = (n: number | null | undefined) =>
    n === null || n === undefined
      ? "—"
      : Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const [yearStr, monthStr] = periodMonth.split("-");

  const handleExportPdf = () => {
    if (!data || !isFormValid) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines = [
      "COMBINED CHALLAN OF A/C.NO.1, 2, 10, 21 & 22 (V1)",
      `${bankName} | ${data.companyName} | Month: ${data.periodMonth}`,
      `Subscribers A/c 1: ${data.subscriberCountAc1} | A/c 10: ${data.subscriberCountAc10} | A/c 21: ${data.subscriberCountAc21}`,
      ...data.rows.map(
        (r: any) =>
          `${r.sl}. ${r.particular} | A/c1:${fmt(r.ac1)} A/c2:${fmt(r.ac2)} A/c10:${fmt(r.ac10)} A/c21:${fmt(r.ac21)} A/c22:${fmt(r.ac22)} | TOT:${fmt(r.total)}`
      ),
      `TOTAL: A/c1:${fmt(data.totals.ac1)} A/c2:${fmt(data.totals.ac2)} A/c10:${fmt(data.totals.ac10)} A/c21:${fmt(data.totals.ac21)} A/c22:${fmt(data.totals.ac22)} | GRAND TOTAL:${fmt(data.totals.grandTotal)}`,
    ];
    const stream =
      "BT /F1 8 Tf 36 760 Td 13 TL " +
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
    for (const off of offsets) pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
    pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
    const blob = new Blob([pdf], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "PF - Combined Challan Report V1.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded PF - Combined Challan Report V1.pdf");
  };

  const handleExportExcel = async () => {
    if (!data || !isFormValid) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Combined Challan V1");
    ws.addRow(["COMBINED CHALLAN OF A/C.NO.1, 2, 10, 21 & 22"]);
    ws.addRow([data.companyName, data.periodMonth, bankName]);
    ws.addRow(["Sl No.", "Particular", "A/c No.1", "A/c No.2", "A/c No.10", "A/c No.21", "A/c No.22", "TOTAL"]);
    for (const r of data.rows) {
      ws.addRow([r.sl, r.particular, r.ac1 ?? 0, r.ac2 ?? 0, r.ac10 ?? 0, r.ac21 ?? 0, r.ac22 ?? 0, r.total ?? 0]);
    }
    ws.addRow([
      "",
      "TOTAL",
      data.totals.ac1,
      data.totals.ac2,
      data.totals.ac10,
      data.totals.ac21,
      data.totals.ac22,
      data.totals.grandTotal,
    ]);
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "PF - Combined Challan Report V1.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded PF - Combined Challan Report V1.xlsx");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-5xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">PF - Combined Challan Report V1</h1>
            <button
              type="button"
              onClick={() => setShowOptions((v) => !v)}
              className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              Options
            </button>
          </div>

          <div className="flex flex-wrap items-start gap-6">
            <div>
              <label className="block font-medium text-slate-600 mb-1">
                PF Filing Location <span className="text-red-500">*</span>
              </label>
              <select
                value={pfFilingLocation}
                onChange={(e) => {
                  setPfFilingLocation(e.target.value);
                  if (!e.target.value.trim()) setSubmitted(false);
                }}
                className="rounded border border-slate-300 px-2.5 py-1.5 bg-white min-w-[180px]"
              >
                <option value="">-- Select --</option>
                <option value="----ALL----">----ALL----</option>
              </select>
              {!pfFilingLocation.trim() && (
                <p role="alert" className="mt-1 text-[11px] font-medium text-red-600">
                  Please select PF filing location
                </p>
              )}
            </div>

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
            </div>

            <label className="flex items-center gap-1.5 pt-6">
              <input
                type="checkbox"
                checked={includePastEmployees}
                onChange={(e) => setIncludePastEmployees(e.target.checked)}
              />
              Include Past Employees
            </label>
          </div>

          {showOptions && (
            <div className="rounded border border-slate-200 bg-slate-50 p-4 space-y-4">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={showEpsBasic} onChange={(e) => setShowEpsBasic(e.target.checked)} />
                  Show EPS Basic
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={suppressEmpAc21} onChange={(e) => setSuppressEmpAc21(e.target.checked)} />
                  Suppress Employee Charges For Account 21
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={suppressAdminAc21} onChange={(e) => setSuppressAdminAc21(e.target.checked)} />
                  Suppress Administrative Charges For Account 21
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={includeVpfInPf} onChange={(e) => setIncludeVpfInPf(e.target.checked)} />
                  Include VPF in PF
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={showZeroPfEmployees} onChange={(e) => setShowZeroPfEmployees(e.target.checked)} />
                  Show employees for whom PF is zero
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={generateWithPfArrears} onChange={(e) => setGenerateWithPfArrears(e.target.checked)} />
                  Generate with PF arrears
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">Depositor Name</label>
                  <input value={depositorName} onChange={(e) => setDepositorName(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white" />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">Account Group No</label>
                  <input value={accountGroupNo} onChange={(e) => setAccountGroupNo(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white" />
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
                  <label className="block text-[11px] text-slate-600 mb-0.5">Report Output Type:</label>
                  <select value={outputType} onChange={(e) => setOutputType(e.target.value as any)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white">
                    <option value="HTML">HTML</option>
                    <option value="PDF">PDF</option>
                    <option value="Excel (.xls)">Excel (.xls)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              disabled={!isFormValid}
              onClick={() => {
                if (!isFormValid) return;
                setSubmitted(true);
              }}
              className="rounded bg-[#0284C7] px-4 py-1.5 font-semibold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Generate
            </button>
            {data && (
              <>
                <button type="button" onClick={handleExportPdf} className="rounded border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50">
                  Download PDF (.pdf)
                </button>
                <button type="button" onClick={handleExportExcel} className="rounded border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50">
                  Download Excel (.xlsx)
                </button>
              </>
            )}
          </div>
        </div>

        {data && (
          <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex justify-between items-start text-[10px] text-slate-500">
              <span></span>
              <span className="font-semibold">ORIGINAL/DUPLICATE/ TRIPLICATE/ QUADRUPLICATE</span>
            </div>

            <div className="text-center space-y-0.5">
              <div className="font-bold text-sm">COMBINED CHALLAN OF A/C.NO.1, 2, 10, 21 &amp; 22</div>
              <div className="font-semibold">{bankName}</div>
              <div className="font-semibold">EMPLOYEES&apos; PROVIDENT FUND ORGANISATION</div>
              <div className="text-[11px] text-slate-500">(USE SEPARATE CHALLAN FOR EACH MONTH)</div>
            </div>

            <div className="grid grid-cols-3 gap-2 border border-slate-300 p-2 text-[11px]">
              <div>Establishment Code No.: —</div>
              <div>Account Group No.: {accountGroupNo || "—"}</div>
              <div>Pay Type Cheque/Cash: {paymentType}</div>
              <div>Dues for the Month of: Employee&apos;s Share {monthStr}/{yearStr}</div>
              <div>Employer&apos;s Share {monthStr}/{yearStr}</div>
              <div>Date of Payment: —</div>
              <div>Total No. of Subscriber — A/c 1: {data.subscriberCountAc1} | A/c 10: {data.subscriberCountAc10} | A/c 21: {data.subscriberCountAc21}</div>
              <div className="col-span-2">Total Wages Due — A/c 1: {fmt(data.wagesDueAc1)} | A/c 10: {fmt(data.wagesDueAc10)} | A/c 21: {fmt(data.wagesDueAc21)}</div>
            </div>

            <div className="text-[11px] font-semibold">PART-01</div>
            <table className="w-full border-collapse border border-slate-300 text-[11px]">
              <thead>
                <tr className="bg-slate-100">
                  <th rowSpan={2} className="border border-slate-300 p-2 text-center">Sl No.</th>
                  <th rowSpan={2} className="border border-slate-300 p-2 text-left">Particular</th>
                  <th colSpan={6} className="border border-slate-300 p-1 text-center">-----------AMOUNT(in Rupees)-----------</th>
                </tr>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 p-2 text-right">A/c No.1</th>
                  <th className="border border-slate-300 p-2 text-right">A/c No.2</th>
                  <th className="border border-slate-300 p-2 text-right">A/c No.10</th>
                  <th className="border border-slate-300 p-2 text-right">A/c No.21</th>
                  <th className="border border-slate-300 p-2 text-right">A/c No.22</th>
                  <th className="border border-slate-300 p-2 text-right">TOTAL</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r: any) => (
                  <tr key={r.sl}>
                    <td className="border border-slate-300 p-2 text-center">{r.sl}</td>
                    <td className="border border-slate-300 p-2">{r.particular}</td>
                    <td className="border border-slate-300 p-2 text-right">{fmt(r.ac1)}</td>
                    <td className="border border-slate-300 p-2 text-right">{fmt(r.ac2)}</td>
                    <td className="border border-slate-300 p-2 text-right">{fmt(r.ac10)}</td>
                    <td className="border border-slate-300 p-2 text-right">{fmt(r.ac21)}</td>
                    <td className="border border-slate-300 p-2 text-right">{fmt(r.ac22)}</td>
                    <td className="border border-slate-300 p-2 text-right font-medium">{fmt(r.total)}</td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-bold">
                  <td className="border border-slate-300 p-2" colSpan={2}>TOTAL</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.totals.ac1)}</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.totals.ac2)}</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.totals.ac10)}</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.totals.ac21)}</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.totals.ac22)}</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.totals.grandTotal)}</td>
                </tr>
              </tbody>
            </table>

            <div className="grid grid-cols-2 gap-4 pt-2 text-[11px]">
              <div className="border border-slate-200 p-3 space-y-1">
                <div className="font-semibold">(for Bank&apos;s use only)</div>
                <div>Name of Establishment : {data.companyName}</div>
                <div>Address : {data.companyAddress || "—"}</div>
                <div>Amount Received Rs. : {fmt(data.totals.grandTotal)}</div>
                <div>Name of the Depositor : {depositorName || "—"}</div>
                <div>Signature of the Depositor : —</div>
              </div>
              <div className="border border-slate-200 p-3 space-y-1">
                <div className="font-semibold">(TO BE FILLED IN BY EMPLOYER)</div>
                <div>Name of the Bank : {bankName}</div>
                <div>Cheque No. : —</div>
                <div>Date : —</div>
              </div>
            </div>

            <div className="text-right text-[10px] text-slate-500">Page 1 of 1</div>
          </div>
        )}
      </div>
    </div>
  );
}
