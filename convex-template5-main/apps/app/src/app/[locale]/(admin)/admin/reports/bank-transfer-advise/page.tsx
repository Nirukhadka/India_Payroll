"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

const BANK_OPTIONS = [
  "HDFC Bank",
  "ICICI Bank",
  "State Bank of India",
  "AXIS Bank",
  "Kotak Mahindra Bank",
  "Yes Bank",
  "IndusInd Bank",
  "Punjab National Bank",
  "Bank of Baroda",
  "Canara Bank",
];

export default function BankTransferAdvisePage() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [periodMonth, setPeriodMonth] = useState("2026-12");
  const [bank, setBank] = useState("");
  const [type, setType] = useState("Regular");
  const [sortOrder, setSortOrder] = useState("Bank Account No");

  const [showOptions, setShowOptions] = useState(false);
  const [chequeNo, setChequeNo] = useState("");
  const [chequeDate, setChequeDate] = useState("");
  const [bankAddr1, setBankAddr1] = useState("");
  const [bankAddr2, setBankAddr2] = useState("");
  const [bankAddr3, setBankAddr3] = useState("");
  const [signatory, setSignatory] = useState("Director");
  const [showDebitInfo, setShowDebitInfo] = useState(false);
  const [debitAccountNo, setDebitAccountNo] = useState("");
  const [showCompanyHeader, setShowCompanyHeader] = useState(false);
  const [outputType, setOutputType] = useState<"Excel (.xls)" | "HTML" | "PDF">("Excel (.xls)");
  const [submitted, setSubmitted] = useState(false);

  const data = useQuery(
    api.reports.getBankTransferAdvise,
    submitted && workspaceId && bank
      ? { workspaceId, periodMonth, bank, type, sortOrder }
      : "skip"
  );

  const fmt = (n: number) =>
    Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleGenerate = () => {
    if (!bank) return toast.error("Please select bank");
    setSubmitted(true);
  };

  const handleExportPdf = () => {
    if (!data) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines: string[] = [
      `To, The Manager, ${data.bank}`,
      `Sub : ${data.companyName} - Salary - ${data.periodMonth}`,
      `Transfer advise ${data.bank}`,
      "Sl No | Employee No | Name of Employee | Accounts No | Bank Name | Amount",
      ...data.rows.map((r) => `${r.slNo} | ${r.empNo} | ${r.name} | ${r.accountNo} | ${r.bankName} | ${fmt(r.amount)}`),
      `TOTAL: ${fmt(data.totalAmount)}`,
      `For ${data.companyName} - ${signatory}`,
    ];
    const stream =
      "BT /F1 9 Tf 40 750 Td 14 TL " +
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
    for (const off of offsets) {
      pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
    }
    pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
    const blob = new Blob([pdf], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Bank Transfer Advise.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Bank Transfer Advise.pdf");
  };

  const handleExportExcel = async () => {
    if (!data) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Bank Transfer Advise");
    ws.addRow([`Transfer advise ${data.bank}`]);
    ws.addRow([`Sub : ${data.companyName} - Salary - ${data.periodMonth}`]);
    ws.addRow(["Sl No", "Employee No", "Name of Employee", "Accounts No", "Bank Name", "Amount"]);
    for (const r of data.rows) {
      ws.addRow([r.slNo, r.empNo, r.name, r.accountNo, r.bankName, r.amount]);
    }
    ws.addRow(["TOTAL", "", "", "", "", data.totalAmount]);
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Bank Transfer Advise.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Bank Transfer Advise.xlsx");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-5xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">Bank Transfer Advise</h1>
            <button
              type="button"
              onClick={() => setShowOptions((v) => !v)}
              className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              Options
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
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
                Bank <span className="text-rose-500">*</span>
              </label>
              <select
                value={bank}
                onChange={(e) => setBank(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 bg-white"
              >
                <option value="">--Select Bank--</option>
                {BANK_OPTIONS.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
              {!bank && <p className="text-[11px] text-rose-500 mt-0.5">Please select bank</p>}
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 bg-white"
              >
                <option value="Regular">Regular</option>
                <option value="Reimbursement">Reimbursement</option>
                <option value="Both">Both</option>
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
          </div>

          {showOptions && (
            <div className="rounded border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input placeholder="Cheque No" value={chequeNo} onChange={(e) => setChequeNo(e.target.value)} className="rounded border border-slate-300 px-2 py-1 bg-white" />
                <input placeholder="Cheque Date" value={chequeDate} onChange={(e) => setChequeDate(e.target.value)} className="rounded border border-slate-300 px-2 py-1 bg-white" />
                <input placeholder="Authorised Signatory" value={signatory} onChange={(e) => setSignatory(e.target.value)} className="rounded border border-slate-300 px-2 py-1 bg-white" />
                <input placeholder="Bank Address 1" value={bankAddr1} onChange={(e) => setBankAddr1(e.target.value)} className="rounded border border-slate-300 px-2 py-1 bg-white" />
                <input placeholder="Bank Address 2" value={bankAddr2} onChange={(e) => setBankAddr2(e.target.value)} className="rounded border border-slate-300 px-2 py-1 bg-white" />
                <input placeholder="Bank Address 3" value={bankAddr3} onChange={(e) => setBankAddr3(e.target.value)} className="rounded border border-slate-300 px-2 py-1 bg-white" />
              </div>
              <div className="flex flex-wrap items-center gap-6">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={showDebitInfo} onChange={(e) => setShowDebitInfo(e.target.checked)} />
                  Show Debit Account Info
                </label>
                {showDebitInfo && (
                  <input placeholder="Debit Account No" value={debitAccountNo} onChange={(e) => setDebitAccountNo(e.target.value)} className="rounded border border-slate-300 px-2 py-1 bg-white" />
                )}
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={showCompanyHeader} onChange={(e) => setShowCompanyHeader(e.target.checked)} />
                  Show the Company Logo,Name and Address
                </label>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-600">Report Output Type:</span>
                  <select value={outputType} onChange={(e) => setOutputType(e.target.value as any)} className="rounded border border-slate-300 px-2 py-1 bg-white">
                    <option value="Excel (.xls)">Excel (.xls)</option>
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
              disabled={!bank}
              onClick={handleGenerate}
              className="rounded bg-[#0284C7] px-4 py-1.5 font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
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
          <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex justify-between text-xs">
              <div>
                <div className="font-semibold">To,</div>
                <div>The Manager</div>
                <div>{data.bank}</div>
                {bankAddr1 && <div>{bankAddr1}</div>}
                {bankAddr2 && <div>{bankAddr2}</div>}
                {bankAddr3 && <div>{bankAddr3}</div>}
              </div>
              <div>Date : {new Date().toLocaleDateString("en-IN")}</div>
            </div>

            <div className="space-y-2 text-xs">
              <div>Dear Sir,</div>
              <div className="font-semibold">Sub : {data.companyName} - Salary - {data.periodMonth}</div>
              <p>
                Please find enclosed the Cheque No {chequeNo || "___"} dated {chequeDate || "___"} for Rs. {fmt(data.totalAmount)}/- towards employee salaries for the month of {data.periodMonth} to be credited to the respective employees account as per the following details.
              </p>
            </div>

            <table className="w-full border-collapse border border-slate-300 text-xs">
              <thead>
                <tr className="bg-slate-200">
                  <th colSpan={6} className="border border-slate-300 px-2 py-1.5 text-center font-bold">
                    Transfer advise {data.bank}
                  </th>
                </tr>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Sl No</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Employee No</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Name of Employee</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Accounts No</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">Bank Name</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.slNo}>
                    <td className="border border-slate-300 px-2 py-1">{r.slNo}</td>
                    <td className="border border-slate-300 px-2 py-1">{r.empNo}</td>
                    <td className="border border-slate-300 px-2 py-1">{r.name}</td>
                    <td className="border border-slate-300 px-2 py-1">{r.accountNo}</td>
                    <td className="border border-slate-300 px-2 py-1">{r.bankName}</td>
                    <td className="border border-slate-300 px-2 py-1 text-right">{fmt(r.amount)}</td>
                  </tr>
                ))}
                <tr className="bg-slate-100 font-bold">
                  <td colSpan={5} className="border border-slate-300 px-2 py-1 text-right">TOTAL</td>
                  <td className="border border-slate-300 px-2 py-1 text-right">{fmt(data.totalAmount)}</td>
                </tr>
              </tbody>
            </table>

            <div className="text-right pt-6 text-xs">
              <div className="font-semibold">For {data.companyName}</div>
              <div className="pt-4">{signatory}</div>
            </div>

            <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-200">
              Created on: {new Date().toUTCString()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
