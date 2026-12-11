"use client";

import React, { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

export default function SalaryBillRegisterPage() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [periodMonth, setPeriodMonth] = useState("2026-12");
  const [includeLeft, setIncludeLeft] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [orgType, setOrgType] = useState<"School" | "Company">("School");
  const [pfCode, setPfCode] = useState("");
  const [mcName, setMcName] = useState("");
  const [chequeNo, setChequeNo] = useState("");
  const [chequeDate, setChequeDate] = useState("");
  const [voucherNo, setVoucherNo] = useState("");
  const [voucherDate, setVoucherDate] = useState("");
  const [remittanceDate, setRemittanceDate] = useState("");
  const [outputType, setOutputType] = useState<"PDF" | "Excel (.xls)" | "HTML">("PDF");
  const [submitted, setSubmitted] = useState(false);

  const data = useQuery(
    api.reports.getSalaryBillRegister,
    submitted && workspaceId
      ? { workspaceId, periodMonth, includeLeftEmployees: includeLeft }
      : "skip"
  );

  const fmt = (n: number) => Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleExportPdf = () => {
    if (!data) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines = [
      `${data.companyName}`,
      `SALARY BILL FOR THE MONTH OF ${data.periodMonth} AS PER VI PAY`,
      "S.No | Emp No | Name | Designation | Basic | Gross | PF | PT | Total Ded | Net Payable",
      ...data.rows.map((r) => `${r.sNo} | ${r.empNo} | ${r.name} | ${r.designation} | ${fmt(r.basic)} | ${fmt(r.grossSalary)} | ${fmt(r.pf)} | ${fmt(r.pt)} | ${fmt(r.totalDeductions)} | ${fmt(r.netPayable)}`),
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
    a.download = "Salary Bill Register.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Salary Bill Register.pdf");
  };

  const handleExportExcel = async () => {
    if (!data) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Salary Bill Register");
    ws.addRow([data.companyName]);
    ws.addRow([`SALARY BILL FOR THE MONTH OF ${data.periodMonth} AS PER VI PAY`]);
    ws.addRow(["S. No.", "Employee No", "Name", "Designation", "Date of Appointment", "Nature of Appointment", "Present Basic", "No of Working Days", "Basic", "HRA", "TA", "O.A.", "Gross Salary", "PF 12%", "TDS", "Professional Tax", "Total Deductions", "Net Payable"]);
    for (const r of data.rows) {
      ws.addRow([r.sNo, r.empNo, r.name, r.designation, r.doa, r.natureOfAppointment, r.presentBasic, r.workingDays, r.basic, r.hra, r.ta, r.oa, r.grossSalary, r.pf, r.tds, r.pt, r.totalDeductions, r.netPayable]);
    }
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Salary Bill Register.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Salary Bill Register.xlsx");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">Salary Bill Register</h1>
            <button type="button" onClick={() => setShowOptions((v) => !v)} className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50">
              Options
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div>
              <label className="block font-medium text-slate-600 mb-1">Payroll Month</label>
              <input type="month" value={periodMonth} onChange={(e) => setPeriodMonth(e.target.value)} className="rounded border border-slate-300 px-2.5 py-1.5" />
            </div>
            <label className="flex items-center gap-1.5 pt-4">
              <input type="checkbox" checked={includeLeft} onChange={(e) => setIncludeLeft(e.target.checked)} />
              Include employees who have left the organization
            </label>
          </div>

          {showOptions && (
            <div className="rounded border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <input placeholder="PF Code for Institution" value={pfCode} onChange={(e) => setPfCode(e.target.value)} className="rounded border border-slate-300 px-2 py-1 bg-white" />
                <input placeholder="Managing Committee Name" value={mcName} onChange={(e) => setMcName(e.target.value)} className="rounded border border-slate-300 px-2 py-1 bg-white" />
                <input placeholder="Cheque/DD No" value={chequeNo} onChange={(e) => setChequeNo(e.target.value)} className="rounded border border-slate-300 px-2 py-1 bg-white" />
                <input placeholder="Cheque Date" value={chequeDate} onChange={(e) => setChequeDate(e.target.value)} className="rounded border border-slate-300 px-2 py-1 bg-white" />
                <input placeholder="Voucher No" value={voucherNo} onChange={(e) => setVoucherNo(e.target.value)} className="rounded border border-slate-300 px-2 py-1 bg-white" />
                <input placeholder="Voucher Date" value={voucherDate} onChange={(e) => setVoucherDate(e.target.value)} className="rounded border border-slate-300 px-2 py-1 bg-white" />
                <input placeholder="Remmitance Date" value={remittanceDate} onChange={(e) => setRemittanceDate(e.target.value)} className="rounded border border-slate-300 px-2 py-1 bg-white" />
                <select value={orgType} onChange={(e) => setOrgType(e.target.value as any)} className="rounded border border-slate-300 px-2 py-1 bg-white">
                  <option value="School">School</option>
                  <option value="Company">Company</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-medium text-slate-600">Report Output Type:</span>
                <select value={outputType} onChange={(e) => setOutputType(e.target.value as any)} className="rounded border border-slate-300 px-2 py-1 bg-white">
                  <option value="PDF">PDF</option>
                  <option value="Excel (.xls)">Excel (.xls)</option>
                  <option value="HTML">HTML</option>
                </select>
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button type="button" onClick={() => setSubmitted(true)} className="rounded bg-[#0284C7] px-4 py-1.5 font-semibold text-white hover:bg-sky-700">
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
          <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4 overflow-x-auto">
            <div className="text-center space-y-0.5">
              <div className="text-sm font-bold text-slate-900">Name & Address of the {orgType}: {data.companyName}</div>
              <div className="font-semibold text-slate-700">SALARY BILL FOR THE MONTH OF {data.periodMonth} AS PER VI PAY</div>
            </div>

            <table className="w-full border-collapse border border-slate-300 text-[11px]">
              <thead>
                <tr className="bg-slate-200">
                  <th colSpan={6} className="border border-slate-300 px-2 py-1 text-left">Employee Details</th>
                  <th colSpan={7} className="border border-slate-300 px-2 py-1 text-center">Earnings</th>
                  <th colSpan={5} className="border border-slate-300 px-2 py-1 text-center">Deductions</th>
                  <th className="border border-slate-300 px-2 py-1 text-right">Net</th>
                </tr>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-1.5 py-1">S. No.</th>
                  <th className="border border-slate-300 px-1.5 py-1">Employee No</th>
                  <th className="border border-slate-300 px-1.5 py-1">Name</th>
                  <th className="border border-slate-300 px-1.5 py-1">Designation</th>
                  <th className="border border-slate-300 px-1.5 py-1">DOA</th>
                  <th className="border border-slate-300 px-1.5 py-1">Days</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-right">Present Basic</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-right">Basic</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-right">DA</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-right">HRA</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-right">TA</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-right">O.A.</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-right">Gross Salary</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-right">PF 12%</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-right">TDS</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-right">Prof Tax</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-right">Total Ded</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-right">Remittance</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-right">Net Payable</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.sNo}>
                    <td className="border border-slate-300 px-1.5 py-1">{r.sNo}</td>
                    <td className="border border-slate-300 px-1.5 py-1">{r.empNo}</td>
                    <td className="border border-slate-300 px-1.5 py-1">{r.name}</td>
                    <td className="border border-slate-300 px-1.5 py-1">{r.designation}</td>
                    <td className="border border-slate-300 px-1.5 py-1">{r.doa}</td>
                    <td className="border border-slate-300 px-1.5 py-1 text-right">{r.workingDaysPayable}</td>
                    <td className="border border-slate-300 px-1.5 py-1 text-right">{fmt(r.presentBasic)}</td>
                    <td className="border border-slate-300 px-1.5 py-1 text-right">{fmt(r.basic)}</td>
                    <td className="border border-slate-300 px-1.5 py-1 text-right">{fmt(r.da)}</td>
                    <td className="border border-slate-300 px-1.5 py-1 text-right">{fmt(r.hra)}</td>
                    <td className="border border-slate-300 px-1.5 py-1 text-right">{fmt(r.ta)}</td>
                    <td className="border border-slate-300 px-1.5 py-1 text-right">{fmt(r.oa)}</td>
                    <td className="border border-slate-300 px-1.5 py-1 text-right">{fmt(r.grossSalary)}</td>
                    <td className="border border-slate-300 px-1.5 py-1 text-right">{fmt(r.pf)}</td>
                    <td className="border border-slate-300 px-1.5 py-1 text-right">{fmt(r.tds)}</td>
                    <td className="border border-slate-300 px-1.5 py-1 text-right">{fmt(r.pt)}</td>
                    <td className="border border-slate-300 px-1.5 py-1 text-right">{fmt(r.totalDeductions)}</td>
                    <td className="border border-slate-300 px-1.5 py-1 text-right">{fmt(r.leaveEncashment + r.gratuity + r.edli + r.adminCharges)}</td>
                    <td className="border border-slate-300 px-1.5 py-1 text-right">{fmt(r.netPayable)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="grid grid-cols-4 gap-4 pt-6 text-[11px] text-slate-600">
              <div>Dealing Asst.</div>
              <div>Accounts Officer</div>
              <div>Verifying Officer</div>
              <div>Principal / Manager</div>
            </div>
            <div className="text-right text-[11px] text-slate-500">Page 1 of 1</div>
          </div>
        )}
      </div>
    </div>
  );
}
