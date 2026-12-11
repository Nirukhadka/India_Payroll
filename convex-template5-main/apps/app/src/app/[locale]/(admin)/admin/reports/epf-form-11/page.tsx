"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";

export default function EpfForm11Page() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [scope, setScope] = useState<"all" | "selected">("all");
  const [showOptions, setShowOptions] = useState(false);
  const [outputType, setOutputType] = useState<"PDF" | "HTML">("PDF");
  const [submitted, setSubmitted] = useState(false);

  const data = useQuery(
    api.reports.getEpfForm11Declaration,
    submitted && workspaceId ? { workspaceId } : "skip"
  );

  const handleExportPdf = () => {
    if (!data) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines: string[] = [];
    for (const f of data.forms) {
      lines.push("New Form : 11 - Declaration Form");
      lines.push("EMPLOYEES' PROVIDENT FUND ORGANISATION");
      lines.push(`1. Name of Member: ${f.name} | Emp No: ${f.empNo}`);
      lines.push(`2. Father's / Spouse's Name: ${f.fatherOrSpouseName}`);
      lines.push(`3. DOB: ${f.dob} | 4. Gender: ${f.gender} | 5. Marital Status: ${f.maritalStatus}`);
      lines.push(`6. Email: ${f.email} | Mobile: ${f.mobile}`);
      lines.push(`9. UAN: ${f.uan} | PF No: ${f.pfNumber}`);
      lines.push(`11. Bank: ${f.bankAccountNo} (${f.ifscCode}) | Aadhaar: ${f.aadhaar} | PAN: ${f.pan}`);
      lines.push(`Employer: ${data.companyName} | DOJ: ${f.doj}`);
      lines.push("--------------------------------------------------------------------------------");
    }
    const stream = "BT /F1 8 Tf 36 750 Td 12 TL " + lines.slice(0, 55).map((l, i) => `${i === 0 ? "" : "T* "}(${esc(l)}) Tj`).join(" ") + " ET";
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
    a.download = "EPF Form 11 - Declaration Form.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded EPF Form 11 - Declaration Form.pdf");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-5xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">EPF Form 11 - Declaration Form</h1>
            <button type="button" onClick={() => setShowOptions((v) => !v)} className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50">
              Options
            </button>
          </div>

          <div className="flex items-center gap-6">
            <label className="flex items-center gap-1.5">
              <input type="radio" checked={scope === "all"} onChange={() => setScope("all")} />
              All Employees
            </label>
            <label className="flex items-center gap-1.5">
              <input type="radio" checked={scope === "selected"} onChange={() => setScope("selected")} />
              Selected Employees
            </label>
          </div>

          <div className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
            Note: To download each employee&apos;s nomination as a separate PDF file, click &apos;Generate Employee wise&apos;.
          </div>

          {showOptions && (
            <div className="rounded border border-slate-200 bg-slate-50 p-3 flex items-center gap-3">
              <span className="font-medium text-slate-600">Report Output Type:</span>
              <select value={outputType} onChange={(e) => setOutputType(e.target.value as any)} className="rounded border border-slate-300 px-2 py-1 bg-white">
                <option value="PDF">PDF</option>
                <option value="HTML">HTML</option>
              </select>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button type="button" onClick={() => setSubmitted(true)} className="rounded bg-[#0284C7] px-4 py-1.5 font-semibold text-white hover:bg-sky-700">
              Generate
            </button>
            <button type="button" onClick={() => setSubmitted(true)} className="rounded border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50">
              Generate Employee Wise
            </button>
            {data && (
              <button type="button" onClick={handleExportPdf} className="rounded border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50">
                Download PDF (.pdf)
              </button>
            )}
          </div>
        </div>

        {data && (
          <div className="space-y-6">
            {data.forms.map((f) => (
              <div key={f.empId} className="rounded-lg border border-slate-300 bg-white p-6 space-y-4">
                <div className="text-center space-y-0.5 border-b border-slate-200 pb-3">
                  <div className="font-bold text-sm">New Form : 11 - Declaration Form</div>
                  <div className="text-[11px] text-slate-500">(To be retained by the employer for future reference)</div>
                  <div className="font-bold text-slate-900 pt-1">EMPLOYEES&apos; PROVIDENT FUND ORGANISATION</div>
                  <div className="text-[11px]">Employees&apos; Provident Fund Scheme, 1952 (Paragraph 34 &amp; 57) and Employees&apos; Pension Scheme, 1995 (Paragraph 24)</div>
                </div>

                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <tbody>
                    <tr><td className="border border-slate-300 px-2 py-1 w-1/2 font-medium">1. Name of Member</td><td className="border border-slate-300 px-2 py-1">{f.name}</td></tr>
                    <tr><td className="border border-slate-300 px-2 py-1 font-medium">2. Father&apos;s Name / Spouse&apos;s Name</td><td className="border border-slate-300 px-2 py-1">{f.fatherOrSpouseName}</td></tr>
                    <tr><td className="border border-slate-300 px-2 py-1 font-medium">3. Date of Birth (dd/mm/yyyy)</td><td className="border border-slate-300 px-2 py-1">{f.dob}</td></tr>
                    <tr><td className="border border-slate-300 px-2 py-1 font-medium">4. Gender (Male / Female / Transgender)</td><td className="border border-slate-300 px-2 py-1">{f.gender}</td></tr>
                    <tr><td className="border border-slate-300 px-2 py-1 font-medium">5. Marital Status</td><td className="border border-slate-300 px-2 py-1">{f.maritalStatus}</td></tr>
                    <tr><td className="border border-slate-300 px-2 py-1 font-medium">6. (a) eMail ID / (b) Mobile No</td><td className="border border-slate-300 px-2 py-1">{f.email} / {f.mobile}</td></tr>
                    <tr><td className="border border-slate-300 px-2 py-1 font-medium">9. UAN / Previous PF Account Number</td><td className="border border-slate-300 px-2 py-1">{f.uan} / {f.pfNumber}</td></tr>
                    <tr><td className="border border-slate-300 px-2 py-1 font-medium">11. KYC Details (Bank &amp; IFSC / Aadhaar / PAN)</td><td className="border border-slate-300 px-2 py-1">{f.bankAccountNo} ({f.ifscCode}) / {f.aadhaar} / {f.pan}</td></tr>
                  </tbody>
                </table>

                <div className="space-y-1 text-[11px] text-slate-700 pt-2">
                  <div className="font-bold">UNDERTAKING</div>
                  <p>1) Certified that the particulars are true to the best of my knowledge.</p>
                  <div className="flex justify-between pt-4">
                    <span>Date : __________   Place : __________</span>
                    <span className="font-semibold">Signature of Member</span>
                  </div>
                </div>

                <div className="space-y-1 text-[11px] text-slate-700 border-t border-slate-200 pt-3">
                  <div className="font-bold">DECLARATION BY PRESENT EMPLOYER</div>
                  <p>A. The member Mr./Ms./Mrs. <strong>{f.name}</strong> has joined on <strong>{f.doj}</strong> and has been allotted PF Number <strong>{f.pfNumber}</strong>.</p>
                  <div className="flex justify-between pt-4">
                    <span>Date : __________</span>
                    <span className="font-semibold">Signate of Employer with Seal of Establishment ({data.companyName})</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
