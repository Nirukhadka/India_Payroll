"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";

const MONTHS = [
  { value: "2026-12", label: "Dec 2026" },
  { value: "2026-11", label: "Nov 2026" },
  { value: "2026-10", label: "Oct 2026" },
  { value: "2026-09", label: "Sep 2026" },
  { value: "2026-08", label: "Aug 2026" },
  { value: "2026-07", label: "Jul 2026" },
  { value: "2026-06", label: "Jun 2026" },
  { value: "2026-05", label: "May 2026" },
  { value: "2026-04", label: "Apr 2026" },
];

export default function PfForm6APage() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip"
  );

  const [fromMonth, setFromMonth] = useState("");
  const [employeeMode, setEmployeeMode] = useState<"all" | "selected">("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showOptions, setShowOptions] = useState(false);

  // 8 Options fields
  const [showVpfCount, setShowVpfCount] = useState(false);
  const [showRemarks, setShowRemarks] = useState(false);
  const [showDateOfRemittance, setShowDateOfRemittance] = useState(false);
  const [pfAdminPct, setPfAdminPct] = useState("1.10");
  const [edliPct, setEdliPct] = useState("0.50");
  const [edliAdminPct, setEdliAdminPct] = useState("0.005");
  const [calcEdliOnFull, setCalcEdliOnFull] = useState(false);
  const [outputType, setOutputType] = useState<"PDF" | "HTML">("PDF");

  const [submitted, setSubmitted] = useState(false);
  const isMonthValid = fromMonth.trim().length > 0;
  const isEmpValid = employeeMode === "all" || selectedIds.length > 0;
  const isFormValid = isMonthValid && isEmpValid;

  const data = useQuery(
    api.reports.getPfForm6A,
    submitted && workspaceId && isFormValid
      ? {
          workspaceId,
          fromMonth,
          employeeMode,
          selectedEmployeeIds:
            employeeMode === "selected" ? (selectedIds as Id<"employees">[]) : undefined,
          pfAdminPct: Number(pfAdminPct) || 1.1,
          edliPct: Number(edliPct) || 0.5,
          edliAdminPct: Number(edliAdminPct) || 0.005,
          calcEdliOnFull,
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
      "EMPLOYEES' PROVIDENT FUND SCHEME, 1952 (PARAGRAPH 43) - Form - 6A REVISED",
      `${data.companyName} | From: ${data.fromMonth} | Statutory Rate: 12%`,
      `Members: ${data.rows.length} | Wages: ${fmt(data.totals.wages)} | Worker EPF: ${fmt(data.totals.workerEpf)} | Empr EPF: ${fmt(data.totals.emprEpf)} | EPS: ${fmt(data.totals.emprEps)}`,
      `Remittance: A/c1: ${fmt(data.remittance.ac1)} | A/c10: ${fmt(data.remittance.ac10)} | A/c21: ${fmt(data.remittance.ac21)} | A/c2: ${fmt(data.remittance.ac2)} | EDLI Adm: ${fmt(data.remittance.edliAdm)}`,
      `Aggregate of total costs 5 + 6 + 7 Rs. ${Math.round(data.totals.aggregateCosts)}`,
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
    a.download = "PF - Form 6A - Consolidated Statement For Contribution Card.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded PF - Form 6A - Consolidated Statement For Contribution Card.pdf");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">
              PF - Form 6A - Consolidated Statement For Contribution Card
            </h1>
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
                From <span className="text-red-500">*</span>
              </label>
              <select
                value={fromMonth}
                onChange={(e) => {
                  setFromMonth(e.target.value);
                  if (!e.target.value.trim()) setSubmitted(false);
                }}
                className="rounded border border-slate-300 px-2.5 py-1.5 bg-white min-w-[160px]"
              >
                <option value="">-- Select --</option>
                {MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
              {!isMonthValid && (
                <p role="alert" className="mt-1 text-[11px] font-medium text-red-600">
                  Please specify valid from date.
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
                  Please select Employee
                </p>
              )}
            </div>
          )}

          {showOptions && (
            <div className="rounded border border-slate-200 bg-slate-50 p-4 space-y-4">
              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={showVpfCount} onChange={(e) => setShowVpfCount(e.target.checked)} />
                  Show VPF Contributors Count
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={showRemarks} onChange={(e) => setShowRemarks(e.target.checked)} />
                  Show Remarks
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={showDateOfRemittance} onChange={(e) => setShowDateOfRemittance(e.target.checked)} />
                  Show Date Of Remittance
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={calcEdliOnFull} onChange={(e) => setCalcEdliOnFull(e.target.checked)} />
                  Calc EDLI on Full
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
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
                  <label className="block text-[11px] text-slate-600 mb-0.5">Report Output Type:</label>
                  <select value={outputType} onChange={(e) => setOutputType(e.target.value as any)} className="w-full rounded border border-slate-300 px-2 py-1 bg-white">
                    <option value="HTML">HTML</option>
                    <option value="PDF">PDF</option>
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
              <button type="button" onClick={handleExportPdf} className="rounded border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50">
                Download PDF (.pdf)
              </button>
            )}
          </div>
        </div>

        {data && (
          <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-5">
            <div className="text-center space-y-1">
              <div className="font-bold text-xs">EMPLOYEES&apos; PROVIDENT FUND SCHEME, 1952 (PARAGRAPH 43) AND THE EMPLOYEES&apos; PENSION SCHEME, 1995 [PARAGRAPH 20(4)]</div>
              <div className="inline-block border border-slate-800 px-4 py-1 font-bold text-sm">Form - 6A REVISED</div>
              <div className="text-[11px]">Annual Statement of Contribution for the Currency period from {data.fromMonth} | Statutory Rate of Contribution: 12%</div>
            </div>

            <div className="flex justify-between text-[11px] border-y border-slate-200 py-2">
              <div>Name and Address of the Establishment : {data.companyName}{data.companyAddress ? ` ${data.companyAddress}` : ""}</div>
              <div>Code No. of the Establishment : —</div>
            </div>

            <table className="w-full border-collapse border border-slate-300 text-[11px]">
              <thead>
                <tr className="bg-slate-100">
                  <th rowSpan={2} className="border border-slate-300 p-1.5 text-center">Sl No (1)</th>
                  <th rowSpan={2} className="border border-slate-300 p-1.5 text-left">Account. No. (2)</th>
                  <th rowSpan={2} className="border border-slate-300 p-1.5 text-left">Name of the Member (3)</th>
                  <th rowSpan={2} className="border border-slate-300 p-1.5 text-right">Wages retaining, allowance &amp; D.A. (4)</th>
                  <th colSpan={2} className="border border-slate-300 p-1 text-center">Amount of Worker&apos;s Contributions (5)</th>
                  <th colSpan={3} className="border border-slate-300 p-1 text-center">Employer&apos;s Contributions (6)</th>
                  <th rowSpan={2} className="border border-slate-300 p-1.5 text-right">Refund of Advance (7)</th>
                  <th rowSpan={2} className="border border-slate-300 p-1.5 text-center">Higher Voluntary Contribution (8)</th>
                  <th rowSpan={2} className="border border-slate-300 p-1.5 text-left">Remarks (9)</th>
                </tr>
                <tr className="bg-slate-100 text-[10px]">
                  <th className="border border-slate-300 p-1 text-right">EPF a</th>
                  <th className="border border-slate-300 p-1 text-right">Total c</th>
                  <th className="border border-slate-300 p-1 text-right">EPF a</th>
                  <th className="border border-slate-300 p-1 text-right">EPS b</th>
                  <th className="border border-slate-300 p-1 text-right">Total c</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="border border-slate-300 p-4 text-center text-slate-500">
                      No PF contribution records found for {data.fromMonth}.
                    </td>
                  </tr>
                ) : (
                  data.rows.map((r: any, idx: number) => (
                    <tr key={r._id}>
                      <td className="border border-slate-300 p-1.5 text-center">{idx + 1}</td>
                      <td className="border border-slate-300 p-1.5">{r.accountNo || "—"}</td>
                      <td className="border border-slate-300 p-1.5">{r.name}</td>
                      <td className="border border-slate-300 p-1.5 text-right">{fmt(r.wages)}</td>
                      <td className="border border-slate-300 p-1.5 text-right">{fmt(r.workerEpf)}</td>
                      <td className="border border-slate-300 p-1.5 text-right">{fmt(r.workerEpf)}</td>
                      <td className="border border-slate-300 p-1.5 text-right">{fmt(r.emprEpf)}</td>
                      <td className="border border-slate-300 p-1.5 text-right">{fmt(r.emprEps)}</td>
                      <td className="border border-slate-300 p-1.5 text-right">{fmt(r.emprTotal)}</td>
                      <td className="border border-slate-300 p-1.5 text-right">{fmt(r.refundOfAdvance)}</td>
                      <td className="border border-slate-300 p-1.5 text-center">{showVpfCount ? (r.vpfRate || "—") : "—"}</td>
                      <td className="border border-slate-300 p-1.5">{showRemarks ? (r.remarks || "—") : "—"}</td>
                    </tr>
                  ))
                )}
                <tr className="bg-slate-50 font-bold">
                  <td colSpan={3} className="border border-slate-300 p-1.5">Total</td>
                  <td className="border border-slate-300 p-1.5 text-right">{fmt(data.totals.wages)}</td>
                  <td className="border border-slate-300 p-1.5 text-right">{fmt(data.totals.workerEpf)}</td>
                  <td className="border border-slate-300 p-1.5 text-right">{fmt(data.totals.workerEpf)}</td>
                  <td className="border border-slate-300 p-1.5 text-right">{fmt(data.totals.emprEpf)}</td>
                  <td className="border border-slate-300 p-1.5 text-right">{fmt(data.totals.emprEps)}</td>
                  <td className="border border-slate-300 p-1.5 text-right">{fmt(data.totals.emprTotal)}</td>
                  <td className="border border-slate-300 p-1.5 text-right">{fmt(data.totals.refundOfAdvance)}</td>
                  <td colSpan={2} className="border border-slate-300 p-1.5"></td>
                </tr>
              </tbody>
            </table>

            <div className="font-semibold text-[11px]">Reconcilation of Remittances</div>
            <table className="w-full border-collapse border border-slate-300 text-[11px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 p-1.5 text-center">No</th>
                  <th className="border border-slate-300 p-1.5 text-left">Month</th>
                  <th className="border border-slate-300 p-1.5 text-right">EPF A/c No. 1 (Rs.)</th>
                  <th className="border border-slate-300 p-1.5 text-right">Pension Fund A/c. No 10 (Rs.)</th>
                  <th className="border border-slate-300 p-1.5 text-right">EDLI A/c. No 21 (Rs.)</th>
                  <th className="border border-slate-300 p-1.5 text-right">Admn. charges A/c No 2 (Rs.)</th>
                  <th className="border border-slate-300 p-1.5 text-right">EDLI ADM charges 0.01% (Rs.)</th>
                  {showDateOfRemittance && <th className="border border-slate-300 p-1.5 text-center">Date of Remittances</th>}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-300 p-1.5 text-center">1</td>
                  <td className="border border-slate-300 p-1.5">{data.fromMonth}</td>
                  <td className="border border-slate-300 p-1.5 text-right">{fmt(data.remittance.ac1)}</td>
                  <td className="border border-slate-300 p-1.5 text-right">{fmt(data.remittance.ac10)}</td>
                  <td className="border border-slate-300 p-1.5 text-right">{fmt(data.remittance.ac21)}</td>
                  <td className="border border-slate-300 p-1.5 text-right">{fmt(data.remittance.ac2)}</td>
                  <td className="border border-slate-300 p-1.5 text-right">{fmt(data.remittance.edliAdm)}</td>
                  {showDateOfRemittance && <td className="border border-slate-300 p-1.5 text-center">—</td>}
                </tr>
                <tr className="bg-slate-50 font-bold">
                  <td colSpan={2} className="border border-slate-300 p-1.5">Total</td>
                  <td className="border border-slate-300 p-1.5 text-right">{fmt(data.remittance.ac1)}</td>
                  <td className="border border-slate-300 p-1.5 text-right">{fmt(data.remittance.ac10)}</td>
                  <td className="border border-slate-300 p-1.5 text-right">{fmt(data.remittance.ac21)}</td>
                  <td className="border border-slate-300 p-1.5 text-right">{fmt(data.remittance.ac2)}</td>
                  <td className="border border-slate-300 p-1.5 text-right">{fmt(data.remittance.edliAdm)}</td>
                  {showDateOfRemittance && <td className="border border-slate-300 p-1.5"></td>}
                </tr>
              </tbody>
            </table>

            <div className="text-[11px] space-y-1">
              <div className="font-semibold">Aggregate of total costs 5 + 6 + 7 Rs. {Math.round(data.totals.aggregateCosts)}</div>
              <div>i) Total number of contribution cards enclosed [Form 3A (Revised)]: {data.rows.length}</div>
              <div>ii) Certified that Form 3A duly completed of all the members listed in this statement are enclosed.</div>
            </div>

            <div className="pt-6 text-right text-[11px] font-medium">
              Signature of Employer (with office seal)
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
