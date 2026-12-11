"use client";

import React, { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@v1/backend/convex/_generated/api";
import { Id } from "@v1/backend/convex/_generated/dataModel";
import { ReportsHeader } from "../reports-header";
import { toast } from "sonner";
import ExcelJS from "exceljs";

const ALL_PAYROLL_ITEMS = [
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

const INCOME_ITEMS = ["BASIC", "HRA", "CONVEYANCE", "SPECIAL ALLOWANCE", "GROSS", "NET PAY"];
const DEDUCT_ITEMS = ["PF", "ESI", "PROF TAX"];

export default function PayrollReconciliationConsolidatedPage() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [fromPayroll, setFromPayroll] = useState("");
  const [toPayroll, setToPayroll] = useState("");
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [itemSearch, setItemSearch] = useState("");
  const [showOptions, setShowOptions] = useState(false);
  const [showDifferences, setShowDifferences] = useState(false);
  const [outputType, setOutputType] = useState<"PDF" | "Excel (.xls)" | "HTML">("PDF");
  const [submitted, setSubmitted] = useState(false);

  const availableItems = useMemo(
    () =>
      ALL_PAYROLL_ITEMS.filter(
        (it) => !selectedItems.includes(it) && it.toLowerCase().includes(itemSearch.toLowerCase())
      ),
    [selectedItems, itemSearch]
  );

  const data = useQuery(
    api.reports.getPayrollReconciliationConsolidated,
    submitted && workspaceId && fromPayroll && toPayroll && selectedItems.length > 0
      ? { workspaceId, fromPayroll, toPayroll, payrollItems: selectedItems, showDifferences }
      : "skip"
  );

  const fmt = (n: number) => Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleGenerate = () => {
    if (!fromPayroll) return toast.error("Please select From Payroll");
    if (!toPayroll) return toast.error("Please select To Payroll");
    if (selectedItems.length === 0) return toast.error("Please select Payroll Item");
    setSubmitted(true);
  };

  const handleExportPdf = () => {
    if (!data) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines = [
      `${data.companyName}`,
      `Payroll Consolidated Reconciliation Report for ${data.toPayroll} (${data.fromPayroll} - ${data.toPayroll})`,
      `Components | ${data.months.map((m) => `${m} (HC:${data.headCounts[m] ?? 0})`).join(" | ")}${data.showDifferences ? " | Differences" : ""}`,
      ...data.rows.map((r) => `${r.component} | ${data.months.map((m) => fmt(r.monthValues[m] ?? 0)).join(" | ")}${data.showDifferences ? ` | ${fmt(r.difference)}` : ""}`),
      `Total | ${data.months.map((m) => fmt(data.totalsByMonth[m] ?? 0)).join(" | ")}${data.showDifferences ? ` | ${fmt(data.totalDifference)}` : ""}`,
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
    a.download = "Payroll Reconciliation-Consolidated.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Payroll Reconciliation-Consolidated.pdf");
  };

  const handleExportExcel = async () => {
    if (!data) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Consolidated Reconciliation");
    ws.addRow([data.companyName]);
    ws.addRow([`Payroll Consolidated Reconciliation Report for ${data.toPayroll} (${data.fromPayroll} - ${data.toPayroll})`]);
    const header = ["Components", ...data.months.map((m) => `${m} (Head Count: ${data.headCounts[m] ?? 0})`)];
    if (data.showDifferences) header.push("Differences");
    ws.addRow(header);
    for (const r of data.rows) {
      const row: (string | number)[] = [r.component, ...data.months.map((m) => r.monthValues[m] ?? 0)];
      if (data.showDifferences) row.push(r.difference);
      ws.addRow(row);
    }
    const totRow: (string | number)[] = ["Total", ...data.months.map((m) => data.totalsByMonth[m] ?? 0)];
    if (data.showDifferences) totRow.push(data.totalDifference);
    ws.addRow(totRow);
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Payroll Reconciliation-Consolidated.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Payroll Reconciliation-Consolidated.xlsx");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">Payroll Reconciliation-Consolidated</h1>
            <button type="button" onClick={() => setShowOptions((v) => !v)} className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50">
              Options
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-medium text-slate-600 mb-1">From Payroll <span className="text-rose-500">*</span></label>
              <input type="month" value={fromPayroll} onChange={(e) => setFromPayroll(e.target.value)} className="w-full rounded border border-slate-300 px-2.5 py-1.5" />
              {!fromPayroll && <p className="text-[11px] text-rose-500 mt-0.5">Please select From Payroll</p>}
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">To Payroll <span className="text-rose-500">*</span></label>
              <input type="month" value={toPayroll} onChange={(e) => setToPayroll(e.target.value)} className="w-full rounded border border-slate-300 px-2.5 py-1.5" />
              {!toPayroll && <p className="text-[11px] text-rose-500 mt-0.5">Please select To Payroll</p>}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="font-medium text-slate-600">Payroll Item <span className="text-rose-500">*</span></label>
              <div className="flex items-center gap-2">
                <input type="text" placeholder="search pay item" value={itemSearch} onChange={(e) => setItemSearch(e.target.value)} className="rounded border border-slate-300 px-2.5 py-1 text-xs" />
                <button type="button" onClick={() => setSelectedItems(Array.from(new Set([...selectedItems, ...INCOME_ITEMS])))} className="rounded border border-slate-300 px-2.5 py-1 hover:bg-slate-50">Mark Income</button>
                <button type="button" onClick={() => setSelectedItems(Array.from(new Set([...selectedItems, ...DEDUCT_ITEMS])))} className="rounded border border-slate-300 px-2.5 py-1 hover:bg-slate-50">Mark Deduct</button>
                <button type="button" onClick={() => setSelectedItems([])} className="rounded border border-slate-300 px-2.5 py-1 hover:bg-slate-50">Clear All</button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded border border-slate-200 p-2 h-36 overflow-y-auto space-y-1">
                {availableItems.map((it) => (
                  <button key={it} type="button" onClick={() => setSelectedItems([...selectedItems, it])} className="block w-full text-left px-2 py-1 rounded hover:bg-sky-50">+ {it}</button>
                ))}
              </div>
              <div className="rounded border border-slate-200 p-2 h-36 overflow-y-auto space-y-1 bg-slate-50/50">
                {selectedItems.map((it) => (
                  <button key={it} type="button" onClick={() => setSelectedItems(selectedItems.filter((s) => s !== it))} className="block w-full text-left px-2 py-1 rounded hover:bg-rose-50">✓ {it}</button>
                ))}
              </div>
            </div>
            {selectedItems.length === 0 && <p className="text-[11px] text-rose-500">Please select Payroll Item</p>}
          </div>

          <div className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
            Note: When &ldquo;Show differences between the selected months&rdquo; is enabled in Report Options, a new Differences column is added, calculated as: Difference = Value in To Month &minus; Value in From Month
          </div>

          {showOptions && (
            <div className="rounded border border-slate-200 bg-slate-50 p-3 flex flex-wrap items-center gap-6">
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={showDifferences} onChange={(e) => setShowDifferences(e.target.checked)} />
                Show differences between the selected months
              </label>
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
            <button type="button" disabled={!fromPayroll || !toPayroll || selectedItems.length === 0} onClick={handleGenerate} className="rounded bg-[#0284C7] px-4 py-1.5 font-semibold text-white hover:bg-sky-700 disabled:opacity-50">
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
              <div className="text-sm font-bold text-slate-900">{data.companyName}</div>
              <div className="font-semibold text-slate-700">
                Payroll Consolidated Reconciliation Report for {data.toPayroll} ({data.fromPayroll} - {data.toPayroll} )
              </div>
            </div>

            <table className="w-full border-collapse border border-slate-300 text-xs">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-3 py-1.5 text-left">Components</th>
                  {data.months.map((mo) => (
                    <th key={mo} className="border border-slate-300 px-3 py-1.5 text-right">
                      <div>{mo}</div>
                      <div className="text-[11px] font-normal text-slate-600">Head Count: {data.headCounts[mo] ?? 0}</div>
                    </th>
                  ))}
                  {data.showDifferences && (
                    <th className="border border-slate-300 px-3 py-1.5 text-right">Differences</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.component}>
                    <td className="border border-slate-300 px-3 py-1.5 font-medium">{r.component}</td>
                    {data.months.map((mo) => (
                      <td key={`${r.component}-${mo}`} className="border border-slate-300 px-3 py-1.5 text-right">{fmt(r.monthValues[mo] ?? 0)}</td>
                    ))}
                    {data.showDifferences && (
                      <td className="border border-slate-300 px-3 py-1.5 text-right">{fmt(r.difference)}</td>
                    )}
                  </tr>
                ))}
                <tr className="bg-slate-100 font-bold">
                  <td className="border border-slate-300 px-3 py-1.5">Total</td>
                  {data.months.map((mo) => (
                    <td key={`tot-${mo}`} className="border border-slate-300 px-3 py-1.5 text-right">{fmt(data.totalsByMonth[mo] ?? 0)}</td>
                  ))}
                  {data.showDifferences && (
                    <td className="border border-slate-300 px-3 py-1.5 text-right">{fmt(data.totalDifference)}</td>
                  )}
                </tr>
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
