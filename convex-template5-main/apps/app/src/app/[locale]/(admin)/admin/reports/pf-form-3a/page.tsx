"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

export default function PfForm3APage() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip"
  );

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [employeeMode, setEmployeeMode] = useState<"all" | "selected">("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showOptions, setShowOptions] = useState(false);

  // 9 Options fields
  const [empContribution, setEmpContribution] = useState("Yes/No");
  const [volContribution, setVolContribution] = useState("Yes/No");
  const [statRateFrom, setStatRateFrom] = useState("10");
  const [statRateTo, setStatRateTo] = useState("");
  const [doNotRoundOff, setDoNotRoundOff] = useState(false);
  const [showVpf, setShowVpf] = useState(false);
  const [showPaidMonthTitle, setShowPaidMonthTitle] = useState(false);
  const [generateWithPfArrears, setGenerateWithPfArrears] = useState(false);
  const [outputType, setOutputType] = useState<"PDF" | "Excel (.xls)" | "HTML">("PDF");

  const [submitted, setSubmitted] = useState(false);
  const isFromValid = fromDate.trim().length > 0;
  const isToValid = toDate.trim().length > 0;
  const isEmpValid = employeeMode === "all" || selectedIds.length > 0;
  const isFormValid = isFromValid && isToValid && isEmpValid;

  const data = useQuery(
    api.reports.getPfForm3A,
    submitted && workspaceId && isFormValid
      ? {
          workspaceId,
          fromDate,
          toDate,
          employeeMode,
          selectedEmployeeIds:
            employeeMode === "selected" ? (selectedIds as Id<"employees">[]) : undefined,
          doNotRoundOff,
          showVpf,
          generateWithPfArrears,
        }
      : "skip"
  );

  const toggleEmployee = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const fmt = (n: number) =>
    Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleExportPdf = () => {
    if (!data || !isFormValid) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines: string[] = [
      "EMPLOYEES' PROVIDENT FUND ORGANISATION - Form - 3A (Revised)",
      `${data.companyName} | Currency period: ${data.fromDate} to ${data.toDate}`,
      `Total Cards: ${data.cards.length}`,
      "",
    ];
    for (const c of data.cards) {
      lines.push(`${c.name} | Acct: ${c.accountNo || "-"} | Wages: ${fmt(c.totals.wages)} | EPF: ${fmt(c.totals.empEpf)} | Empr: ${fmt(c.totals.emprEpf)} | EPS: ${fmt(c.totals.eps)}`);
    }
    const stream =
      "BT /F1 8 Tf 36 760 Td 12 TL " +
      lines.slice(0, 55).map((l, i) => `${i === 0 ? "" : "T* "}(${esc(l)}) Tj`).join(" ") +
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
    a.download = "PF - Form 3A.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded PF - Form 3A.pdf");
  };

  const handleExportExcel = async () => {
    if (!data || !isFormValid) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Form 3A (Revised)");
    ws.addRow(["EMPLOYEES' PROVIDENT FUND ORGANISATION - Form - 3A (Revised)"]);
    ws.addRow([data.companyName, `${data.fromDate} to ${data.toDate}`]);
    ws.addRow(["Account No.", "Name / Surname", "Amount of Wages", "E.P.F", "E.P.F Contribution", "Pension Fund 8 1/3 %"]);
    for (const c of data.cards) {
      ws.addRow([c.accountNo || "", c.name, c.totals.wages, c.totals.empEpf, c.totals.emprEpf, c.totals.eps]);
    }
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "PF - Form 3A.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded PF - Form 3A.xlsx");
  };

  const handleDownloadText = (prefix: string) => {
    if (!data || !isFormValid) return;
    const lines = data.cards.map(
      (c: any) => `${c.accountNo || ""}#~#${c.name}#~#${c.totals.wages}#~#${c.totals.empEpf}#~#${c.totals.emprEpf}#~#${c.totals.eps}`
    );
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${prefix}_${fromDate}_to_${toDate}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${prefix}_${fromDate}_to_${toDate}.txt`);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-5xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">PF - Form 3A</h1>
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
                From Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  if (!e.target.value.trim()) setSubmitted(false);
                }}
                className="rounded border border-slate-300 px-2.5 py-1.5"
              />
              {!isFromValid && (
                <p role="alert" className="mt-1 text-[11px] font-medium text-red-600">
                  Please select From date
                </p>
              )}
            </div>

            <div>
              <label className="block font-medium text-slate-600 mb-1">
                To Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  if (!e.target.value.trim()) setSubmitted(false);
                }}
                className="rounded border border-slate-300 px-2.5 py-1.5"
              />
              {!isToValid && (
                <p role="alert" className="mt-1 text-[11px] font-medium text-red-600">
                  Please select To date
                </p>
              )}
            </div>

            <div className="flex items-center gap-4 pt-6">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="employeeMode"
                  checked={employeeMode === "all"}
                  onChange={() => {
                    setEmployeeMode("all");
                    setSubmitted(false);
                  }}
                />
                All Employees
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="employeeMode"
                  checked={employeeMode === "selected"}
                  onChange={() => {
                    setEmployeeMode("selected");
                    setSubmitted(false);
                  }}
                />
                Selected Employees
              </label>
            </div>
          </div>

          {employeeMode === "selected" && (
            <div className="rounded border border-slate-200 bg-slate-50 p-3 space-y-2 max-h-48 overflow-y-auto">
              <div className="font-medium text-slate-600">Select Employees:</div>
              {(employees ?? []).map((emp: any) => (
                <label key={emp._id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(String(emp._id))}
                    onChange={() => toggleEmployee(String(emp._id))}
                  />
                  <span>{`${emp.firstName ?? ""} ${emp.lastName ?? ""}`.trim() || emp.name || "—"}</span>
                </label>
              ))}
              {selectedIds.length === 0 && (
                <p role="alert" className="text-[11px] font-medium text-red-600">
                  Please select at least one employee
                </p>
              )}
            </div>
          )}

          {showOptions && (
            <div className="rounded border border-slate-200 bg-slate-50 p-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">Form 3A Employee Contribution</label>
                  <input value={empContribution} onChange={(e) => setEmpContribution(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white" />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">Form 3A Voluntary Contribution</label>
                  <input value={volContribution} onChange={(e) => setVolContribution(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white" />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">Form 3A Statutory Rate From</label>
                  <input value={statRateFrom} onChange={(e) => setStatRateFrom(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white" />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">Form 3A Statutory Rate To</label>
                  <input value={statRateTo} onChange={(e) => setStatRateTo(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white" />
                </div>
              </div>

              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={doNotRoundOff} onChange={(e) => setDoNotRoundOff(e.target.checked)} />
                  Do not round off values
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={showVpf} onChange={(e) => setShowVpf(e.target.checked)} />
                  Show VPF
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={showPaidMonthTitle} onChange={(e) => setShowPaidMonthTitle(e.target.checked)} />
                  Show paid month in report title
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={generateWithPfArrears} onChange={(e) => setGenerateWithPfArrears(e.target.checked)} />
                  Generate with PF arrears
                </label>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-medium text-slate-600">Report Output Type:</span>
                <select value={outputType} onChange={(e) => setOutputType(e.target.value as any)} className="rounded border border-slate-300 px-2 py-1 bg-white">
                  <option value="HTML">HTML</option>
                  <option value="PDF">PDF</option>
                  <option value="Excel (.xls)">Excel (.xls)</option>
                </select>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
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
            <button
              type="button"
              disabled={!data || !isFormValid}
              onClick={() => handleDownloadText("PF_Form3A_Returns")}
              className="rounded border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Generate Returns File
            </button>
            <button
              type="button"
              disabled={!data || !isFormValid}
              onClick={() => handleDownloadText("PF_Form3A_EDI")}
              className="rounded border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Generate EDI Format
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
          <div className="space-y-6">
            {data.cards.map((c: any) => (
              <div key={c._id} className="rounded-lg border border-slate-300 bg-white p-6 space-y-4">
                <div className="text-center space-y-0.5">
                  <div className="text-[10px] text-slate-500">( For Unexempted Establishments Only )</div>
                  <div className="font-bold text-sm">EMPLOYEES&apos; PROVIDENT FUND ORGANISATION</div>
                  <div className="text-[11px] text-slate-600">
                    THE EMPLOYEES&apos; PROVIDENT FUND SCHEME, 1952 [Paras 35 &amp; 42 ] AND THE EMPLOYEES&apos; PENSION SCHEME, 1995 [Para 19]
                  </div>
                  <div className="inline-block border border-slate-800 px-4 py-1 font-bold text-sm mt-1">
                    Form - 3A (Revised)
                  </div>
                  <div className="text-[11px] font-medium pt-1">
                    Contribution Card for currency period from {data.fromDate} to {data.toDate}
                    {showPaidMonthTitle ? " (Paid Month)" : ""}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 border border-slate-300 p-3 text-[11px]">
                  <div>1. Account No.: {c.accountNo || "—"}</div>
                  <div>5. Statutory Rate of Contribution: {statRateFrom}%{statRateTo ? ` to ${statRateTo}%` : ""}</div>
                  <div>2. Name / Surname: {c.name || "—"}</div>
                  <div>6. Voluntary Higher Rate of Employees&apos; Contribution if any: —</div>
                  <div>3. Father&apos;s / Husband&apos;s name.: {c.fatherOrHusbandName || "—"}</div>
                  <div>7. Employees&apos; Contribution on higher wages to EPF: {empContribution}</div>
                  <div>4. Name and Address of the Factory / Establishment: {data.companyName}{data.companyAddress ? `, ${data.companyAddress}` : ""}</div>
                  <div>8. Voluntary Contribution to Pension Fund on higher wages: {volContribution}</div>
                </div>

                <table className="w-full border-collapse border border-slate-300 text-[11px]">
                  <thead>
                    <tr className="bg-slate-100">
                      <th rowSpan={2} className="border border-slate-300 p-1.5 text-left">Month (1)</th>
                      <th colSpan={2} className="border border-slate-300 p-1 text-center">MEMBER&apos;S SHARE</th>
                      <th colSpan={2} className="border border-slate-300 p-1 text-center">EMPLOYER&apos;S SHARE</th>
                      <th rowSpan={2} className="border border-slate-300 p-1.5 text-center">Ref. of Advance (6)</th>
                      <th rowSpan={2} className="border border-slate-300 p-1.5 text-center">Period of non contributory service (7)</th>
                      <th rowSpan={2} className="border border-slate-300 p-1.5 text-left">Remarks (8)</th>
                    </tr>
                    <tr className="bg-slate-100 text-[10px]">
                      <th className="border border-slate-300 p-1 text-right">Amount of Wages (2)</th>
                      <th className="border border-slate-300 p-1 text-right">E.P.F (3)</th>
                      <th className="border border-slate-300 p-1 text-right">E.P.F Contribution (4)</th>
                      <th className="border border-slate-300 p-1 text-right">Pension Fund Contribution 8 1/3 % (5)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.months.map((m: any, idx: number) => (
                      <tr key={idx}>
                        <td className="border border-slate-300 p-1.5">{m.month}</td>
                        <td className="border border-slate-300 p-1.5 text-right">{fmt(m.wages)}</td>
                        <td className="border border-slate-300 p-1.5 text-right">{fmt(m.empEpf)}</td>
                        <td className="border border-slate-300 p-1.5 text-right">{fmt(m.emprEpf)}</td>
                        <td className="border border-slate-300 p-1.5 text-right">{fmt(m.eps)}</td>
                        <td className="border border-slate-300 p-1.5 text-center">—</td>
                        <td className="border border-slate-300 p-1.5 text-center">—</td>
                        <td className="border border-slate-300 p-1.5">—</td>
                      </tr>
                    ))}
                    <tr>
                      <td className="border border-slate-300 p-1.5">Supplimentary if any</td>
                      <td className="border border-slate-300 p-1.5 text-right">0.00</td>
                      <td className="border border-slate-300 p-1.5 text-right">0.00</td>
                      <td className="border border-slate-300 p-1.5 text-right">0.00</td>
                      <td className="border border-slate-300 p-1.5 text-right">0.00</td>
                      <td className="border border-slate-300 p-1.5 text-center">—</td>
                      <td className="border border-slate-300 p-1.5 text-center">—</td>
                      <td className="border border-slate-300 p-1.5">—</td>
                    </tr>
                    <tr className="bg-slate-50 font-bold">
                      <td className="border border-slate-300 p-1.5">TOTAL</td>
                      <td className="border border-slate-300 p-1.5 text-right">{fmt(c.totals.wages)}</td>
                      <td className="border border-slate-300 p-1.5 text-right">{fmt(c.totals.empEpf)}</td>
                      <td className="border border-slate-300 p-1.5 text-right">{fmt(c.totals.emprEpf)}</td>
                      <td className="border border-slate-300 p-1.5 text-right">{fmt(c.totals.eps)}</td>
                      <td className="border border-slate-300 p-1.5 text-center">—</td>
                      <td className="border border-slate-300 p-1.5 text-center">—</td>
                      <td className="border border-slate-300 p-1.5">—</td>
                    </tr>
                  </tbody>
                </table>

                <div className="text-[10px] text-slate-700 space-y-1">
                  <p>
                    Certified that the total amount of contribution (both shares) indicated in this card i.e., Rs. {fmt(c.totals.ac1Total)} has already been remitted in full in E.P.F A/c No. 1 and Pension Fund A/c No. 10 Rs. {fmt(c.totals.ac10Total)}
                  </p>
                </div>

                <div className="flex justify-between pt-4 text-[11px] font-medium">
                  <div>Date : {new Date().toISOString().slice(0, 10)}</div>
                  <div>Signature of Employer with Office Seal</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
