"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

export default function PfAadhaarDetailsPage() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [scope, setScope] = useState<"all" | "selected">("all");
  const [onlyNewJoinees, setOnlyNewJoinees] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [outputType, setOutputType] = useState<"PDF" | "Excel (.xls)" | "HTML">("PDF");
  const [submitted, setSubmitted] = useState(false);

  const data = useQuery(
    api.reports.getPfAadhaarDetails,
    submitted && workspaceId ? { workspaceId, onlyNewJoinees } : "skip"
  );

  const handleExportPdf = () => {
    if (!data) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines = [
      `${data.companyName}`,
      "Aadhaar Card Details",
      "Sl No | PFNumber | Name | Aadhaar Enrolment No | Name (As on Aadhaar) | Aadhaar No | Bank Acc No | IFSC",
      ...data.rows.map((r) => `${r.slNo} | ${r.pfNumber} | ${r.name} | ${r.aadhaarEnrolmentNo} | ${r.nameAsOnAadhaar} | ${r.aadhaarNumber} | ${r.bankAccountNumber} | ${r.ifscCode}`),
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
    a.download = "PF - AADHAAR DETAILS OF MEMBERS (ANNEXURE - I).pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded PF - AADHAAR DETAILS OF MEMBERS (ANNEXURE - I).pdf");
  };

  const handleExportExcel = async () => {
    if (!data) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Aadhaar Card Details");
    ws.addRow([data.companyName]);
    ws.addRow(["Aadhaar Card Details"]);
    ws.addRow(["Sl No", "PFNumber", "Name", "Aadhaar Enrolment No", "Name (As on Aadhaar Card)", "Aadhaar Card Number", "Bank Account Number", "IFSC Code"]);
    for (const r of data.rows) {
      ws.addRow([r.slNo, r.pfNumber, r.name, r.aadhaarEnrolmentNo, r.nameAsOnAadhaar, r.aadhaarNumber, r.bankAccountNumber, r.ifscCode]);
    }
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "PF - AADHAAR DETAILS OF MEMBERS (ANNEXURE - I).xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded PF - AADHAAR DETAILS OF MEMBERS (ANNEXURE - I).xlsx");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">PF - AADHAAR DETAILS OF MEMBERS (ANNEXURE - I)</h1>
            <button type="button" onClick={() => setShowOptions((v) => !v)} className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50">
              Options
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <label className="flex items-center gap-1.5">
              <input type="radio" checked={scope === "all"} onChange={() => setScope("all")} />
              All Employees
            </label>
            <label className="flex items-center gap-1.5">
              <input type="radio" checked={scope === "selected"} onChange={() => setScope("selected")} />
              Selected Employees
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={onlyNewJoinees} onChange={(e) => setOnlyNewJoinees(e.target.checked)} />
              Only for new joinees
            </label>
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
            <button type="button" onClick={() => setSubmitted(true)} className="rounded border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50">
              Generate Returns File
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
              <div className="font-semibold text-slate-700">Aadhaar Card Details</div>
            </div>

            <table className="w-full border-collapse border border-slate-300 text-xs">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Sl No</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">PFNumber</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Name</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Aadhaar Enrolment No</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Name (As on Aadhaar Card)</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Aadhaar Card Number</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Bank Account Number</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">IFSC Code</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.slNo}>
                    <td className="border border-slate-300 px-2 py-1">{r.slNo}</td>
                    <td className="border border-slate-300 px-2 py-1">{r.pfNumber}</td>
                    <td className="border border-slate-300 px-2 py-1">{r.name}</td>
                    <td className="border border-slate-300 px-2 py-1">{r.aadhaarEnrolmentNo}</td>
                    <td className="border border-slate-300 px-2 py-1">{r.nameAsOnAadhaar}</td>
                    <td className="border border-slate-300 px-2 py-1">{r.aadhaarNumber}</td>
                    <td className="border border-slate-300 px-2 py-1">{r.bankAccountNumber}</td>
                    <td className="border border-slate-300 px-2 py-1">{r.ifscCode}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="text-right text-[11px] text-slate-500 pt-2 border-t border-slate-200">
              Page 1 of 1
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
