"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import ExcelJS from "exceljs";
import { useState } from "react";
import { toast } from "sonner";
import { ReportsHeader } from "../reports-header";

const AVAILABLE_ITEMS = [
  "BASIC",
  "HRA",
  "CONVEYANCE",
  "SPECIAL ALLOWANCE",
  "PF",
  "ESI",
  "PROF TAX",
  "GROSS",
  "NET PAY",
];

function formatInr(n: number) {
  return n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function SalaryStatementMonthlyPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;

  const [periodMonth, setPeriodMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [selectedItems, setSelectedItems] = useState<string[]>(["BASIC", "HRA", "GROSS", "NET PAY"]);
  const [showUan, setShowUan] = useState(false);
  const [showEsi, setShowEsi] = useState(false);
  const [showGender, setShowGender] = useState(false);
  const [showGrade, setShowGrade] = useState(false);
  const [showBankName, setShowBankName] = useState(false);
  const [showPan, setShowPan] = useState(false);
  const [hideBankAccNo, setHideBankAccNo] = useState(false);
  const [includeSignatories, setIncludeSignatories] = useState(false);
  const [includeSummarySection, setIncludeSummarySection] = useState(false);
  const [generated, setGenerated] = useState(false);

  const data = useQuery(
    api.reports.getSalaryStatementMonthly,
    generated && workspaceId && selectedItems.length > 0
      ? {
          workspaceId,
          periodMonth,
          compensationItems: selectedItems,
          employeeScope: "all",
          hideBankAccNo,
        }
      : "skip",
  );

  const toggleItem = (item: string) => {
    setSelectedItems((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item],
    );
  };

  const handleExportPdf = () => {
    if (!data) return;
    const lines = [
      `${data.companyName} - Salary Statement for the month ${data.periodMonth}`,
      `Sl No | Emp Id | Name | Bank Account No | ${data.compensationItems.join(" | ")}`,
      ...data.rows.map(
        (r) =>
          `${r.slNo} | ${r.empId} | ${r.name} | ${r.bankAccountNo} | ${data.compensationItems
            .map((i) => r.values[i] ?? 0)
            .join(" | ")}`,
      ),
      `Grand Total | ${data.compensationItems.map((i) => data.totals[i] ?? 0).join(" | ")}`,
    ];
    if (includeSummarySection) {
      const totPf = Number(data.totals?.["PF"] ?? 0);
      const totEsi = Number(data.totals?.["ESI"] ?? 0);
      const totGross = Number(data.totals?.["GROSS"] ?? 0);
      lines.push(`Summary -> Total PF: ${totPf.toFixed(2)} | Total ESI: ${totEsi.toFixed(2)} | Total CTC (Gross+PF+ESI): ${(totGross + totPf + totEsi).toFixed(2)}`);
    }
    if (includeSignatories) {
      lines.push("Signatories: Prepared By: ____________   Verified By: ____________   Authorized Signatory: ____________");
    }
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const stream =
      "BT /F1 9 Tf 40 760 Td 14 TL " +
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
    for (const off of offsets) pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
    pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

    const blob = new Blob([pdf], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Salary Statement - Monthly.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Salary Statement - Monthly.pdf");
  };

  const handleExportExcel = async () => {
    if (!data) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Salary Statement");
    ws.addRow([data.companyName]);
    ws.addRow([`Salary Statement for the month ${data.periodMonth}`]);
    ws.addRow([]);
    ws.addRow(["Sl No", "Emp Id", "Name", "Bank Account No", ...data.compensationItems]);
    for (const r of data.rows) {
      ws.addRow([
        r.slNo,
        r.empId,
        r.name,
        r.bankAccountNo,
        ...data.compensationItems.map((i) => r.values[i] ?? 0),
      ]);
    }
    ws.addRow([
      "Grand Total",
      "",
      "",
      "",
      ...data.compensationItems.map((i) => data.totals[i] ?? 0),
    ]);
    if (includeSummarySection) {
      const totPf = Number(data.totals?.["PF"] ?? 0);
      const totEsi = Number(data.totals?.["ESI"] ?? 0);
      const totGross = Number(data.totals?.["GROSS"] ?? 0);
      ws.addRow([]);
      ws.addRow(["Total PF", totPf, "Total ESI", totEsi, "Total CTC", totGross + totPf + totEsi]);
    }
    if (includeSignatories) {
      ws.addRow([]);
      ws.addRow(["Prepared By", "", "Verified By", "", "Authorized Signatory", ""]);
    }
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Salary Statement - Monthly.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Salary Statement - Monthly.xlsx");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <h1 className="text-base font-bold text-slate-900">Salary Statement - Monthly</h1>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                Compensation Items <span className="text-rose-500">*</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_ITEMS.map((item) => (
                  <label key={item} className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1">
                    <input
                      type="checkbox"
                      checked={selectedItems.includes(item)}
                      onChange={() => toggleItem(item)}
                    />
                    <span>{item}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 border-t border-slate-100 pt-3">
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={showUan} onChange={(e) => setShowUan(e.target.checked)} /> Show UAN Number</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={showEsi} onChange={(e) => setShowEsi(e.target.checked)} /> Show ESIC IP Number</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={showGender} onChange={(e) => setShowGender(e.target.checked)} /> Show Gender</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={showGrade} onChange={(e) => setShowGrade(e.target.checked)} /> Show Grade</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={showBankName} onChange={(e) => setShowBankName(e.target.checked)} /> Show Bank Name</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={showPan} onChange={(e) => setShowPan(e.target.checked)} /> Show PAN No</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={hideBankAccNo} onChange={(e) => setHideBankAccNo(e.target.checked)} /> Hide Bank Acc No</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={includeSignatories} onChange={(e) => setIncludeSignatories(e.target.checked)} /> Include signatories at end of every page</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={includeSummarySection} onChange={(e) => setIncludeSummarySection(e.target.checked)} /> Include Total PF, ESI and CTC summary section</label>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              disabled={selectedItems.length === 0}
              onClick={() => setGenerated(true)}
              className="rounded bg-[#2d5be3] px-4 py-1.5 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              Generate
            </button>
            {data && (
              <>
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="rounded border border-slate-300 bg-white px-4 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                >
                  Download PDF (.pdf)
                </button>
                <button
                  type="button"
                  onClick={() => void handleExportExcel()}
                  className="rounded border border-slate-300 bg-white px-4 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                >
                  Download Excel (.xlsx)
                </button>
              </>
            )}
          </div>
        </div>

        {generated && data && (
          <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <div className="text-sm font-bold text-slate-900">{data.companyName}</div>
              <div className="text-slate-600">Salary Statement for the month {data.periodMonth}</div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead className="bg-slate-50 border-y border-slate-200 text-slate-700">
                  <tr>
                    <th className="p-2">Sl No</th>
                    <th className="p-2">Emp Id</th>
                    <th className="p-2">Name</th>
                    <th className="p-2">Bank Account No</th>
                    {showUan && <th className="p-2">UAN</th>}
                    {showEsi && <th className="p-2">ESIC IP</th>}
                    {showGender && <th className="p-2">Gender</th>}
                    {showGrade && <th className="p-2">Grade</th>}
                    {showBankName && <th className="p-2">Bank Name</th>}
                    {showPan && <th className="p-2">PAN</th>}
                    {data.compensationItems.map((item) => (
                      <th key={item} className="p-2 text-right">{item}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.rows.map((r) => (
                    <tr key={r.slNo}>
                      <td className="p-2">{r.slNo}</td>
                      <td className="p-2">{r.empId}</td>
                      <td className="p-2 font-medium">{r.name}</td>
                      <td className="p-2">{r.bankAccountNo}</td>
                      {showUan && <td className="p-2">{r.uan}</td>}
                      {showEsi && <td className="p-2">{r.esiNo}</td>}
                      {showGender && <td className="p-2">{r.gender}</td>}
                      {showGrade && <td className="p-2">{r.grade}</td>}
                      {showBankName && <td className="p-2">{r.bankName}</td>}
                      {showPan && <td className="p-2">{r.pan}</td>}
                      {data.compensationItems.map((item) => (
                        <td key={item} className="p-2 text-right">₹{formatInr(r.values[item] ?? 0)}</td>
                      ))}
                    </tr>
                  ))}
                  <tr className="border-t-2 border-slate-300 bg-slate-100 font-bold">
                    <td colSpan={4 + [showUan, showEsi, showGender, showGrade, showBankName, showPan].filter(Boolean).length} className="p-2">
                      Grand Total :
                    </td>
                    {data.compensationItems.map((item) => (
                      <td key={item} className="p-2 text-right">₹{formatInr(data.totals[item] ?? 0)}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
              {includeSummarySection && (
                <div className="mt-4 rounded border border-slate-200 bg-slate-50 p-3 text-xs">
                  <div className="font-semibold text-slate-800 mb-1">Total PF, ESI and CTC Summary</div>
                  <div className="flex flex-wrap gap-6">
                    <span>Total PF: <strong>{Number(data.totals?.["PF"] ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</strong></span>
                    <span>Total ESI: <strong>{Number(data.totals?.["ESI"] ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</strong></span>
                    <span>Total CTC: <strong>{(Number(data.totals?.["GROSS"] ?? 0) + Number(data.totals?.["PF"] ?? 0) + Number(data.totals?.["ESI"] ?? 0)).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</strong></span>
                  </div>
                </div>
              )}
              {includeSignatories && (
                <div className="mt-6 grid grid-cols-3 gap-8 pt-6 border-t border-slate-200 text-xs text-slate-700">
                  <div className="text-center"><div className="border-t border-slate-400 pt-1">Prepared By</div></div>
                  <div className="text-center"><div className="border-t border-slate-400 pt-1">Verified By</div></div>
                  <div className="text-center"><div className="border-t border-slate-400 pt-1">Authorized Signatory</div></div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
