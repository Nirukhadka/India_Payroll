"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

const WITHDRAWAL_PURPOSES = [
  "Housing Loan/Purchase of site/House/Flat or for Construction/Addition, alteration in existing house/Repayment of Housing loan (Para 68B/68BB/68BC)",
  "Lockout or closure of factory (Para 68H)",
  "Illness of member/family (Para 68J)",
  "Marriage of self/son/ daughter/brother/ sister (Para 68K)",
  "Post Matriculation education of children (Para 68K)",
  "Natural calamity (Para 68L)",
  "Cut in electricity in establishment (Para 68M)",
  "Purchasing equipment by physically handicapped (Para 68N)",
  "One year before retirement (Para 68NN)",
  "Investment in Varistha Pension BimaYojana (Para 68NNN)",
];

const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"];

export default function PfCompositeClaimAadharPage() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip"
  );

  const [employeeMode, setEmployeeMode] = useState<"all" | "selected">("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showOptions, setShowOptions] = useState(false);

  // 6 Options fields
  const [finalSettlement, setFinalSettlement] = useState(false);
  const [pensionWithdrawal, setPensionWithdrawal] = useState(false);
  const [partWithdrawal, setPartWithdrawal] = useState(false);
  const [withdrawalAmount, setWithdrawalAmount] = useState("");
  const [withdrawalPurpose, setWithdrawalPurpose] = useState("");
  const [outputType, setOutputType] = useState<"PDF" | "Excel (.xls)" | "HTML">("PDF");

  const [submitted, setSubmitted] = useState(false);
  const isFormValid = employeeMode === "all" || selectedIds.length > 0;

  const data = useQuery(
    api.reports.getPfCompositeClaimAadhar,
    submitted && workspaceId && isFormValid
      ? {
          workspaceId,
          employeeMode,
          selectedEmployeeIds:
            employeeMode === "selected" ? (selectedIds as Id<"employees">[]) : undefined,
        }
      : "skip"
  );

  const toggleEmployee = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const formattedAmount = withdrawalAmount.trim()
    ? Number(withdrawalAmount || 0).toFixed(2)
    : "0.00";

  const handleExportPdf = () => {
    if (!data || !isFormValid) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines: string[] = [
      "EMPLOYEES' PROVIDENT FUNDS ORGANISATION - COMPOSITE CLAIM FORM (AADHAR)",
      `Total Forms: ${data.forms.length} | Amount: Rs. ${formattedAmount}`,
      "",
    ];
    for (const f of data.forms) {
      lines.push(`Name: ${f.name} | UAN: ${f.uan || "-"} | Aadhar: ${f.aadhaar || "-"}`);
      lines.push(`DOJ: ${f.dateOfJoining || "-"} | DOL: ${f.dateOfLeaving || "-"} | PAN: ${f.pan || "-"}`);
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
    a.download = "Form 19 - PF Composite Claim form ( Aadhar ).pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Form 19 - PF Composite Claim form ( Aadhar ).pdf");
  };

  const handleExportExcel = async () => {
    if (!data || !isFormValid) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Composite Claim (Aadhar)");
    ws.addRow(["EMPLOYEES' PROVIDENT FUNDS ORGANISATION - COMPOSITE CLAIM FORM (AADHAR)"]);
    ws.addRow([
      "Name of the member",
      "UAN",
      "Aadhar Number",
      "Mobile Number",
      "Date of Joining",
      "Date of Leaving",
      "PAN",
      "Full Postal Address",
      "PF Withdrawal Amount",
    ]);
    for (const f of data.forms) {
      ws.addRow([
        f.name,
        f.uan || "",
        f.aadhaar || "",
        f.mobile || "",
        f.dateOfJoining || "",
        f.dateOfLeaving || "",
        f.pan || "",
        f.fullAddress || "",
        formattedAmount,
      ]);
    }
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Form 19 - PF Composite Claim form ( Aadhar ).xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Form 19 - PF Composite Claim form ( Aadhar ).xlsx");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-5xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">
              Form 19 - PF Composite Claim form ( Aadhar )
            </h1>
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
            <div className="rounded border border-slate-200 bg-slate-50 p-4 space-y-4">
              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={finalSettlement} onChange={(e) => setFinalSettlement(e.target.checked)} />
                  Claim applied for : Final PF Settlement
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={pensionWithdrawal} onChange={(e) => setPensionWithdrawal(e.target.checked)} />
                  Pension Withdrawal Benefits
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={partWithdrawal} onChange={(e) => setPartWithdrawal(e.target.checked)} />
                  PF Part Withdrawal
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">PF Withdrawal Amount</label>
                  <input
                    value={withdrawalAmount}
                    onChange={(e) => setWithdrawalAmount(e.target.value)}
                    className="w-full rounded border border-slate-300 px-2 py-1 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">Purpose of PF Part Withdrawal</label>
                  <select
                    value={withdrawalPurpose}
                    onChange={(e) => setWithdrawalPurpose(e.target.value)}
                    className="w-full rounded border border-slate-300 px-2 py-1 bg-white"
                  >
                    <option value="">--Select--</option>
                    {WITHDRAWAL_PURPOSES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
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
                <div className="flex justify-between text-[11px] text-slate-600">
                  <span>www.epfindia.gov.in</span>
                  <span>Mobile Number: {f.mobile || "—"}</span>
                </div>

                <div className="text-center space-y-1">
                  <div className="font-bold text-sm">EMPLOYEES&apos; PROVIDENT FUNDS ORGANISATION</div>
                  <div className="font-bold text-sm">COMPOSITE CLAIM FORM (AADHAR)</div>
                  <div className="text-[10px] text-slate-600">
                    (APPLICABLE IN CASES WHERE EMPLOYEES&apos; COMPLETE DETAILS IN FORM-11 (NEW), AADHAR NUMBER AND BANK ACCOUNT DETAILS ARE AVAIALABLE ON UAN PORTAL AND UAN HAS BEEN ACTIVATED)
                  </div>
                  <div className="text-[11px] font-medium">
                    [ FORM NO. – 19 (PF FINAL SETTLEMENT) / 10C (PENSION WITHDRAWAL BENEFITS) / 31 (PF PART WITHDRAWAL)]
                  </div>
                </div>

                <table className="w-full border-collapse border border-slate-300 text-[11px]">
                  <tbody>
                    <tr>
                      <td className="border border-slate-300 p-2 w-8 text-center">1.</td>
                      <td className="border border-slate-300 p-2 font-medium">Claim applied for :</td>
                      <td className="border border-slate-300 p-2">
                        i) Final PF Settlement [{finalSettlement ? "✔" : " "}] &nbsp;
                        ii) Pension Withdrawal Benefits [{pensionWithdrawal ? "✔" : " "}] &nbsp;
                        iii) P.F. Part Withdrawal [{partWithdrawal ? "✔" : " "}]
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-slate-300 p-2 text-center">2.</td>
                      <td className="border border-slate-300 p-2 font-medium">Name of the member: (IN CAPITAL LETTERS)</td>
                      <td className="border border-slate-300 p-2">{f.name || "—"}</td>
                    </tr>
                    <tr>
                      <td className="border border-slate-300 p-2 text-center">3.</td>
                      <td className="border border-slate-300 p-2 font-medium">Universal Account Number (UAN)</td>
                      <td className="border border-slate-300 p-2">{f.uan || "—"}</td>
                    </tr>
                    <tr>
                      <td className="border border-slate-300 p-2 text-center">4.</td>
                      <td className="border border-slate-300 p-2 font-medium">Aadhar Number:</td>
                      <td className="border border-slate-300 p-2">{f.aadhaar || "—"}</td>
                    </tr>
                    <tr>
                      <td className="border border-slate-300 p-2 text-center">5.</td>
                      <td className="border border-slate-300 p-2 font-medium">Date of joining the establishment :</td>
                      <td className="border border-slate-300 p-2">{f.dateOfJoining || "—"}</td>
                    </tr>
                    <tr>
                      <td className="border border-slate-300 p-2 text-center">6.</td>
                      <td className="border border-slate-300 p-2 font-medium" colSpan={2}>
                        <div>a. Purpose of PF PART Withdrawal: (Tick ✔ whichever applicable)</div>
                        <div>b. Amount (in Rs.): {formattedAmount}</div>
                        <div className="text-[10px] text-slate-600 mb-2">
                          c. For purpose of Site/House/Flat or Construction through &ldquo;agency&rdquo; or Repayment of Housing Loan or LIC, indicate cheque to be drawn &ldquo;in favour of&rdquo; and payee&apos;s address.
                        </div>
                        <table className="w-full border-collapse border border-slate-300 text-[10px]">
                          <thead>
                            <tr className="bg-slate-100">
                              <th className="border border-slate-300 p-1 w-10 text-center">SN</th>
                              <th className="border border-slate-300 p-1 text-left">Purpose of PF Part Withdrawal</th>
                              <th className="border border-slate-300 p-1 w-10 text-center">✔</th>
                            </tr>
                          </thead>
                          <tbody>
                            {WITHDRAWAL_PURPOSES.map((p, idx) => (
                              <tr key={p}>
                                <td className="border border-slate-300 p-1 text-center">{ROMAN[idx]}</td>
                                <td className="border border-slate-300 p-1">{p}</td>
                                <td className="border border-slate-300 p-1 text-center">
                                  {withdrawalPurpose === p ? "✔" : ""}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-slate-300 p-2 text-center">7.</td>
                      <td className="border border-slate-300 p-2 font-medium">Date of leaving service: (not required if applying for PF Part Withdrawal)</td>
                      <td className="border border-slate-300 p-2">{f.dateOfLeaving || "—"}</td>
                    </tr>
                    <tr>
                      <td className="border border-slate-300 p-2 text-center">8.</td>
                      <td className="border border-slate-300 p-2 font-medium">a. Permanent Account No.(PAN):</td>
                      <td className="border border-slate-300 p-2">{f.pan || "—"}</td>
                    </tr>
                    <tr>
                      <td className="border border-slate-300 p-2 text-center">9.</td>
                      <td className="border border-slate-300 p-2 font-medium">Full Postal address</td>
                      <td className="border border-slate-300 p-2">{f.fullAddress || "—"}</td>
                    </tr>
                  </tbody>
                </table>

                <div className="text-[11px] text-slate-700 space-y-1 pt-2">
                  <p>Certified that the particulars are true to the best of my knowledge. A cancelled cheque (containing member&apos;s name, bank account number and IFS Code) is attached herewith.</p>
                  <p>In case the amount is used for any purpose other than stated in column (6) above, I am liable to return the entire amount with penal interest.</p>
                </div>

                <div className="pt-6 text-right text-[11px] font-medium">
                  Member&apos;s Signature
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
