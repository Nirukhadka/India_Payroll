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
const CATEGORY_OPTIONS = ["Division", "Cost Center", "Grade", "Designation", "Location", "Department"];

export default function SalaryRegisterPage() {
  const workspaces = useQuery(api.workspaces.listWorkspaces);
  const workspaceId = workspaces?.[0]?._id as Id<"workspaces"> | undefined;

  const [fromPayroll, setFromPayroll] = useState("2026-12");
  const [toPayroll, setToPayroll] = useState("2026-12");
  const [selectedItems, setSelectedItems] = useState<string[]>(["BASIC", "HRA", "GROSS", "NET PAY"]);
  const [itemSearch, setItemSearch] = useState("");
  const [employeeScope, setEmployeeScope] = useState<"all" | "selected">("all");
  const [showOptions, setShowOptions] = useState(false);
  const [category1, setCategory1] = useState("Division");
  const [category2, setCategory2] = useState("Division");
  const [showLeavingDate, setShowLeavingDate] = useState(false);
  const [showSettlementDate, setShowSettlementDate] = useState(false);
  const [showHasLeft, setShowHasLeft] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const availableItems = useMemo(
    () =>
      ALL_PAYROLL_ITEMS.filter(
        (it) => !selectedItems.includes(it) && it.toLowerCase().includes(itemSearch.toLowerCase())
      ),
    [selectedItems, itemSearch]
  );

  const data = useQuery(
    api.reports.getSalaryRegister,
    submitted && workspaceId && fromPayroll && selectedItems.length > 0
      ? {
          workspaceId,
          fromPayroll,
          toPayroll: toPayroll || fromPayroll,
          payrollItems: selectedItems,
          category1,
          category2,
          showLeavingDate,
          showSettlementDate,
          showHasLeft,
        }
      : "skip"
  );

  const handleGenerate = () => {
    if (!fromPayroll) return toast.error("Please select From Payroll");
    if (selectedItems.length === 0) return toast.error("Please Select Payroll Item");
    setSubmitted(true);
  };

  const handleDownloadExcel = async () => {
    if (!data) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Salary Register");
    ws.addRow([data.companyName]);
    ws.addRow([`Salary Register (${data.fromPayroll} to ${data.toPayroll})`]);
    ws.addRow([]);

    const headers = ["Sl No", "Employee No", "Employee Name", "Date of Joining", data.category1];
    if (data.category2 !== data.category1) headers.push(data.category2);
    if (showLeavingDate) headers.push("Leaving Date");
    if (showSettlementDate) headers.push("Settlement Date");
    if (showHasLeft) headers.push("Has Left Organisation");
    for (const it of data.payrollItems) headers.push(it);
    ws.addRow(headers);

    for (const r of data.rows) {
      const row: (string | number)[] = [r.slNo, r.empNo, r.name, r.doj, r.cat1];
      if (data.category2 !== data.category1) row.push(r.cat2);
      if (showLeavingDate) row.push(r.leavingDate);
      if (showSettlementDate) row.push(r.settlementDate);
      if (showHasLeft) row.push(r.hasLeft);
      for (const it of data.payrollItems) row.push(r.values[it] ?? 0);
      ws.addRow(row);
    }

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Salary Register.xlsx";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded Salary Register.xlsx");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-xs text-slate-800">
      <ReportsHeader />
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-bold text-slate-900">Salary Register</h1>
            <button
              type="button"
              onClick={() => setShowOptions((v) => !v)}
              className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              Options
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
              <label className="block font-medium text-slate-600 mb-1">To Payroll</label>
              <input
                type="month"
                value={toPayroll}
                onChange={(e) => setToPayroll(e.target.value)}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5"
              />
            </div>
          </div>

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

          <div className="flex items-center gap-6">
            <label className="flex items-center gap-1.5">
              <input
                type="radio"
                checked={employeeScope === "all"}
                onChange={() => setEmployeeScope("all")}
              />
              All Employees
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="radio"
                checked={employeeScope === "selected"}
                onChange={() => setEmployeeScope("selected")}
              />
              Selected Employees
            </label>
          </div>

          {showOptions && (
            <div className="rounded border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block font-medium text-slate-600 mb-1">Employee Category 1</label>
                  <select
                    value={category1}
                    onChange={(e) => setCategory1(e.target.value)}
                    className="w-full rounded border border-slate-300 px-2 py-1 bg-white"
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-600 mb-1">Employee Category 2</label>
                  <select
                    value={category2}
                    onChange={(e) => setCategory2(e.target.value)}
                    className="w-full rounded border border-slate-300 px-2 py-1 bg-white"
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-600 mb-1">Report Output Type</label>
                  <select disabled value="Excels (.xlsx)" className="w-full rounded border border-slate-300 px-2 py-1 bg-slate-100">
                    <option value="Excels (.xlsx)">Excels (.xlsx)</option>
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={showLeavingDate} onChange={(e) => setShowLeavingDate(e.target.checked)} />
                  Show Leaving date
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={showSettlementDate} onChange={(e) => setShowSettlementDate(e.target.checked)} />
                  Show Settlement date
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={showHasLeft} onChange={(e) => setShowHasLeft(e.target.checked)} />
                  Show Has Left Organisation
                </label>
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
              <button
                type="button"
                onClick={handleDownloadExcel}
                className="rounded border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50"
              >
                Download Excel (.xlsx)
              </button>
            )}
          </div>
        </div>

        {data && (
          <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs text-slate-700">
            Ready: <strong>{data.rows.length}</strong> employee rows prepared for <strong>Salary Register.xlsx</strong>. Click <strong>Download Excel (.xlsx)</strong> to download.
          </div>
        )}
      </div>
    </div>
  );
}
