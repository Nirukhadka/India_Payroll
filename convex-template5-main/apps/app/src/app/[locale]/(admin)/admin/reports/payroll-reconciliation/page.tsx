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

const GROUP_BY_OPTIONS = [
  "Location",
  "Grade",
  "Division",
  "Designation",
  "Department",
  "Cost Center",
];

export default function PayrollReconciliationPage() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [fromPayroll, setFromPayroll] = useState("2026-11");
  const [toPayroll, setToPayroll] = useState("2026-12");
  const [groupBy, setGroupBy] = useState("");
  const [selectedItems, setSelectedItems] = useState<string[]>(["BASIC", "NET PAY"]);
  const [itemSearch, setItemSearch] = useState("");
  const [showOptions, setShowOptions] = useState(false);
  const [doNotShowTotal, setDoNotShowTotal] = useState(false);
  const [outputType, setOutputType] = useState<"PDF" | "HTML" | "Excels (.xlsx)">("Excels (.xlsx)");
  const [submitted, setSubmitted] = useState(false);

  const availableItems = useMemo(
    () =>
      ALL_PAYROLL_ITEMS.filter(
        (it) => !selectedItems.includes(it) && it.toLowerCase().includes(itemSearch.toLowerCase())
      ),
    [selectedItems, itemSearch]
  );

  const data = useQuery(
    api.reports.getPayrollReconciliation,
    submitted && workspaceId && fromPayroll && toPayroll && groupBy && selectedItems.length > 0
      ? {
          workspaceId,
          fromPayroll,
          toPayroll,
          groupBy,
          payrollItems: selectedItems,
          doNotShowTotal,
        }
      : "skip"
  );

  const handleGenerate = () => {
    if (!fromPayroll) return toast.error("Please select From Payroll");
    if (!toPayroll) return toast.error("Please select To Payroll");
    if (!groupBy) return toast.error("Please select GroupBy");
    if (selectedItems.length === 0) return toast.error("Please select Payroll Item");
    setSubmitted(true);
  };

  const fmt = (n: number) =>
    Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleExportPdf = () => {
    if (!data) return;
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const lines: string[] = [
      `${data.companyName}`,
      `Payroll Reconciliation Report for ${data.toPayroll} (${data.fromPayroll} - ${data.toPayroll})`,
      `Group By: ${data.groupBy}`,
      "",
    ];
    for (const grp of data.groups) {
      lines.push(`[${grp}]`);
      lines.push(`  Head Count: ${data.months.map((m) => `${m}: ${data.matrix[grp]?.[m]?.headCount ?? 0}`).join(" | ")}`);
      for (const item of data.payrollItems) {
        lines.push(`  ${item}: ${data.months.map((m) => `${m}: ${fmt(data.matrix[grp]?.[m]?.items?.[item] ?? 0)}`).join(" | ")}`);
      }
      if (!data.doNotShowTotal) {
        lines.push(
          `  Total: ${data.months
            .map((m) => {
              const sum = data.payrollItems.reduce((acc, it) => acc + (data.matrix[grp]?.[m]?.items?.[it] ?? 0), 0);
              return `${m}: ${fmt(sum)}`;
            })
            .join(" | ")}`
        );
      }
    }
    lines.push("");
    lines.push("Side-by-Side Monthly Summary:");
    for (const item of data.payrollItems) {
      lines.push(`  ${item}: ${data.summaryMonths.map((m) => `Total ${m}: ${fmt(data.summaryTotals[item]?.[m] ?? 0)}`).join(" | ")}`);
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
    a.download = "Payroll Reconciliation.pdf";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Payroll Reconciliation.pdf");
  };

  const handleExportExcel = async () => {
    if (!data) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Payroll Reconciliation");
    ws.addRow([data.companyName]);
    ws.addRow([`Payroll Reconciliation Report for ${data.toPayroll} (${data.fromPayroll} - ${data.toPayroll})`]);
    ws.addRow([]);

    const headerRow = ["Payroll Item"];
    for (const grp of data.groups) {
      for (const mo of data.months) headerRow.push(`${grp} (${mo})`);
    }
    for (const mo of data.summaryMonths) headerRow.push(`Total ${mo}`);
    ws.addRow(headerRow);

    const hcRow: (string | number)[] = ["Head Count"];
    for (const grp of data.groups) {
      for (const mo of data.months) hcRow.push(data.matrix[grp]?.[mo]?.headCount ?? 0);
    }
    for (const _mo of data.summaryMonths) hcRow.push("");
    ws.addRow(hcRow);

    for (const item of data.payrollItems) {
      const row: (string | number)[] = [item];
      for (const grp of data.groups) {
        for (const mo of data.months) row.push(data.matrix[grp]?.[mo]?.items?.[item] ?? 0);
      }
      for (const mo of data.summaryMonths) row.push(data.summaryTotals[item]?.[mo] ?? 0);
      ws.addRow(row);
    }

    if (!data.doNotShowTotal) {
      const totRow: (string | number)[] = ["Total"];
      for (const grp of data.groups) {
        for (const mo of data.months) {
          totRow.push(data.payrollItems.reduce((acc, it) => acc + (data.matrix[grp]?.[mo]?.items?.[it] ?? 0), 0));
        }
      }
      ws.addRow(totRow);
    }

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Payroll Reconciliation.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Payroll Reconciliation.xlsx");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">Payroll Reconciliation</h1>
            <button
              type="button"
              onClick={() => setShowOptions((v) => !v)}
              className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              Options
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block font-medium text-slate-600 mb-1">
                From Payroll <span className="text-rose-500">*</span>
              </label>
              <input
                type="month"
                value={fromPayroll}
                onChange={(e) => setFromPayroll(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">
                To Payroll <span className="text-rose-500">*</span>
              </label>
              <input
                type="month"
                value={toPayroll}
                onChange={(e) => setToPayroll(e.target.value)}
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
                <option value="">--Select Group By--</option>
                {GROUP_BY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Dual-listbox Payroll Item selector */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="font-medium text-slate-600">
                Payroll Item <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="search pay item"
                  value={itemSearch}
                  onChange={(e) => setItemSearch(e.target.value)}
                  className="rounded border border-slate-300 px-2.5 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setSelectedItems(Array.from(new Set([...selectedItems, ...INCOME_ITEMS])))}
                  className="rounded border border-slate-300 px-2.5 py-1 hover:bg-slate-50"
                >
                  Mark Income
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedItems(Array.from(new Set([...selectedItems, ...DEDUCT_ITEMS])))}
                  className="rounded border border-slate-300 px-2.5 py-1 hover:bg-slate-50"
                >
                  Mark Deduct
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedItems([])}
                  className="rounded border border-slate-300 px-2.5 py-1 hover:bg-slate-50"
                >
                  Clear All
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded border border-slate-200 p-2 h-36 overflow-y-auto space-y-1">
                {availableItems.map((it) => (
                  <button
                    key={it}
                    type="button"
                    onClick={() => setSelectedItems([...selectedItems, it])}
                    className="block w-full text-left px-2 py-1 rounded hover:bg-sky-50"
                  >
                    + {it}
                  </button>
                ))}
              </div>
              <div className="rounded border border-slate-200 p-2 h-36 overflow-y-auto space-y-1 bg-slate-50/50">
                {selectedItems.map((it) => (
                  <button
                    key={it}
                    type="button"
                    onClick={() => setSelectedItems(selectedItems.filter((s) => s !== it))}
                    className="block w-full text-left px-2 py-1 rounded hover:bg-rose-50"
                  >
                    ✓ {it}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {showOptions && (
            <div className="rounded border border-slate-200 bg-slate-50 p-3 flex flex-wrap items-center gap-6">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={doNotShowTotal}
                  onChange={(e) => setDoNotShowTotal(e.target.checked)}
                />
                Do not show total
              </label>
              <div className="flex items-center gap-2">
                <span className="font-medium text-slate-600">Report Output Type:</span>
                <select
                  value={outputType}
                  onChange={(e) => setOutputType(e.target.value as any)}
                  className="rounded border border-slate-300 px-2 py-1 bg-white"
                >
                  <option value="Excels (.xlsx)">Excels (.xlsx)</option>
                  <option value="PDF">PDF</option>
                  <option value="HTML">HTML</option>
                </select>
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleGenerate}
              className="rounded bg-[#0284C7] px-4 py-1.5 font-semibold text-white hover:bg-sky-700"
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
              <div className="font-semibold text-slate-700">
                Payroll Reconciliation Report for {data.toPayroll} ({data.fromPayroll} - {data.toPayroll})
              </div>
            </div>

            <div className="flex flex-col lg:flex-row gap-6 items-start">
              <table className="w-full border-collapse border border-slate-300 text-xs">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-300 px-2 py-1.5 text-left" rowSpan={2}>
                      {data.groupBy}
                    </th>
                    {data.groups.map((grp) => (
                      <th
                        key={grp}
                        colSpan={data.months.length}
                        className="border border-slate-300 px-2 py-1 text-center font-bold"
                      >
                        {grp}
                      </th>
                    ))}
                  </tr>
                  <tr className="bg-slate-50">
                    {data.groups.map((grp) =>
                      data.months.map((mo) => (
                        <th key={`${grp}-${mo}`} className="border border-slate-300 px-2 py-1 text-right">
                          {mo}
                        </th>
                      ))
                    )}
                  </tr>
                </thead>
                <tbody>
                  <tr className="bg-sky-50/40 font-medium">
                    <td className="border border-slate-300 px-2 py-1">Head Count</td>
                    {data.groups.map((grp) =>
                      data.months.map((mo) => (
                        <td key={`hc-${grp}-${mo}`} className="border border-slate-300 px-2 py-1 text-right">
                          {data.matrix[grp]?.[mo]?.headCount ?? 0}
                        </td>
                      ))
                    )}
                  </tr>
                  {data.payrollItems.map((item) => (
                    <tr key={item}>
                      <td className="border border-slate-300 px-2 py-1 font-medium">{item}</td>
                      {data.groups.map((grp) =>
                        data.months.map((mo) => (
                          <td key={`${item}-${grp}-${mo}`} className="border border-slate-300 px-2 py-1 text-right">
                            {fmt(data.matrix[grp]?.[mo]?.items?.[item] ?? 0)}
                          </td>
                        ))
                      )}
                    </tr>
                  ))}
                  {!data.doNotShowTotal && (
                    <tr className="bg-slate-100 font-bold">
                      <td className="border border-slate-300 px-2 py-1">Total</td>
                      {data.groups.map((grp) =>
                        data.months.map((mo) => {
                          const sum = data.payrollItems.reduce(
                            (acc, it) => acc + (data.matrix[grp]?.[mo]?.items?.[it] ?? 0),
                            0
                          );
                          return (
                            <td key={`tot-${grp}-${mo}`} className="border border-slate-300 px-2 py-1 text-right">
                              {fmt(sum)}
                            </td>
                          );
                        })
                      )}
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Side-by-Side Monthly Summary */}
              <table className="min-w-[260px] border-collapse border border-slate-300 text-xs shrink-0">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-300 px-2 py-1.5 text-left">Item</th>
                    {data.summaryMonths.map((mo) => (
                      <th key={`sum-${mo}`} className="border border-slate-300 px-2 py-1.5 text-right">
                        Total {mo}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.payrollItems.map((item) => (
                    <tr key={`sum-row-${item}`}>
                      <td className="border border-slate-300 px-2 py-1 font-medium">{item}</td>
                      {data.summaryMonths.map((mo) => (
                        <td key={`sum-cell-${item}-${mo}`} className="border border-slate-300 px-2 py-1 text-right">
                          {fmt(data.summaryTotals[item]?.[mo] ?? 0)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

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
