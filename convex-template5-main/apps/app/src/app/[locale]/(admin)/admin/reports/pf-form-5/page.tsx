"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

export default function PfForm5Page() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [firstPayroll, setFirstPayroll] = useState(false);
  const [sortBy, setSortBy] = useState("Employee No");
  const [showOptions, setShowOptions] = useState(false);

  // 4 Options fields
  const [usePfJoinDate, setUsePfJoinDate] = useState(true);
  const [showEmployeeNoInRemarks, setShowEmployeeNoInRemarks] = useState(true);
  const [showZeroPf, setShowZeroPf] = useState(false);
  const [outputType, setOutputType] = useState<"PDF" | "Excel (.xls)" | "HTML">("PDF");

  const [submitted, setSubmitted] = useState(false);
  const isFromValid = fromDate.trim().length > 0;
  const isToValid = toDate.trim().length > 0;
  const isFormValid = isFromValid && isToValid;

  const data = useQuery(
    api.reports.getPfForm5,
    submitted && workspaceId && isFormValid
      ? {
          workspaceId,
          fromDate,
          toDate,
          firstPayroll,
          sortBy,
          usePfJoinDate,
          showEmployeeNoInRemarks,
          showZeroPf,
        }
      : "skip"
  );

  const handleExportPdf = () => {
    if (!data || !isFormValid) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines: string[] = [
      "FORM 5 - Employees' Provident Fund Organisation",
      `${data.companyName} | Joined between ${data.fromDate} and ${data.toDate}`,
      `Total Joining Members: ${data.rows.length}`,
      ...data.rows.map(
        (r: any, idx: number) =>
          `${idx + 1}. ${r.accountNo || "-"} | ${r.name} | DOJ: ${r.dateOfJoiningFund} | ${r.remarks || "-"}`
      ),
    ];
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
    a.download = "PF - Form 5 - Consolidated statement of members joining PF.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded PF - Form 5 - Consolidated statement of members joining PF.pdf");
  };

  const handleExportExcel = async () => {
    if (!data || !isFormValid) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("FORM 5");
    ws.addRow(["FORM 5 - Employees' Provident Fund Organisation"]);
    ws.addRow([data.companyName, `${data.fromDate} to ${data.toDate}`]);
    ws.addRow([
      "Sl No",
      "Account No",
      "Name of Employee",
      "Father's Name",
      "Date of Birth",
      "Sex",
      "Date of joining the Fund",
      "Total period of previous service",
      "Remarks",
    ]);
    data.rows.forEach((r: any, idx: number) => {
      ws.addRow([
        idx + 1,
        r.accountNo || "",
        r.name,
        r.fatherOrHusbandName || "",
        r.dateOfBirth || "",
        r.sex || "",
        r.dateOfJoiningFund,
        r.previousService || "",
        r.remarks || "",
      ]);
    });
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "PF - Form 5 - Consolidated statement of members joining PF.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded PF - Form 5 - Consolidated statement of members joining PF.xlsx");
  };

  const handleGenerateReturnsFile = () => {
    if (!data || !isFormValid) return;
    const lines = data.rows.map(
      (r: any) => `${r.accountNo || ""}#~#${r.name}#~#${r.dateOfJoiningFund}#~#${r.remarks || ""}`
    );
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `PF_Form5_Returns_${fromDate}_to_${toDate}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded PF_Form5_Returns_${fromDate}_to_${toDate}.txt`);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">
              PF - Form 5 - Consolidated statement of members joining PF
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
                Joined between <span className="text-red-500">*</span>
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
                  Please select From Date
                </p>
              )}
            </div>

            <div>
              <label className="block font-medium text-slate-600 mb-1">
                To <span className="text-red-500">*</span>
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
                  Please select To Date
                </p>
              )}
            </div>

            <div>
              <label className="block font-medium text-slate-600 mb-1">Sort by</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded border border-slate-300 px-2.5 py-1.5 bg-white"
              >
                <option value="Employee No">Employee No</option>
                <option value="Join Date">Join Date</option>
                <option value="Name">Name</option>
                <option value="PF No">PF No</option>
              </select>
            </div>

            <label className="flex items-center gap-2 pt-6">
              <input
                type="checkbox"
                checked={firstPayroll}
                onChange={(e) => setFirstPayroll(e.target.checked)}
              />
              First Payroll Employees
            </label>
          </div>

          {showOptions && (
            <div className="rounded border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={usePfJoinDate} onChange={(e) => setUsePfJoinDate(e.target.checked)} />
                  Use PFJoinDate in FORM5
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={showEmployeeNoInRemarks} onChange={(e) => setShowEmployeeNoInRemarks(e.target.checked)} />
                  Show EmployeeNo in Remarks in FORM5 and FORM10 Reports
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={showZeroPf} onChange={(e) => setShowZeroPf(e.target.checked)} />
                  Show Zero PF employees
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
            <div className="text-center space-y-1">
              <div className="inline-block border border-slate-800 px-4 py-1 font-bold text-sm">FORM 5</div>
              <div className="font-bold text-sm">Employees&apos; Provident Fund Organisation</div>
              <div className="text-[11px] text-slate-600">
                THE EMPLOYEES&apos; PROVIDENT FUND SCHEME, 1952 [Paragraph 36(2)(a)] AND THE EMPLOYEES&apos; PENSION SCHEME, 1995 [Paragraph 20(4)]
              </div>
              <div className="text-[11px] font-medium">
                Return of Employees&apos; qualifying for membership of the Employees&apos; Provident Fund, Employees&apos; Pension Fund &amp; Employees&apos; Deposit Linked Insurance Fund for the first time during {data.fromDate} to {data.toDate}
              </div>
            </div>

            <div className="flex justify-between text-[11px] border-y border-slate-200 py-2">
              <div>Name and Address of the Factory / Estt: {data.companyName}{data.companyAddress ? ` ${data.companyAddress}` : ""}</div>
              <div>CODE NO. of the Factory/ Estt: —</div>
            </div>

            <table className="w-full border-collapse border border-slate-300 text-[11px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 p-1.5 text-center">Sl No</th>
                  <th className="border border-slate-300 p-1.5 text-left">Account No</th>
                  <th className="border border-slate-300 p-1.5 text-left">Name of Employee</th>
                  <th className="border border-slate-300 p-1.5 text-left">Father&apos;s Name (or Husband&apos;s Name in case of married woman)</th>
                  <th className="border border-slate-300 p-1.5 text-center">Date of Birth</th>
                  <th className="border border-slate-300 p-1.5 text-center">Sex</th>
                  <th className="border border-slate-300 p-1.5 text-center">Date of joining the Fund</th>
                  <th className="border border-slate-300 p-1.5 text-left">Total period of previous service as on the date of joining the Fund</th>
                  <th className="border border-slate-300 p-1.5 text-left">Remarks</th>
                </tr>
                <tr className="bg-slate-50 text-[10px] text-slate-500">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                    <th key={n} className="border border-slate-300 p-1 text-center">{n}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.rows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="border border-slate-300 p-4 text-center text-slate-500">
                      No members joining PF found for {data.fromDate} to {data.toDate}.
                    </td>
                  </tr>
                ) : (
                  data.rows.map((r: any, idx: number) => (
                    <tr key={r._id}>
                      <td className="border border-slate-300 p-1.5 text-center">{idx + 1}</td>
                      <td className="border border-slate-300 p-1.5">{r.accountNo || "—"}</td>
                      <td className="border border-slate-300 p-1.5">{r.name || "—"}</td>
                      <td className="border border-slate-300 p-1.5">{r.fatherOrHusbandName || "—"}</td>
                      <td className="border border-slate-300 p-1.5 text-center">{r.dateOfBirth || "—"}</td>
                      <td className="border border-slate-300 p-1.5 text-center">{r.sex || "—"}</td>
                      <td className="border border-slate-300 p-1.5 text-center">{r.dateOfJoiningFund || "—"}</td>
                      <td className="border border-slate-300 p-1.5">{r.previousService || "—"}</td>
                      <td className="border border-slate-300 p-1.5">{r.remarks || "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            <div className="flex justify-between pt-6 text-[11px] font-medium">
              <div>Date : {new Date().toISOString().slice(0, 10)}</div>
              <div>Stamp of the Factory / Estt.</div>
              <div>Signature of the Employer or other Authorised Officer of the Factory / Establishment</div>
            </div>
            <div className="text-right text-[10px] text-slate-500">Page 1 of 1</div>
          </div>
        )}
      </div>
    </div>
  );
}
