"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

export default function PfForm10Page() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortOrder, setSortOrder] = useState("Employee No");
  const [showOptions, setShowOptions] = useState(false);

  const [showEmployeeNoInRemarks, setShowEmployeeNoInRemarks] = useState(false);
  const [showUanInAccountColumn, setShowUanInAccountColumn] = useState(false);
  const [outputType, setOutputType] = useState<"PDF" | "Excel (.xls)" | "HTML">("PDF");

  const [submitted, setSubmitted] = useState(false);
  const isFromValid = fromDate.trim().length > 0;
  const isToValid = toDate.trim().length > 0;
  const isFormValid = isFromValid && isToValid;

  const data = useQuery(
    api.reports.getPfForm10,
    submitted && workspaceId && isFormValid
      ? {
          workspaceId,
          fromDate,
          toDate,
          sortOrder,
          showEmployeeNoInRemarks,
          showUanInAccountColumn,
        }
      : "skip"
  );

  const handleExportPdf = () => {
    if (!data || !isFormValid) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines: string[] = [
      "FORM 10 - Employees Provident Fund Organization",
      `${data.companyName} | Leaving between ${data.fromDate} and ${data.toDate}`,
      `Total Leaving Members: ${data.rows.length}`,
      ...data.rows.map(
        (r: any, idx: number) =>
          `${idx + 1}. ${r.accountNo || "-"} | ${r.memberName} | DOL: ${r.dateOfLeaving} | ${r.reasonForLeaving || "-"} | ${r.remarks || "-"}`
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
    a.download = "PF - Form 10 - Consolidated statement of members leaving PF.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded PF - Form 10 - Consolidated statement of members leaving PF.pdf");
  };

  const handleExportExcel = async () => {
    if (!data || !isFormValid) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("FORM 10");
    ws.addRow(["FORM 10 - Employees Provident Fund Organization"]);
    ws.addRow([data.companyName, `Leaving between ${data.fromDate} and ${data.toDate}`]);
    ws.addRow([
      "Sl.No",
      "Account No",
      "Name of the Member",
      "Father's Name or Husband's Name (in case of married woman)",
      "Date of Leaving Service",
      "Reason for Leaving Service",
      "Remarks",
    ]);
    data.rows.forEach((r: any, idx: number) => {
      ws.addRow([
        idx + 1,
        r.accountNo || "",
        r.memberName,
        r.fatherOrHusbandName || "",
        r.dateOfLeaving,
        r.reasonForLeaving || "",
        r.remarks || "",
      ]);
    });
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "PF - Form 10 - Consolidated statement of members leaving PF.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded PF - Form 10 - Consolidated statement of members leaving PF.xlsx");
  };

  const handleGenerateReturnsFile = () => {
    if (!data || !isFormValid) return;
    const lines = data.rows.map(
      (r: any) => `${r.accountNo || ""}#~#${r.memberName}#~#${r.dateOfLeaving}#~#${r.reasonForLeaving || ""}`
    );
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `PF_Form10_Returns_${fromDate}_to_${toDate}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded PF_Form10_Returns_${fromDate}_to_${toDate}.txt`);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-5xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">
              PF - Form 10 - Consolidated statement of members leaving PF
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
                Leaving between <span className="text-red-500">*</span>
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
              <label className="block font-medium text-slate-600 mb-1">Sort Order</label>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="rounded border border-slate-300 px-2.5 py-1.5 bg-white"
              >
                <option value="Employee No">Employee No</option>
                <option value="Leaving Date">Leaving Date</option>
                <option value="Name">Name</option>
                <option value="PF No">PF No</option>
                <option value="UAN No">UAN No</option>
              </select>
            </div>
          </div>

          <div className="rounded bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-800">
            Note: Always leaving date is used in the report
          </div>

          {showOptions && (
            <div className="rounded border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={showEmployeeNoInRemarks}
                    onChange={(e) => setShowEmployeeNoInRemarks(e.target.checked)}
                  />
                  Show Employee No in Remarks
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={showUanInAccountColumn}
                    onChange={(e) => setShowUanInAccountColumn(e.target.checked)}
                  />
                  Show UAN No in Account Column
                </label>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-medium text-slate-600">Report Output Type:</span>
                <select
                  value={outputType}
                  onChange={(e) => setOutputType(e.target.value as any)}
                  className="rounded border border-slate-300 px-2 py-1 bg-white"
                >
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
              <div className="inline-block border border-slate-800 px-4 py-1 font-bold text-sm">FORM 10</div>
              <div className="font-bold text-sm">Employees Provident Fund Organization</div>
              <div className="text-[11px] text-slate-600">
                THE EMPLOYEES&apos; PROVIDENT FUNDS SCHEME, 1952 [Paragraph 36(2)(a) &amp; (b)] AND THE EMPLOYEES&apos; PENSION SCHEME, 1995 [Paragraph 20(2)]
              </div>
              <div className="font-semibold text-[11px]">
                Return of the members leaving service during {data.fromDate} to {data.toDate}
              </div>
            </div>

            <div className="flex justify-between text-[11px] border-y border-slate-200 py-2">
              <div>Name and Address of the Factory / {data.companyName}{data.companyAddress ? `, ${data.companyAddress}` : ""}</div>
              <div>CODE No. of the Factory/ Estt: —</div>
            </div>

            <table className="w-full border-collapse border border-slate-300 text-[11px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 p-2 text-center">Sl.No</th>
                  <th className="border border-slate-300 p-2 text-left">Account No</th>
                  <th className="border border-slate-300 p-2 text-left">Name of the Member</th>
                  <th className="border border-slate-300 p-2 text-left">Father&apos;s Name or Husband&apos;s Name (in case of married woman)</th>
                  <th className="border border-slate-300 p-2 text-center">Date of Leaving Service</th>
                  <th className="border border-slate-300 p-2 text-left">Reason for Leaving Service</th>
                  <th className="border border-slate-300 p-2 text-left">Remarks</th>
                </tr>
                <tr className="bg-slate-50 text-[10px] text-slate-500">
                  <th className="border border-slate-300 p-1 text-center">1</th>
                  <th className="border border-slate-300 p-1 text-center">2</th>
                  <th className="border border-slate-300 p-1 text-center">3</th>
                  <th className="border border-slate-300 p-1 text-center">4</th>
                  <th className="border border-slate-300 p-1 text-center">5</th>
                  <th className="border border-slate-300 p-1 text-center">6</th>
                  <th className="border border-slate-300 p-1 text-center">7</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="border border-slate-300 p-4 text-center text-slate-500">
                      No members leaving PF found for {data.fromDate} to {data.toDate}.
                    </td>
                  </tr>
                ) : (
                  data.rows.map((r: any, idx: number) => (
                    <tr key={r._id}>
                      <td className="border border-slate-300 p-2 text-center">{idx + 1}</td>
                      <td className="border border-slate-300 p-2">{r.accountNo || "—"}</td>
                      <td className="border border-slate-300 p-2">{r.memberName || "—"}</td>
                      <td className="border border-slate-300 p-2">{r.fatherOrHusbandName || "—"}</td>
                      <td className="border border-slate-300 p-2 text-center">{r.dateOfLeaving || "—"}</td>
                      <td className="border border-slate-300 p-2">{r.reasonForLeaving || "—"}</td>
                      <td className="border border-slate-300 p-2">{r.remarks || "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            <div className="flex justify-between pt-6 text-[11px] font-medium">
              <div>Date : {new Date().toISOString().slice(0, 10)}</div>
              <div>Stamp of Factory / Estt.</div>
              <div>Signature of the Employeer or other Authorised Officer</div>
            </div>

            <div className="text-[10px] text-slate-600 space-y-1 pt-2 border-t border-slate-200">
              <p>
                *Please state whether the member is (a) retiring according to para (69)(1)(a) or (b) of the scheme (b) leaving India for permanent settlement abroad (c) retrenchment (d) Pt. &amp; total disablement due to employment injury (e) discharged (f) resigning from or leaving service (g) taking up employment elsewhere (The name and address of the Employers should be stated) (h) death (i) attained the age of 58 years
              </p>
              <p>
                Certified that the member mentioned at Serial No............... Shri............... was paid / not paid retrenchment compensation of Rs. ............... under the Industrial Dispute Act, 1947.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
