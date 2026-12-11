"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

const GROUP_BY_OPTIONS = [
  "Bank",
  "Cost Center",
  "Department",
  "Designation",
  "Division",
  "Grade",
  "Location",
];

export default function BankTransferStatementPage() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [periodMonth, setPeriodMonth] = useState("2026-12");
  const [groupBy, setGroupBy] = useState("");
  const [paymentOptions, setPaymentOptions] = useState("Regular");
  const [sortOrder, setSortOrder] = useState("Bank Account No");
  const [employeeType, setEmployeeType] = useState("ALL");

  const [showOptions, setShowOptions] = useState(false);
  const [showDob, setShowDob] = useState(false);
  const [showIfsc, setShowIfsc] = useState(false);
  const [showNameAsPerBank, setShowNameAsPerBank] = useState(false);
  const [showBankName, setShowBankName] = useState(false);
  const [showBankBranch, setShowBankBranch] = useState(false);
  const [outputType, setOutputType] = useState<"Excel (.xls)" | "HTML" | "PDF">("Excel (.xls)");
  const [submitted, setSubmitted] = useState(false);

  const data = useQuery(
    api.reports.getBankTransferStatement,
    submitted && workspaceId && groupBy
      ? {
          workspaceId,
          periodMonth,
          groupBy,
          paymentOptions,
          sortOrder,
          employeeType,
        }
      : "skip"
  );

  const fmt = (n: number) =>
    Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleGenerate = () => {
    if (!groupBy) return toast.error("Please Select Group By Field");
    setSubmitted(true);
  };

  const handleExportPdf = () => {
    if (!data) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines: string[] = [
      `${data.companyName}`,
      `Bank Transfer Statement For ${data.periodMonth}`,
      "",
    ];
    for (const grp of data.groups) {
      lines.push(`For ${data.groupBy}   ${grp.groupName}`);
      for (const r of grp.rows) {
        lines.push(`${r.slNo} | ${r.empNo} | ${r.name} | ${r.bankAccountNo} | ${fmt(r.amount)}`);
      }
      lines.push(`Total: ${fmt(grp.total)}`);
      lines.push("");
    }
    const stream =
      "BT /F1 8 Tf 28 575 Td 12 TL " +
      lines.map((l, i) => `${i === 0 ? "" : "T* "}(${esc(l)}) Tj`).join(" ") +
      " ET";
    const objects = [
      "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
      "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
      "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 792 612] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj",
      `4 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`,
      "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Courier >> endobj",
    ];
    let pdf = "%PDF-1.4\n";
    const offsets: number[] = [];
    for (const obj of objects) {
      offsets.push(pdf.length);
      pdf += obj + "\n";
    }
    const xrefPos = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (const off of offsets) {
      pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
    }
    pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
    const blob = new Blob([pdf], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Bank Transfer Statement.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Bank Transfer Statement.pdf");
  };

  const handleExportExcel = async () => {
    if (!data) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Bank Transfer Statement");
    ws.addRow([data.companyName]);
    ws.addRow([`Bank Transfer Statement For ${data.periodMonth}`]);
    ws.addRow([]);

    const headers = ["Sl No", "Employee No", "Name"];
    if (showDob) headers.push("DOB");
    headers.push("Bank Account No");
    if (showNameAsPerBank) headers.push("Name As Per The Bank");
    if (showBankName) headers.push("Bank Name");
    if (showBankBranch) headers.push("Bank Branch");
    if (showIfsc) headers.push("IFSC Code");
    headers.push("Amount");
    ws.addRow(headers);

    for (const grp of data.groups) {
      ws.addRow([`For ${data.groupBy}   ${grp.groupName}`]);
      for (const r of grp.rows) {
        const row: (string | number)[] = [r.slNo, r.empNo, r.name];
        if (showDob) row.push(r.dob);
        row.push(r.bankAccountNo);
        if (showNameAsPerBank) row.push(r.nameAsPerBank);
        if (showBankName) row.push(r.bankName);
        if (showBankBranch) row.push(r.bankBranch);
        if (showIfsc) row.push(r.ifscCode);
        row.push(r.amount);
        ws.addRow(row);
      }
      ws.addRow(["Total", "", "", grp.total]);
    }

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Bank Transfer Statement.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Bank Transfer Statement.xlsx");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">Bank Transfer Statement</h1>
            <button
              type="button"
              onClick={() => setShowOptions((v) => !v)}
              className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              Options
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-5">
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
              <label className="block font-medium text-slate-600 mb-1">
                Group By <span className="text-rose-500">*</span>
              </label>
              <select
                value={groupBy}
                onChange={(e) => setGroupBy(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 bg-white"
              >
                <option value="">--Select--</option>
                {GROUP_BY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Payment Options</label>
              <select
                value={paymentOptions}
                onChange={(e) => setPaymentOptions(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 bg-white"
              >
                <option value="Regular">Regular</option>
                <option value="Both">Both</option>
                <option value="Reimbursement">Reimbursement</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Sort Order</label>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 bg-white"
              >
                <option value="Bank Account No">Bank Account No</option>
                <option value="Employee No">Employee No</option>
                <option value="Name">Name</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Employee Type</label>
              <select
                value={employeeType}
                onChange={(e) => setEmployeeType(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 bg-white"
              >
                <option value="ALL">ALL</option>
                <option value="Current Employees">Current Employees</option>
                <option value="Past Employees">Past Employees</option>
              </select>
            </div>
          </div>

          {showOptions && (
            <div className="rounded border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={showDob} onChange={(e) => setShowDob(e.target.checked)} />
                  Show DOB Column
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={showIfsc} onChange={(e) => setShowIfsc(e.target.checked)} />
                  Show IFSC code column
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={showNameAsPerBank} onChange={(e) => setShowNameAsPerBank(e.target.checked)} />
                  Show Name As Per The Bank
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={showBankName} onChange={(e) => setShowBankName(e.target.checked)} />
                  Show Bank Name
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={showBankBranch} onChange={(e) => setShowBankBranch(e.target.checked)} />
                  Show Bank Branch
                </label>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-medium text-slate-600">Report Output Type:</span>
                <select
                  value={outputType}
                  onChange={(e) => setOutputType(e.target.value as any)}
                  className="rounded border border-slate-300 px-2 py-1 bg-white"
                >
                  <option value="Excel (.xls)">Excel (.xls)</option>
                  <option value="HTML">HTML</option>
                  <option value="PDF">PDF</option>
                </select>
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              disabled={!groupBy}
              onClick={handleGenerate}
              className="rounded bg-[#0284C7] px-4 py-1.5 font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
            >
              Generate
            </button>
            {data && (
              <>
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="rounded border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50"
                >
                  Download PDF (.pdf)
                </button>
                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="rounded border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50"
                >
                  Download Excel (.xlsx)
                </button>
              </>
            )}
          </div>
        </div>

        {data && (
          <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4 overflow-x-auto">
            <div className="text-center space-y-0.5">
              <div className="text-sm font-bold text-slate-900">{data.companyName}</div>
              <div className="font-semibold text-slate-700">Bank Transfer Statement For {data.periodMonth}</div>
            </div>

            <table className="w-full border-collapse border border-slate-300 text-xs">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Sl No</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Employee No</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Name</th>
                  {showDob && <th className="border border-slate-300 px-2 py-1.5 text-left">DOB</th>}
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Bank Account No</th>
                  {showNameAsPerBank && <th className="border border-slate-300 px-2 py-1.5 text-left">Name As Per The Bank</th>}
                  {showBankName && <th className="border border-slate-300 px-2 py-1.5 text-left">Bank Name</th>}
                  {showBankBranch && <th className="border border-slate-300 px-2 py-1.5 text-left">Bank Branch</th>}
                  {showIfsc && <th className="border border-slate-300 px-2 py-1.5 text-left">IFSC Code</th>}
                  <th className="border border-slate-300 px-2 py-1.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {data.groups.map((grp) => (
                  <React.Fragment key={grp.groupName}>
                    <tr className="bg-sky-50/60 font-bold">
                      <td colSpan={10} className="border border-slate-300 px-2 py-1">
                        For {data.groupBy}   {grp.groupName}
                      </td>
                    </tr>
                    {grp.rows.map((r) => (
                      <tr key={`${grp.groupName}-${r.slNo}`}>
                        <td className="border border-slate-300 px-2 py-1">{r.slNo}</td>
                        <td className="border border-slate-300 px-2 py-1">{r.empNo}</td>
                        <td className="border border-slate-300 px-2 py-1">{r.name}</td>
                        {showDob && <td className="border border-slate-300 px-2 py-1">{r.dob}</td>}
                        <td className="border border-slate-300 px-2 py-1">{r.bankAccountNo}</td>
                        {showNameAsPerBank && <td className="border border-slate-300 px-2 py-1">{r.nameAsPerBank}</td>}
                        {showBankName && <td className="border border-slate-300 px-2 py-1">{r.bankName}</td>}
                        {showBankBranch && <td className="border border-slate-300 px-2 py-1">{r.bankBranch}</td>}
                        {showIfsc && <td className="border border-slate-300 px-2 py-1">{r.ifscCode}</td>}
                        <td className="border border-slate-300 px-2 py-1 text-right">{fmt(r.amount)}</td>
                      </tr>
                    ))}
                    <tr className="bg-slate-100 font-bold">
                      <td colSpan={4 + (showDob ? 1 : 0) + (showNameAsPerBank ? 1 : 0) + (showBankName ? 1 : 0) + (showBankBranch ? 1 : 0) + (showIfsc ? 1 : 0)} className="border border-slate-300 px-2 py-1 text-right">
                        Total
                      </td>
                      <td className="border border-slate-300 px-2 py-1 text-right">{fmt(grp.total)}</td>
                    </tr>
                  </React.Fragment>
                ))}
              </tbody>
            </table>

            <div className="flex justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-200">
              <span>Created on: {new Date().toLocaleString("en-IN")}</span>
              <span>Page 1 of 1</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
