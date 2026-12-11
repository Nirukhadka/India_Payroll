"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

export default function EpfForm2Page() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [payrollMonth, setPayrollMonth] = useState("");
  const [scope, setScope] = useState<"all" | "selected">("all");
  const [showOptions, setShowOptions] = useState(false);
  const [outputType, setOutputType] = useState<"Excel (.xls)" | "HTML" | "PDF">("Excel (.xls)");
  const [submitted, setSubmitted] = useState(false);

  const data = useQuery(
    api.reports.getEpfForm2,
    submitted && workspaceId && payrollMonth ? { workspaceId, payrollMonth } : "skip"
  );

  const handleGenerate = () => {
    if (!payrollMonth) return toast.error("Please select payroll");
    setSubmitted(true);
  };

  const handleExportPdf = () => {
    if (!data) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines: string[] = [];
    for (const f of data.forms) {
      lines.push("FORM - 2 (REVISED)");
      lines.push(`1. Name: ${f.name} | 2. Father/Husband: ${f.fatherOrHusbandName}`);
      lines.push(`3. DOB: ${f.dob} | 4. Sex: ${f.sex} | 5. Marital: ${f.maritalStatus} | 6. A/c No: ${f.accountNo}`);
      lines.push(`7. DOJ EPF: ${f.dojEpf} | 8. DOJ EPS: ${f.dojEps}`);
      lines.push(`Certificate by Employer: ${data.companyName}`);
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
    a.download = "EPF Form 2.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded EPF Form 2.pdf");
  };

  const handleExportExcel = async () => {
    if (!data) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("EPF Form 2");
    ws.addRow([data.companyName]);
    ws.addRow([`FORM - 2 (REVISED) - ${data.payrollMonth}`]);
    ws.addRow(["Emp No", "Name", "Father/Husband Name", "DOB", "Sex", "Marital Status", "Account No", "DOJ EPF", "DOJ EPS"]);
    for (const f of data.forms) {
      ws.addRow([f.empNo, f.name, f.fatherOrHusbandName, f.dob, f.sex, f.maritalStatus, f.accountNo, f.dojEpf, f.dojEps]);
    }
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "EPF Form 2.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded EPF Form 2.xlsx");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-5xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">EPF Form 2</h1>
            <button type="button" onClick={() => setShowOptions((v) => !v)} className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50">
              Options
            </button>
          </div>

          <div className="max-w-xs">
            <label className="block font-medium text-slate-600 mb-1">Payroll <span className="text-rose-500">*</span></label>
            <input type="month" value={payrollMonth} onChange={(e) => setPayrollMonth(e.target.value)} className="w-full rounded border border-slate-300 px-2.5 py-1.5" />
            {!payrollMonth && <p className="text-[11px] text-rose-500 mt-0.5">Please select payroll</p>}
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
            <button type="button" disabled={!payrollMonth} onClick={handleGenerate} className="rounded bg-[#0284C7] px-4 py-1.5 font-semibold text-white hover:bg-sky-700 disabled:opacity-50">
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
          <div className="space-y-6">
            {data.forms.map((f) => (
              <div key={f.empId} className="rounded-lg border border-slate-300 bg-white p-6 space-y-4">
                <div className="text-center space-y-0.5 border-b border-slate-200 pb-3">
                  <div className="font-bold text-sm">FORM - 2 (REVISED)</div>
                  <div className="text-[11px] font-semibold">NOMINATION AND DECLARATION FORM FOR UN-EXEMPTED/EXEMPTED ESTABLISHMENTS</div>
                </div>

                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <tbody>
                    <tr><td className="border border-slate-300 px-2 py-1 font-medium">1 Name (In Block letters) :</td><td className="border border-slate-300 px-2 py-1">{f.name}</td><td className="border border-slate-300 px-2 py-1 font-medium">7 Date of Joining in E.P.F.&apos; 52 :</td><td className="border border-slate-300 px-2 py-1">{f.dojEpf}</td></tr>
                    <tr><td className="border border-slate-300 px-2 py-1 font-medium">2 Father&apos;s / Husband&apos;s Name :</td><td className="border border-slate-300 px-2 py-1">{f.fatherOrHusbandName}</td><td className="border border-slate-300 px-2 py-1 font-medium">8 Date of Joining in F.P.F. 71 / E.P.S. 95 :</td><td className="border border-slate-300 px-2 py-1">{f.dojEps}</td></tr>
                    <tr><td className="border border-slate-300 px-2 py-1 font-medium">3 Date of Birth :</td><td className="border border-slate-300 px-2 py-1">{f.dob}</td><td className="border border-slate-300 px-2 py-1 font-medium">9 Address (Permanent / Temporary) :</td><td className="border border-slate-300 px-2 py-1">{f.permanentAddress}</td></tr>
                    <tr><td className="border border-slate-300 px-2 py-1 font-medium">4 Sex / 5 Marital Status :</td><td className="border border-slate-300 px-2 py-1">{f.sex} / {f.maritalStatus}</td><td className="border border-slate-300 px-2 py-1 font-medium">6 Account No :</td><td className="border border-slate-300 px-2 py-1">{f.accountNo}</td></tr>
                  </tbody>
                </table>

                <div>
                  <div className="font-bold mb-1">PART - A (EPF)</div>
                  <table className="w-full border-collapse border border-slate-300 text-[11px]">
                    <thead>
                      <tr className="bg-slate-100">
                        <th className="border border-slate-300 px-2 py-1">Name of the nominee / nominees</th>
                        <th className="border border-slate-300 px-2 py-1">Address</th>
                        <th className="border border-slate-300 px-2 py-1">Relationship</th>
                        <th className="border border-slate-300 px-2 py-1">Date of Birth</th>
                        <th className="border border-slate-300 px-2 py-1">Share</th>
                        <th className="border border-slate-300 px-2 py-1">Guardian (if minor)</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr><td colSpan={6} className="border border-slate-300 px-2 py-2 text-center text-slate-400">—</td></tr>
                    </tbody>
                  </table>
                </div>

                <div>
                  <div className="font-bold mb-1">PART B (EPS) (Para 18)</div>
                  <table className="w-full border-collapse border border-slate-300 text-[11px]">
                    <thead>
                      <tr className="bg-slate-100">
                        <th className="border border-slate-300 px-2 py-1">SL</th>
                        <th className="border border-slate-300 px-2 py-1">Name</th>
                        <th className="border border-slate-300 px-2 py-1">Address</th>
                        <th className="border border-slate-300 px-2 py-1">Date of Birth</th>
                        <th className="border border-slate-300 px-2 py-1">Relationship with member</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr><td colSpan={5} className="border border-slate-300 px-2 py-2 text-center text-slate-400">—</td></tr>
                    </tbody>
                  </table>
                </div>

                <div className="border-t border-slate-200 pt-3 text-[11px] space-y-1">
                  <div className="font-bold">CERTIFICATE BY EMPLOYER</div>
                  <p>Certified that the above declaration and nomination has been signed/thumb impressed before me by Shri/Smt./Kum <strong>{f.name}</strong> employed in my establishment ({data.companyName}).</p>
                  <div className="flex justify-between pt-3">
                    <span>Place: __________   Dated: __________</span>
                    <span className="font-semibold">Signature of the employer or other Authorized officers</span>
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
