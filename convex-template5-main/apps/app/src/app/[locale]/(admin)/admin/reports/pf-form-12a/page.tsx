"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

export default function PfForm12APage() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [periodMonth, setPeriodMonth] = useState("2026-12");
  const [lastMonthSubscribers, setLastMonthSubscribers] = useState(0);
  const [newSubscribers, setNewSubscribers] = useState(0);
  const [leftSubscribers, setLeftSubscribers] = useState(0);
  const [includePastEmployees, setIncludePastEmployees] = useState(false);
  const [showOptions, setShowOptions] = useState(false);

  // 16 Options fields
  const [edliPct, setEdliPct] = useState("0.50");
  const [pfAdminPct, setPfAdminPct] = useState("1.10");
  const [edliAdminPct, setEdliAdminPct] = useState("0.005");
  const [calcEdliOnFull, setCalcEdliOnFull] = useState(false);
  const [showVpf, setShowVpf] = useState(false);
  const [roundOff, setRoundOff] = useState(false);
  const [exemptedType, setExemptedType] = useState("");
  const [showZeroPf, setShowZeroPf] = useState(false);
  const [calcChallan22OnFull, setCalcChallan22OnFull] = useState(false);
  const [showAccount22, setShowAccount22] = useState(false);
  const [showEpsBasic, setShowEpsBasic] = useState(false);
  const [epsBasicItem, setEpsBasicItem] = useState("EPS BASIC");
  const [adminPctItem, setAdminPctItem] = useState("TOTAL DEDUCTIONS");
  const [edliPctItem, setEdliPctItem] = useState("TOTAL DEDUCTIONS");
  const [edliAdminPctItem, setEdliAdminPctItem] = useState("TOTAL DEDUCTIONS");
  const [outputType, setOutputType] = useState<"PDF" | "Excel (.xls)" | "HTML">("PDF");

  const [submitted, setSubmitted] = useState(false);

  const data = useQuery(
    api.reports.getPfForm12A,
    submitted && workspaceId
      ? {
          workspaceId,
          periodMonth,
          lastMonthSubscribers: Number(lastMonthSubscribers) || 0,
          newSubscribers: Number(newSubscribers) || 0,
          leftSubscribers: Number(leftSubscribers) || 0,
          includePastEmployees,
          edliPct: Number(edliPct) || 0.5,
          pfAdminPct: Number(pfAdminPct) || 1.1,
          edliAdminPct: Number(edliAdminPct) || 0.005,
          calcEdliOnFull,
          showVpf,
          roundOff,
          showZeroPf,
          showAccount22,
        }
      : "skip"
  );

  const fmt = (n: number) =>
    Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleExportPdf = () => {
    if (!data) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines = [
      "EMPLOYEES' PROVIDENT FUND ORGANISATION - FORM 12-A (REVISED)",
      `${data.companyName} | Month: ${data.periodMonth} | Statutory rate: 12%`,
      `E.P.F. A/c No. 01: Wages ${fmt(data.ac1.wages)} | Emp ${fmt(data.ac1.empDue)} | Empr ${fmt(data.ac1.emprDue)} | Admin ${fmt(data.ac1.adminDue)}`,
      `Pension Fund A/c No. 10: Wages ${fmt(data.ac10.wages)} | Empr ${fmt(data.ac10.emprDue)}`,
      `E.D.L.I. A/c No. 21: Wages ${fmt(data.ac21.wages)} | Empr ${fmt(data.ac21.emprDue)} | Admin ${fmt(data.ac21.adminDue)}`,
      `Net Subscribers: ${data.netSubscribers}`,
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
    a.download = "PF - Form 12A - PF Monthly Statement of Consolidation paid.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded PF - Form 12A - PF Monthly Statement of Consolidation paid.pdf");
  };

  const handleExportExcel = async () => {
    if (!data) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("FORM 12-A");
    ws.addRow(["FORM 12-A (REVISED) - EMPLOYEES' PROVIDENT FUND ORGANISATION"]);
    ws.addRow([data.companyName, data.periodMonth]);
    ws.addRow([
      "Particulars",
      "Wages",
      "Recovered from Employees",
      "Payable by Employer",
      "Employees' Remitted",
      "VPF Remitted",
      "Employer's Remitted",
      "Admin Due",
      "Admin Remitted",
    ]);
    ws.addRow([
      "E.P.F. A/c. No. 01",
      data.ac1.wages,
      data.ac1.empDue,
      data.ac1.emprDue,
      data.ac1.empRemitted,
      data.ac1.vpfRemitted,
      data.ac1.emprRemitted,
      data.ac1.adminDue,
      data.ac1.adminRemitted,
    ]);
    ws.addRow([
      "Pension Fund A/c. No. 10",
      data.ac10.wages,
      0,
      data.ac10.emprDue,
      0,
      0,
      data.ac10.emprRemitted,
      0,
      0,
    ]);
    ws.addRow([
      "E.D.L.I. A/c. No. 21",
      data.ac21.wages,
      0,
      data.ac21.emprDue,
      0,
      0,
      data.ac21.emprRemitted,
      data.ac21.adminDue,
      data.ac21.adminRemitted,
    ]);
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "PF - Form 12A - PF Monthly Statement of Consolidation paid.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded PF - Form 12A - PF Monthly Statement of Consolidation paid.xlsx");
  };

  const handleGenerateReturnsFile = () => {
    if (!data) return;
    const content = `FORM12A|${data.periodMonth}|AC1:${data.ac1.wages}|AC10:${data.ac10.wages}|AC21:${data.ac21.wages}`;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `PF_Form12A_Returns_${periodMonth}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded PF_Form12A_Returns_${periodMonth}.txt`);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">
              PF - Form 12A - PF Monthly Statement of Consolidation paid
            </h1>
            <button
              type="button"
              onClick={() => setShowOptions((v) => !v)}
              className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              Options
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-5 items-end">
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
              <label className="block font-medium text-slate-600 mb-1">No of Subscriber as per last month:</label>
              <input
                type="number"
                value={lastMonthSubscribers}
                onChange={(e) => setLastMonthSubscribers(Number(e.target.value))}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">No of New Subscribers:</label>
              <input
                type="number"
                value={newSubscribers}
                onChange={(e) => setNewSubscribers(Number(e.target.value))}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">No of Subscribers left Service:</label>
              <input
                type="number"
                value={leftSubscribers}
                onChange={(e) => setLeftSubscribers(Number(e.target.value))}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              />
            </div>
            <label className="flex items-center gap-2 pb-1.5">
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
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">Percentage of EDLI</label>
                  <input value={edliPct} onChange={(e) => setEdliPct(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white" />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">PF Admin Percentage</label>
                  <input value={pfAdminPct} onChange={(e) => setPfAdminPct(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white" />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">EDLI Admin Percentage</label>
                  <input value={edliAdminPct} onChange={(e) => setEdliAdminPct(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white" />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">Exempted Type</label>
                  <input value={exemptedType} onChange={(e) => setExemptedType(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white" />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={calcEdliOnFull} onChange={(e) => setCalcEdliOnFull(e.target.checked)} />
                  Calc EDLI on Full
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={showVpf} onChange={(e) => setShowVpf(e.target.checked)} />
                  Show VPF in PF Statement ?
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={roundOff} onChange={(e) => setRoundOff(e.target.checked)} />
                  Round Off Form12A Values ?
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={showZeroPf} onChange={(e) => setShowZeroPf(e.target.checked)} />
                  Show employees for whom PF is zero
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={calcChallan22OnFull} onChange={(e) => setCalcChallan22OnFull(e.target.checked)} />
                  Calculate PF EDLI Admin Charges under Challan No. 22 on full PF Basic
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={showAccount22} onChange={(e) => setShowAccount22(e.target.checked)} />
                  Show Account No. 22
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={showEpsBasic} onChange={(e) => setShowEpsBasic(e.target.checked)} />
                  Show EPS Basic
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">EPS Basic Item</label>
                  <select value={epsBasicItem} onChange={(e) => setEpsBasicItem(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white">
                    <option value="EPS BASIC">EPS BASIC</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">Admin Percentage Item</label>
                  <select value={adminPctItem} onChange={(e) => setAdminPctItem(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white">
                    <option value="TOTAL DEDUCTIONS">TOTAL DEDUCTIONS</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">EDLI Percentage Item</label>
                  <select value={edliPctItem} onChange={(e) => setEdliPctItem(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white">
                    <option value="TOTAL DEDUCTIONS">TOTAL DEDUCTIONS</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">EDLI Admin Percentage Item</label>
                  <select value={edliAdminPctItem} onChange={(e) => setEdliAdminPctItem(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white">
                    <option value="TOTAL DEDUCTIONS">TOTAL DEDUCTIONS</option>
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

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setSubmitted(true)}
              className="rounded bg-[#0284C7] px-4 py-1.5 font-semibold text-white hover:bg-sky-700"
            >
              Generate
            </button>
            <button
              type="button"
              disabled={!data}
              onClick={handleGenerateReturnsFile}
              className="rounded border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Generate Returns File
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
            <div className="text-center space-y-0.5">
              <div className="font-bold text-sm">EMPLOYEES&apos; PROVIDENT FUND ORGANISATION</div>
              <div className="text-[11px]">( ONLY FOR ESTABLISHMENT )</div>
              <div className="font-bold text-sm">FORM 12-A (REVISED)</div>
              <div className="text-[11px] text-slate-600">
                EMPLOYEES&apos; PROVIDENT FUND AND MISC. PRO. ACT 1952 - EMPLOYEES&apos; PENSION SCHEME 1995 [PARA 20(4)]
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 border border-slate-300 p-3 text-[11px]">
              <div>
                <div><span className="font-semibold">Name and Address of the Establishment:</span> {data.companyName}{data.companyAddress ? `, ${data.companyAddress}` : ""}</div>
                <div>Statement of contribution for the month of {data.periodMonth}</div>
                <div>Statutory rate of contribution: 12%</div>
              </div>
              <div>
                <div>Code No.: —</div>
                <div>( To be filled by EPFO) Group Code: — | Establishment Status: —</div>
              </div>
            </div>

            <table className="w-full border-collapse border border-slate-300 text-[11px]">
              <thead>
                <tr className="bg-slate-100">
                  <th rowSpan={2} className="border border-slate-300 p-2 text-left">Particulars (1)</th>
                  <th rowSpan={2} className="border border-slate-300 p-2 text-right">Wages on which contributions are payable (2)</th>
                  <th colSpan={2} className="border border-slate-300 p-1 text-center">Amount of contribution (3)</th>
                  <th colSpan={3} className="border border-slate-300 p-1 text-center">Amount of contribution remitted (4)</th>
                  <th rowSpan={2} className="border border-slate-300 p-2 text-right">Amount of administrative charges due (5)</th>
                  <th rowSpan={2} className="border border-slate-300 p-2 text-right">Amount of administrative charges remitted (6)</th>
                  <th rowSpan={2} className="border border-slate-300 p-2 text-center">Date of remittance (7)</th>
                </tr>
                <tr className="bg-slate-100 text-[10px]">
                  <th className="border border-slate-300 p-1 text-right">Recovered from Employees</th>
                  <th className="border border-slate-300 p-1 text-right">Payable by Employer</th>
                  <th className="border border-slate-300 p-1 text-right">Employees&apos;</th>
                  <th className="border border-slate-300 p-1 text-right">VPF</th>
                  <th className="border border-slate-300 p-1 text-right">Employer&apos;s</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-300 p-2 font-medium">E.P.F. A/c. No. 01</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.ac1.wages)}</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.ac1.empDue)}</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.ac1.emprDue)}</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.ac1.empRemitted)}</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.ac1.vpfRemitted)}</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.ac1.emprRemitted)}</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.ac1.adminDue)}</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.ac1.adminRemitted)}</td>
                  <td className="border border-slate-300 p-2 text-center">—</td>
                </tr>
                <tr>
                  <td className="border border-slate-300 p-2 font-medium">Pension Fund A/c. No. 10</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.ac10.wages)}</td>
                  <td className="border border-slate-300 p-2 text-right">-Nil-</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.ac10.emprDue)}</td>
                  <td className="border border-slate-300 p-2 text-right">-Nil-</td>
                  <td className="border border-slate-300 p-2 text-right">-Nil-</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.ac10.emprRemitted)}</td>
                  <td className="border border-slate-300 p-2 text-right">-Nil-</td>
                  <td className="border border-slate-300 p-2 text-right">-Nil-</td>
                  <td className="border border-slate-300 p-2 text-center">—</td>
                </tr>
                <tr>
                  <td className="border border-slate-300 p-2 font-medium">E.D.L.I. A/c. No. 21</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.ac21.wages)}</td>
                  <td className="border border-slate-300 p-2 text-right">-Nil-</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.ac21.emprDue)}</td>
                  <td className="border border-slate-300 p-2 text-right">-Nil-</td>
                  <td className="border border-slate-300 p-2 text-right">-Nil-</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.ac21.emprRemitted)}</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.ac21.adminDue)}</td>
                  <td className="border border-slate-300 p-2 text-right">{fmt(data.ac21.adminRemitted)}</td>
                  <td className="border border-slate-300 p-2 text-center">—</td>
                </tr>
                {data.showAccount22 && (
                  <tr>
                    <td className="border border-slate-300 p-2 font-medium">A/c. No. 22</td>
                    <td className="border border-slate-300 p-2 text-right">{fmt(data.ac21.wages)}</td>
                    <td className="border border-slate-300 p-2 text-right">-Nil-</td>
                    <td className="border border-slate-300 p-2 text-right">0.00</td>
                    <td className="border border-slate-300 p-2 text-right">-Nil-</td>
                    <td className="border border-slate-300 p-2 text-right">-Nil-</td>
                    <td className="border border-slate-300 p-2 text-right">0.00</td>
                    <td className="border border-slate-300 p-2 text-right">{fmt(data.ac21.adminDue)}</td>
                    <td className="border border-slate-300 p-2 text-right">{fmt(data.ac21.adminRemitted)}</td>
                    <td className="border border-slate-300 p-2 text-center">—</td>
                  </tr>
                )}
              </tbody>
            </table>

            <div className="grid grid-cols-2 gap-4 text-[11px]">
              <div className="border border-slate-300 p-3 space-y-1">
                <div className="font-semibold">Total No. of Employees: {data.totalEmployees}</div>
                <div>(a) Contract: — | (b) Rest: — | (c) Total: {data.totalEmployees}</div>
                <div className="pt-2 font-semibold">Name and Address of the bank in which the amount is remitted:</div>
                <div>—</div>
              </div>
              <table className="w-full border-collapse border border-slate-300 text-[11px]">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-300 p-1.5 text-left">Details of Subscribers</th>
                    <th className="border border-slate-300 p-1.5 text-right">EPF</th>
                    <th className="border border-slate-300 p-1.5 text-right">EPS</th>
                    <th className="border border-slate-300 p-1.5 text-right">EDLI</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-slate-300 p-1.5">No. of subscribers as per last month (Vide Form 12A)</td>
                    <td className="border border-slate-300 p-1.5 text-right">{data.lastMonthSubscribers}</td>
                    <td className="border border-slate-300 p-1.5 text-right">{data.lastMonthSubscribers}</td>
                    <td className="border border-slate-300 p-1.5 text-right">{data.lastMonthSubscribers}</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-1.5">No. of New Subscribers (Vide Form 5)</td>
                    <td className="border border-slate-300 p-1.5 text-right">{data.newSubscribers}</td>
                    <td className="border border-slate-300 p-1.5 text-right">{data.newSubscribers}</td>
                    <td className="border border-slate-300 p-1.5 text-right">{data.newSubscribers}</td>
                  </tr>
                  <tr>
                    <td className="border border-slate-300 p-1.5">No. of Subscribers left service (Vide Form 10)</td>
                    <td className="border border-slate-300 p-1.5 text-right">{data.leftSubscribers}</td>
                    <td className="border border-slate-300 p-1.5 text-right">{data.leftSubscribers}</td>
                    <td className="border border-slate-300 p-1.5 text-right">{data.leftSubscribers}</td>
                  </tr>
                  <tr className="font-bold bg-slate-50">
                    <td className="border border-slate-300 p-1.5">(Net) Total No. of Subscribers</td>
                    <td className="border border-slate-300 p-1.5 text-right">{data.netSubscribers}</td>
                    <td className="border border-slate-300 p-1.5 text-right">{data.netSubscribers}</td>
                    <td className="border border-slate-300 p-1.5 text-right">{data.netSubscribers}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="pt-6 text-right text-[11px] font-medium">
              Signature of the Employer (with office seal)
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
