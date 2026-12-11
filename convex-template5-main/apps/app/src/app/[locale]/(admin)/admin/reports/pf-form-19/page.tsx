"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

export default function PfForm19Page() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip"
  );

  const [employeeMode, setEmployeeMode] = useState<"all" | "selected">("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showOptions, setShowOptions] = useState(false);
  const [addressType, setAddressType] = useState("Permanent Address");
  const [outputType, setOutputType] = useState<"PDF" | "Excel (.xls)" | "HTML">("PDF");
  const [submitted, setSubmitted] = useState(false);

  const isFormValid = employeeMode === "all" || selectedIds.length > 0;

  const data = useQuery(
    api.reports.getPfForm19,
    submitted && workspaceId && isFormValid
      ? {
          workspaceId,
          employeeMode,
          selectedEmployeeIds:
            employeeMode === "selected" ? (selectedIds as Id<"employees">[]) : undefined,
          addressType,
        }
      : "skip"
  );

  const toggleEmployee = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleExportPdf = () => {
    if (!data || !isFormValid) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines: string[] = [
      "Employees' Provident Fund Scheme, 1952 - Form - 19 (UAN)",
      `Address Type: ${data.addressType} | Total Forms: ${data.forms.length}`,
      "",
    ];
    for (const f of data.forms) {
      lines.push(`Name: ${f.name} | UAN: ${f.uan || "-"} | Mobile: ${f.mobile || "-"}`);
      lines.push(`DOL: ${f.dateOfLeaving || "-"} | Reason: ${f.reasonForLeaving || "-"} | PAN: ${f.pan || "-"}`);
      lines.push(`Address: ${f.fullAddress || "-"}`);
      lines.push("---");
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
    a.download = "PF - Form 19 - Employee PF Claim Form.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded PF - Form 19 - Employee PF Claim Form.pdf");
  };

  const handleExportExcel = async () => {
    if (!data || !isFormValid) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Form 19 (UAN)");
    ws.addRow(["Employees' Provident Fund Scheme, 1952 - Form - 19 (UAN)"]);
    ws.addRow(["Address Type", data.addressType]);
    ws.addRow([
      "Name (In capital letters)",
      "Universal Account Number (UAN)",
      "Mobile Number",
      "Date of Leaving",
      "Reason of Leaving Service",
      "Permanent Account Number (PAN)",
      "Full Postal Address",
    ]);
    for (const f of data.forms) {
      ws.addRow([
        f.name,
        f.uan || "",
        f.mobile || "",
        f.dateOfLeaving || "",
        f.reasonForLeaving || "",
        f.pan || "",
        f.fullAddress || "",
      ]);
    }
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "PF - Form 19 - Employee PF Claim Form.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded PF - Form 19 - Employee PF Claim Form.xlsx");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-5xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">PF - Form 19 - Employee PF Claim Form</h1>
            <button
              type="button"
              onClick={() => setShowOptions((v) => !v)}
              className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              Options
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-6">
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
            <div className="rounded border border-slate-200 bg-slate-50 p-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] text-slate-600 mb-0.5">Address</label>
                <select
                  value={addressType}
                  onChange={(e) => setAddressType(e.target.value)}
                  className="w-full rounded border border-slate-300 px-2 py-1 bg-white"
                >
                  <option value="Permanent Address">Permanent Address</option>
                  <option value="Present Address">Present Address</option>
                  <option value="Contact Address">Contact Address</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-600 mb-0.5">Report Output Type:</label>
                <select
                  value={outputType}
                  onChange={(e) => setOutputType(e.target.value as any)}
                  className="w-full rounded border border-slate-300 px-2 py-1 bg-white"
                >
                  <option value="HTML">HTML</option>
                  <option value="PDF">PDF</option>
                  <option value="Excel (.xls)">Excel (.xls)</option>
                </select>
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
          <div className="space-y-6">
            {data.forms.map((f: any) => (
              <div key={f._id} className="rounded-lg border border-slate-300 bg-white p-6 space-y-4">
                <div className="text-center space-y-1">
                  <div className="font-bold text-sm">Employees&apos; Provident Fund Scheme, 1952</div>
                  <div className="font-bold text-sm">Form - 19 (UAN)</div>
                  <div className="text-[11px] text-slate-600">
                    (Applicable in cases where employee&apos;s complete details in Form 11 (New), Aadhaar Number and Bank Accounts details are available on UAN Portal and UAN has been activated)
                  </div>
                </div>

                <div className="flex justify-end text-[11px]">
                  <span>Mobile Number: {f.mobile || "—"}</span>
                </div>

                <table className="w-full border-collapse border border-slate-300 text-[11px]">
                  <tbody>
                    <tr>
                      <td className="border border-slate-300 p-2 w-8 text-center">1.</td>
                      <td className="border border-slate-300 p-2 w-64 font-medium">Universal Account Number (UAN)</td>
                      <td className="border border-slate-300 p-2">{f.uan || "—"}</td>
                    </tr>
                    <tr>
                      <td className="border border-slate-300 p-2 text-center">2.</td>
                      <td className="border border-slate-300 p-2 font-medium">Name (In capital letters)</td>
                      <td className="border border-slate-300 p-2">{f.name || "—"}</td>
                    </tr>
                    <tr>
                      <td className="border border-slate-300 p-2 text-center">3.</td>
                      <td className="border border-slate-300 p-2 font-medium">Date of Leaving</td>
                      <td className="border border-slate-300 p-2">{f.dateOfLeaving || "—"}</td>
                    </tr>
                    <tr>
                      <td className="border border-slate-300 p-2 text-center">4.</td>
                      <td className="border border-slate-300 p-2 font-medium">Reason of Leaving Service</td>
                      <td className="border border-slate-300 p-2">{f.reasonForLeaving || "—"}</td>
                    </tr>
                    <tr>
                      <td className="border border-slate-300 p-2 text-center">5.</td>
                      <td className="border border-slate-300 p-2 font-medium">
                        *Permanent Account Number (PAN)
                        <div className="text-[10px] font-normal text-slate-500">
                          Whether submitting Form 15G/15H, if applicable (YES/NO) | *Only in case of service less than 5 years
                        </div>
                      </td>
                      <td className="border border-slate-300 p-2">{f.pan || "—"}</td>
                    </tr>
                    <tr>
                      <td className="border border-slate-300 p-2 text-center">6.</td>
                      <td className="border border-slate-300 p-2 font-medium">Full Postal Address ({data.addressType})</td>
                      <td className="border border-slate-300 p-2">{f.fullAddress || "—"}</td>
                    </tr>
                  </tbody>
                </table>

                <div className="text-[11px] text-slate-700 space-y-1 pt-2">
                  <p>*I certify that I have gone through the data seeded in UAN Portal and found all data including Form No.11 (New), bank account details and Aadhar number.</p>
                  <p>* Please make payment in the bank account mentioned in the UAN portal. A cancelled cheque (containing member&apos;s name, bank account number and IFS Code) is attached herewith.</p>
                </div>

                <div className="pt-6 text-right text-[11px] font-medium">
                  Signature of the Member
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
