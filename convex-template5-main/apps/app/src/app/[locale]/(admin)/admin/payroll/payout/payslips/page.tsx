"use client";

import {
  generatePayslipPdfBytes,
  type PayslipPdfEmployeeData,
} from "@/lib/payslipPdfGenerator";
import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useAction, useMutation, useQuery } from "convex/react";
import { Download, Edit2, Loader2, Mail, MessageSquarePlus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PayrollHeader } from "../../payroll-header";

const TABS = [
  "Payslip",
  "Reimbursement Payslip",
  "Settlement Payslip",
  "Re-Settlement Payslip",
] as const;

type SelectionMode = "all" | "selected" | "multiple";
type OutputMode = "consolidated_pdf" | "multiple_zip";

function escapePdfText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function buildValidPdfBytes(lines: string[]): Uint8Array {
  const streamLines = [
    "BT",
    "/F1 11 Tf",
    "50 760 Td",
    "15 TL",
    ...lines.map((line, i) =>
      i === 0
        ? `(${escapePdfText(line)}) Tj`
        : `T* (${escapePdfText(line)}) Tj`,
    ),
    "ET",
  ];
  const streamContent = streamLines.join("\n");
  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return new TextEncoder().encode(pdf);
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i]!;
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZipBlob(files: { name: string; data: Uint8Array }[]): Blob {
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = new TextEncoder().encode(file.name);
    const crc = crc32(file.data);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, file.data.length, true);
    lv.setUint32(22, file.data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, file.data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, file.data.length, true);
    cv.setUint32(24, file.data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);
    centralParts.push(centralHeader);

    offset += localHeader.length + file.data.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, eocd] as BlobPart[], {
    type: "application/zip",
  });
}

export default function PayoutPayslipsPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;

  const [activeTab, setActiveTab] =
    useState<(typeof TABS)[number]>("Payslip");
  const [periodMonth, setPeriodMonth] = useState("2026-11");
  const [selectionMode, setSelectionMode] = useState<SelectionMode>("all");
  const [outputMode, setOutputMode] = useState<OutputMode>("consolidated_pdf");

  // 4 GreytHR Filters
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [employeeFilterId, setEmployeeFilterId] = useState("All");
  const [employeeStatusFilter, setEmployeeStatusFilter] = useState("All");

  const [selectedIds, setSelectedIds] = useState<Id<"employees">[]>([]);

  // Modals
  const [remarksOpen, setRemarksOpen] = useState(false);
  const [remarksText, setRemarksText] = useState("");
  const [editEmp, setEditEmp] = useState<any | null>(null);
  const [editReleased, setEditReleased] = useState(true);
  const [editRemarks, setEditRemarks] = useState("");
  const [saving, setSaving] = useState(false);

  const employees = useQuery(
    api.payrollPayouts.listPayslipMailerEmployees,
    workspaceId ? { workspaceId, periodMonth } : "skip",
  );
  const saveRemarks = useMutation(api.payrollPayouts.savePayslipRemarks);
  const updateRelease = useMutation(
    api.payrollPayouts.updatePayslipEmployeeRelease,
  );
  const sendRealEmails = useAction(api.payslipEmail.sendRealPayslipEmails);
  const sendEmails = useMutation(api.payrollPayouts.sendPayslipEmailsSandbox);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (remarksOpen) setRemarksOpen(false);
        if (editEmp) setEditEmp(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [remarksOpen, editEmp]);

  const filteredEmployees = (employees ?? []).filter((emp) => {
    if (categoryFilter !== "All" && emp.department !== categoryFilter) {
      return false;
    }
    if (statusFilter === "Released" && !emp.payslipReleased) return false;
    if (statusFilter === "Unreleased" && emp.payslipReleased) return false;
    if (employeeFilterId !== "All" && emp._id !== employeeFilterId) return false;
    if (
      employeeStatusFilter !== "All" &&
      emp.status.toLowerCase() !== employeeStatusFilter.toLowerCase()
    ) {
      return false;
    }
    return true;
  });

  const targetEmployees =
    selectionMode === "all"
      ? filteredEmployees
      : filteredEmployees.filter((e) => selectedIds.includes(e._id));

  const toPdfData = (
    emp: (typeof filteredEmployees)[number],
  ): PayslipPdfEmployeeData => {
    const [yr, mo] = periodMonth.split("-");
    const monthNames = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const periodLabel = `${monthNames[Math.max(0, Number(mo) - 1)] ?? "Nov"} ${yr ?? "2026"}`;
    const earnings: { label: string; master: number; amount: number }[] = [];
    if (emp.basic > 0) earnings.push({ label: "BASIC", master: emp.basic, amount: emp.basic });
    if (emp.hra > 0) earnings.push({ label: "HRA", master: emp.hra, amount: emp.hra });
    if (emp.specialAllowance > 0) {
      earnings.push({
        label: "SPECIAL ALLOWANCE",
        master: emp.specialAllowance,
        amount: emp.specialAllowance,
      });
    }
    if (earnings.length === 0 && emp.grossSalary > 0) {
      earnings.push({
        label: "GROSS EARNINGS",
        master: emp.grossSalary,
        amount: emp.grossSalary,
      });
    }
    const deductions: { label: string; amount: number }[] = [];
    if (emp.pfDeduction > 0) deductions.push({ label: "PF", amount: emp.pfDeduction });
    if (emp.ptDeduction > 0) deductions.push({ label: "PROF TAX", amount: emp.ptDeduction });
    if (emp.tdsDeduction > 0) deductions.push({ label: "TDS", amount: emp.tdsDeduction });
    if (deductions.length === 0 && emp.totalDeductions > 0) {
      deductions.push({ label: "TOTAL DEDUCTIONS", amount: emp.totalDeductions });
    }
    return {
      companyName: "IndiaPay Enterprise Private Limited",
      companyAddress:
        "2ND AND 3RD FLOOR, HSR LAYOUT, BENGALURU, KARNATAKA 560102",
      periodLabel,
      name: `${emp.firstName} ${emp.lastName}`,
      designation: emp.designation,
      department: emp.department,
      location: emp.location,
      effectiveWorkDays: emp.effectiveWorkDays,
      lopDays: emp.lopDays,
      employeeNo: emp.employeeIdNumber,
      bankName: emp.bankName,
      bankAccountNo: emp.bankAccountNo,
      panNumber: emp.panNumber,
      pfNo: emp.pfNo,
      pfUan: emp.pfUan,
      earnings,
      deductions,
      totalEarnings: emp.grossSalary,
      totalDeductions: emp.totalDeductions,
      netPay: emp.netSalary,
    };
  };

  const handleDownload = () => {
    if (targetEmployees.length === 0) {
      toast.error("Please select at least one employee.");
      return;
    }
    if (outputMode === "multiple_zip") {
      const zipFiles = targetEmployees.map((emp) => ({
        name: `${emp.employeeIdNumber}_${emp.firstName}_${emp.lastName}_${periodMonth}.pdf`.replace(
          /\s+/g,
          "_",
        ),
        data: generatePayslipPdfBytes([toPdfData(emp)]),
      }));
      const zipBlob = buildZipBlob(zipFiles);
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `IndiaPay_${activeTab.replace(/\s+/g, "_")}_${periodMonth}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${targetEmployees.length} payslip(s) as ZIP.`);
      return;
    }

    const pdfBytes = generatePayslipPdfBytes(targetEmployees.map(toPdfData));
    const pdfBlob = new Blob([pdfBytes as BlobPart], { type: "application/pdf" });
    const url = URL.createObjectURL(pdfBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `IndiaPay_${activeTab.replace(/\s+/g, "_")}_${periodMonth}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${activeTab} PDF (${periodMonth}).`);
  };

  const handleSaveRemarks = async () => {
    if (!workspaceId) return;
    if (!remarksText.trim()) {
      toast.error("Please enter remarks.");
      return;
    }
    const ids = targetEmployees.map((e) => e._id);
    if (ids.length === 0) {
      toast.error("Please select at least one employee.");
      return;
    }
    setSaving(true);
    try {
      await saveRemarks({
        workspaceId,
        periodMonth,
        employeeIds: ids,
        remarks: remarksText.trim(),
      });
      toast.success(`Saved remarks for ${ids.length} employee(s).`);
      setRemarksOpen(false);
      setRemarksText("");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save remarks");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!workspaceId || !editEmp) return;
    setSaving(true);
    try {
      await updateRelease({
        workspaceId,
        periodMonth,
        employeeId: editEmp._id,
        payslipReleased: editReleased,
        remarks: editRemarks.trim(),
      });
      toast.success("Updated payslip record.");
      setEditEmp(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update record");
    } finally {
      setSaving(false);
    }
  };

  const handleSendEmail = async () => {
    if (!workspaceId) return;
    if (targetEmployees.length === 0) {
      toast.error("Please select at least one employee.");
      return;
    }
    setSaving(true);
    try {
      const recipients = targetEmployees.map((emp) => {
        const pdfData = toPdfData(emp);
        const bytes = generatePayslipPdfBytes([pdfData]);
        let binary = "";
        for (let i = 0; i < bytes.length; i++) {
          binary += String.fromCharCode(bytes[i]!);
        }
        return {
          employeeId: emp._id,
          name: `${emp.firstName} ${emp.lastName}`,
          email: emp.email,
          filename: `${emp.firstName}_${emp.lastName}_Payslip_${periodMonth}.pdf`.replace(
            /\s+/g,
            "_",
          ),
          pdfBase64: btoa(binary),
        };
      });

      const results = await sendRealEmails({
        workspaceId,
        periodMonth,
        periodLabel: toPdfData(targetEmployees[0]!).periodLabel,
        companyName: "IndiaPay Enterprise Private Limited",
        recipients,
      });

      const accepted = results.filter(
        (r) => r.status === "accepted_by_provider",
      ).length;
      const failed = results.filter((r) => r.status === "failed").length;
      if (accepted > 0) {
        await sendEmails({
          workspaceId,
          periodMonth,
          employeeIds: targetEmployees.map((e) => e._id),
        });
      }
      if (failed > 0) {
        toast.error(
          `Email delivery: ${accepted} accepted, ${failed} failed.`,
        );
      } else {
        toast.success(`Email accepted by provider for ${accepted} employee(s).`);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to send email");
    } finally {
      setSaving(false);
    }
  };

  const departments = Array.from(
    new Set((employees ?? []).map((e) => e.department).filter(Boolean)),
  );

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <PayrollHeader currentTab="payout" currentSubTitle="Payslips" />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        {/* Top Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-1">
          <div className="flex flex-wrap gap-6">
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setActiveTab(t)}
                className={`pb-2.5 text-xs font-semibold border-b-2 cursor-pointer ${
                  activeTab === t
                    ? "border-[#3557CA] text-[#3557CA]"
                    : "border-transparent text-slate-500"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="pb-2 flex items-center gap-2 text-xs">
            <span className="text-slate-500">Period:</span>
            <input
              type="month"
              value={periodMonth}
              onChange={(e) => setPeriodMonth(e.target.value)}
              className="rounded border border-slate-300 bg-white px-2 py-1 text-xs outline-none"
            />
          </div>
        </div>

        {/* Employee Selection Radio Group */}
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-6 text-xs">
              {(
                [
                  { id: "all", label: "All Employees" },
                  { id: "selected", label: "Selected Employees" },
                  { id: "multiple", label: "Multiple Payslips" },
                ] as const
              ).map((mode) => (
                <label
                  key={mode.id}
                  className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-700"
                >
                  <input
                    type="radio"
                    name="selectionMode"
                    checked={selectionMode === mode.id}
                    onChange={() => setSelectionMode(mode.id)}
                  />
                  <span>{mode.label}</span>
                </label>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setRemarksText("");
                setRemarksOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              <span>Add Remarks</span>
            </button>
          </div>

          {/* 4 GreytHR Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-2 border-t border-slate-100">
            <div>
              <label className="block text-slate-500 mb-1">Category</label>
              <select
                aria-label="Category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 outline-none"
              >
                <option value="All">All</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Status</label>
              <select
                aria-label="Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 outline-none"
              >
                <option value="All">All</option>
                <option value="Released">Released</option>
                <option value="Unreleased">Unreleased</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Employee</label>
              <select
                aria-label="Employee"
                value={employeeFilterId}
                onChange={(e) => setEmployeeFilterId(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 outline-none"
              >
                <option value="All">All</option>
                {(employees ?? []).map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.firstName} {emp.lastName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-500 mb-1">
                Employee Filter
              </label>
              <select
                aria-label="Employee Filter"
                value={employeeStatusFilter}
                onChange={(e) => setEmployeeStatusFilter(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 outline-none"
              >
                <option value="All">All</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-3 py-2.5 w-8">
                  <input
                    type="checkbox"
                    aria-label="Select All"
                    checked={
                      filteredEmployees.length > 0 &&
                      selectedIds.length === filteredEmployees.length
                    }
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedIds(filteredEmployees.map((emp) => emp._id));
                      } else {
                        setSelectedIds([]);
                      }
                    }}
                  />
                </th>
                <th className="px-3 py-2.5 font-semibold">Employee No</th>
                <th className="px-3 py-2.5 font-semibold">Employee Name</th>
                <th className="px-3 py-2.5 font-semibold">Department</th>
                <th className="px-3 py-2.5 font-semibold">Payslip Released</th>
                <th className="px-3 py-2.5 font-semibold">Remarks</th>
                <th className="px-3 py-2.5 font-semibold">Email Status</th>
                <th className="px-3 py-2.5 font-semibold text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees === undefined ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center">
                    <Loader2 className="h-5 w-5 animate-spin text-blue-600 mx-auto" />
                  </td>
                </tr>
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400">
                    No employees found.
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp) => (
                  <tr key={emp._id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(emp._id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            if (selectionMode === "all") {
                              setSelectionMode("selected");
                            }
                            setSelectedIds((prev) =>
                              prev.includes(emp._id) ? prev : [...prev, emp._id],
                            );
                          } else {
                            setSelectedIds((prev) =>
                              prev.filter((id) => id !== emp._id),
                            );
                          }
                        }}
                      />
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {emp.employeeIdNumber}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-slate-800">
                      {emp.firstName} {emp.lastName}
                    </td>
                    <td className="px-3 py-2.5 text-slate-500">
                      {emp.department}
                    </td>
                    <td className="px-3 py-2.5">
                      {emp.payslipReleased ? "Yes" : "No"}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {emp.remarks || "—"}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {emp.emailStatus === "sent_sandbox"
                        ? "Sent (Sandbox)"
                        : "Not Sent"}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        aria-label={`Edit ${emp.firstName}`}
                        onClick={() => {
                          setEditEmp(emp);
                          setEditReleased(emp.payslipReleased);
                          setEditRemarks(emp.remarks || "");
                        }}
                        className="text-sky-600 hover:text-sky-800 cursor-pointer"
                      >
                        <Edit2 className="h-3.5 w-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Bottom PDF/ZIP Controls & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#E2E8F0] bg-white p-4 text-xs">
          <div className="flex flex-wrap items-center gap-6">
            <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-700">
              <input
                type="radio"
                name="outputMode"
                checked={outputMode === "consolidated_pdf"}
                onChange={() => setOutputMode("consolidated_pdf")}
              />
              <span>Consolidated Payslip as PDF</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-700">
              <input
                type="radio"
                name="outputMode"
                checked={outputMode === "multiple_zip"}
                onChange={() => setOutputMode("multiple_zip")}
              />
              <span>Multiple Payslips as ZIP</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Download As PDF
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSendEmail}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50 cursor-pointer"
            >
              <Mail className="h-3.5 w-3.5" /> Send Email
            </button>
          </div>
        </div>
      </div>

      {/* Add Remarks Modal */}
      {remarksOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Add Remarks</h3>
              <button
                type="button"
                onClick={() => setRemarksOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <textarea
              rows={3}
              placeholder="Enter payslip remarks..."
              value={remarksText}
              onChange={(e) => setRemarksText(e.target.value)}
              className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-sky-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRemarksOpen(false)}
                className="rounded border border-slate-300 px-4 py-1.5 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveRemarks}
                className="rounded bg-[#3557CA] px-4 py-1.5 font-semibold text-white hover:bg-[#2a46a8] cursor-pointer"
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Row-Level Edit Modal */}
      {editEmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Edit Payslip: {editEmp.firstName} {editEmp.lastName}
              </h3>
              <button
                type="button"
                onClick={() => setEditEmp(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
              <input
                type="checkbox"
                checked={editReleased}
                onChange={(e) => setEditReleased(e.target.checked)}
              />
              <span>Payslip Released</span>
            </label>
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Remarks
              </label>
              <textarea
                rows={2}
                value={editRemarks}
                onChange={(e) => setEditRemarks(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-sky-500"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditEmp(null)}
                className="rounded border border-slate-300 px-4 py-1.5 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveEdit}
                className="rounded bg-[#3557CA] px-4 py-1.5 font-semibold text-white hover:bg-[#2a46a8] cursor-pointer"
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
