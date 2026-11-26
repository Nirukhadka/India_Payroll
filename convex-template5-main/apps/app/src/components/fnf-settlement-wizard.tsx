"use client";

import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

export interface WizardEmployeeOption {
  _id: Id<"employees">;
  firstName: string;
  lastName: string;
  employeeIdNumber?: string;
  department?: string;
  designation?: string;
  joiningDate?: string;
  status: "active" | "inactive";
  separationMode?: string;
  resignationSubmittedDate?: string;
  leavingDate?: string;
  leavingReason?: string;
  noticeServed?: boolean;
  hasLeftOrganization?: boolean;
}

export interface EditingSettlement {
  _id: Id<"fnfSettlements">;
  employeeId: Id<"employees">;
  leavingDate: string;
  settlementDate?: string;
  resignationSubmittedDate?: string;
  separationMode?: string;
  reasonForLeaving: string;
  noticeRequired?: boolean;
  contractualNoticeDays?: number;
  noticeDaysServed?: number;
  noticeWaived?: boolean;
  noticePeriodShortfallDays: number;
  employerNoticeCompensation?: number;
  lastDrawnBasicSalary: number;
  payableDays?: number;
  earnedLeaveDaysBalance: number;
  bonusOrExGratia: number;
  otherPayableAmount?: number;
  otherDeductions: number;
  outstandingLoanRecovery: number;
  remarks?: string;
}

interface Props {
  workspaceId: Id<"workspaces">;
  employees: WizardEmployeeOption[];
  activeSettlementEmployeeIds: Set<string>;
  editingSettlement?: EditingSettlement | null;
  onClose: () => void;
  onSuccess: () => void;
}

const STEPS = [
  { id: 1, label: "Employee" },
  { id: 2, label: "Resignation Details" },
  { id: 3, label: "Notice Pay" },
  { id: 4, label: "Workdays" },
  { id: 5, label: "Leave Encashment" },
  { id: 6, label: "Summary & Remarks" },
] as const;

const fmtInr = (val: number) => `₹${Math.round(val).toLocaleString("en-IN")}`;

export function FnfSettlementWizard({
  workspaceId,
  employees,
  activeSettlementEmployeeIds,
  editingSettlement,
  onClose,
  onSuccess,
}: Props) {
  const isEditing = Boolean(editingSettlement);
  const [step, setStep] = useState<number>(isEditing ? 2 : 1);
  const [empSearch, setEmpSearch] = useState("");
  const [selectedEmpId, setSelectedEmpId] = useState<Id<"employees"> | "">(
    editingSettlement?.employeeId ?? "",
  );

  // Step 2: Resignation Details
  const [resignationSubmittedDate, setResignationSubmittedDate] = useState(
    editingSettlement?.resignationSubmittedDate ?? "",
  );
  const [leavingDate, setLeavingDate] = useState(
    editingSettlement?.leavingDate ?? new Date().toISOString().slice(0, 10),
  );
  const [settlementDate, setSettlementDate] = useState(
    editingSettlement?.settlementDate ?? new Date().toISOString().slice(0, 10),
  );
  const [separationMode, setSeparationMode] = useState(
    editingSettlement?.separationMode ?? "resigned",
  );
  const [reasonForLeaving, setReasonForLeaving] = useState(
    editingSettlement?.reasonForLeaving ?? "Resignation",
  );

  // Step 3: Notice Pay
  const [noticeRequired, setNoticeRequired] = useState(
    editingSettlement?.noticeRequired ?? true,
  );
  const [contractualNoticeDays, setContractualNoticeDays] = useState<string>(
    editingSettlement?.contractualNoticeDays !== undefined
      ? String(editingSettlement.contractualNoticeDays)
      : "",
  );
  const [noticeDaysServed, setNoticeDaysServed] = useState<string>(
    editingSettlement?.noticeDaysServed !== undefined
      ? String(editingSettlement.noticeDaysServed)
      : "",
  );
  const [noticeWaived, setNoticeWaived] = useState(
    editingSettlement?.noticeWaived ?? false,
  );
  const [employerNoticeDays, setEmployerNoticeDays] = useState<string>("0");

  // Step 4: Workdays
  const [payableDaysOverride, setPayableDaysOverride] = useState<string>(
    editingSettlement?.payableDays !== undefined
      ? String(editingSettlement.payableDays)
      : "",
  );

  // Step 5: Leave Encashment
  const [encashLeaveDays, setEncashLeaveDays] = useState<string>(
    editingSettlement?.earnedLeaveDaysBalance !== undefined
      ? String(editingSettlement.earnedLeaveDaysBalance)
      : "",
  );

  // Step 6: Adjustments & Remarks
  const [bonusOrExGratia, setBonusOrExGratia] = useState<string>(
    String(editingSettlement?.bonusOrExGratia ?? 0),
  );
  const [otherPayableAmount, setOtherPayableAmount] = useState<string>(
    String(editingSettlement?.otherPayableAmount ?? 0),
  );
  const [otherDeductions, setOtherDeductions] = useState<string>(
    String(editingSettlement?.otherDeductions ?? 0),
  );
  const [remarks, setRemarks] = useState(editingSettlement?.remarks ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedEmployee = useMemo(
    () => employees.find((e) => e._id === selectedEmpId),
    [employees, selectedEmpId],
  );

  // Prepopulate from selected employee's separation details
  useEffect(() => {
    if (isEditing || !selectedEmployee) return;
    if (selectedEmployee.resignationSubmittedDate) {
      setResignationSubmittedDate(selectedEmployee.resignationSubmittedDate);
    }
    if (selectedEmployee.leavingDate) {
      setLeavingDate(selectedEmployee.leavingDate);
      setSettlementDate(selectedEmployee.leavingDate);
    }
    if (selectedEmployee.separationMode) {
      setSeparationMode(selectedEmployee.separationMode);
    }
    if (selectedEmployee.leavingReason) {
      setReasonForLeaving(selectedEmployee.leavingReason);
    }
  }, [selectedEmployee, isEditing]);

  const parsedNum = (val: string): number | undefined => {
    if (val.trim() === "") return undefined;
    const n = Number(val);
    return Number.isNaN(n) ? undefined : n;
  };

  const preview = useQuery(
    api.fnfSettlement.previewFnfSettlement,
    selectedEmpId && /^\d{4}-\d{2}-\d{2}$/.test(leavingDate)
      ? {
          workspaceId,
          employeeId: selectedEmpId,
          leavingDate,
          settlementDate: settlementDate || leavingDate,
          resignationSubmittedDate: resignationSubmittedDate || undefined,
          separationMode,
          reasonForLeaving,
          noticeRequired,
          contractualNoticeDays: parsedNum(contractualNoticeDays),
          noticeDaysServed: parsedNum(noticeDaysServed),
          noticeWaived,
          employerNoticeDays: parsedNum(employerNoticeDays),
          payableDaysOverride: parsedNum(payableDaysOverride),
          encashLeaveDays: parsedNum(encashLeaveDays),
          bonusOrExGratia: parsedNum(bonusOrExGratia),
          otherPayableAmount: parsedNum(otherPayableAmount),
          otherDeductions: parsedNum(otherDeductions),
          remarks: remarks || undefined,
        }
      : "skip",
  );

  const createMutation = useMutation(api.fnfSettlement.calculateFnfSettlement);
  const updateMutation = useMutation(api.fnfSettlement.updateFnfSettlement);

  const filteredEmployees = useMemo(() => {
    const q = empSearch.trim().toLowerCase();
    return employees.filter((e) => {
      if (!q) return true;
      const full = `${e.firstName} ${e.lastName}`.toLowerCase();
      const code = (e.employeeIdNumber ?? "").toLowerCase();
      return full.includes(q) || code.includes(q);
    });
  }, [employees, empSearch]);

  const handleFinish = async () => {
    if (!selectedEmpId) {
      toast.error("Please select an employee.");
      return;
    }
    setIsSubmitting(true);
    try {
      const payload = {
        workspaceId,
        employeeId: selectedEmpId,
        leavingDate,
        settlementDate: settlementDate || leavingDate,
        resignationSubmittedDate: resignationSubmittedDate || undefined,
        separationMode,
        reasonForLeaving,
        noticeRequired,
        contractualNoticeDays: parsedNum(contractualNoticeDays),
        noticeDaysServed: parsedNum(noticeDaysServed),
        noticeWaived,
        employerNoticeDays: parsedNum(employerNoticeDays),
        payableDaysOverride: parsedNum(payableDaysOverride),
        encashLeaveDays: parsedNum(encashLeaveDays),
        bonusOrExGratia: parsedNum(bonusOrExGratia),
        otherPayableAmount: parsedNum(otherPayableAmount),
        otherDeductions: parsedNum(otherDeductions),
        remarks: remarks || undefined,
      };
      if (isEditing && editingSettlement) {
        await updateMutation({
          settlementId: editingSettlement._id,
          ...payload,
        });
        toast.success("Full & Final settlement updated.");
      } else {
        await createMutation(payload);
        toast.success("Full & Final settlement draft created.");
      }
      onSuccess();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to save F&F settlement.";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {isEditing
                ? "Edit Full & Final Settlement"
                : "Settle Employee — Full & Final Wizard"}
            </h2>
            <p className="text-xs text-slate-500">
              Step {step} of 6: {STEPS[step - 1]?.label}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close wizard"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 6-Step Stepper */}
        <div className="grid grid-cols-6 gap-1 border-b border-slate-200 bg-slate-50 px-6 py-3">
          {STEPS.map((s) => {
            const active = s.id === step;
            const done = s.id < step;
            return (
              <button
                key={s.id}
                type="button"
                disabled={s.id > 1 && !selectedEmpId}
                onClick={() => setStep(s.id)}
                className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs font-medium transition ${
                  active
                    ? "bg-blue-600 text-white shadow-sm"
                    : done
                      ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      : "text-slate-500 hover:bg-slate-100 disabled:opacity-50"
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    active
                      ? "bg-white text-blue-600"
                      : done
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {done ? <Check className="h-3 w-3" /> : s.id}
                </span>
                <span className="truncate">{s.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === 1 && (
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={empSearch}
                  onChange={(e) => setEmpSearch(e.target.value)}
                  placeholder="Search employee by name or employee ID..."
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
                {filteredEmployees.map((emp) => {
                  const hasActive =
                    !isEditing && activeSettlementEmployeeIds.has(emp._id);
                  const selected = emp._id === selectedEmpId;
                  return (
                    <button
                      key={emp._id}
                      type="button"
                      disabled={hasActive}
                      onClick={() => setSelectedEmpId(emp._id)}
                      className={`flex w-full items-center justify-between px-4 py-3 text-left transition ${
                        selected
                          ? "bg-blue-50 ring-1 ring-inset ring-blue-500"
                          : "hover:bg-slate-50"
                      } disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                      <div>
                        <div className="text-sm font-medium text-slate-900">
                          {emp.firstName} {emp.lastName}{" "}
                          <span className="text-xs font-normal text-slate-500">
                            ({emp.employeeIdNumber ?? emp._id.slice(-6)})
                          </span>
                        </div>
                        <div className="text-xs text-slate-500">
                          {emp.department ?? "General"} ·{" "}
                          {emp.designation ?? "Employee"} · Joined{" "}
                          {emp.joiningDate ?? "-"}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            emp.status === "active"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {emp.status}
                        </span>
                        {hasActive && (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                            Settlement Exists
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
                {filteredEmployees.length === 0 && (
                  <div className="p-6 text-center text-sm text-slate-500">
                    No matching employees found.
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Resignation Submitted On
                </label>
                <input
                  type="date"
                  value={resignationSubmittedDate}
                  onChange={(e) => setResignationSubmittedDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Last Working Day (Leaving Date){" "}
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={leavingDate}
                  onChange={(e) => setLeavingDate(e.target.value)}
                  className={`w-full rounded-lg border px-3 py-2 text-sm ${
                    !leavingDate.trim()
                      ? "border-rose-300 bg-rose-50/30"
                      : "border-slate-300"
                  }`}
                />
                {!leavingDate.trim() && (
                  <p className="mt-1 text-[11px] font-medium text-rose-500">
                    Last Working Day is required to compute workdays, leave
                    encashment, and settlement totals.
                  </p>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Settlement Date
                </label>
                <input
                  type="date"
                  value={settlementDate}
                  onChange={(e) => setSettlementDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Separation Mode
                </label>
                <select
                  value={separationMode}
                  onChange={(e) => setSeparationMode(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="resigned">Resigned</option>
                  <option value="terminated">Terminated</option>
                  <option value="absconding">Absconding</option>
                  <option value="retired">Retired</option>
                  <option value="contract_end">Contract End</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Leaving Reason
                </label>
                <input
                  type="text"
                  value={reasonForLeaving}
                  onChange={(e) => setReasonForLeaving(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  placeholder="e.g., Better Career Opportunity"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-6 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
                  <input
                    type="checkbox"
                    checked={noticeRequired}
                    onChange={(e) => setNoticeRequired(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  Notice Required
                </label>
                <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
                  <input
                    type="checkbox"
                    checked={noticeWaived}
                    onChange={(e) => setNoticeWaived(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  Waive Employee Notice Recovery
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Contractual Notice (Days)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={contractualNoticeDays}
                    placeholder={String(preview?.contractualNoticeDays ?? 60)}
                    onChange={(e) => setContractualNoticeDays(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Notice Days Served
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={noticeDaysServed}
                    placeholder={String(preview?.noticeDaysServed ?? 0)}
                    onChange={(e) => setNoticeDaysServed(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Employer-Paid Notice (Days)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={employerNoticeDays}
                    onChange={(e) => setEmployerNoticeDays(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {preview && (
                <div className="grid grid-cols-3 gap-4 rounded-lg border border-slate-200 p-4 text-sm">
                  <div>
                    <div className="text-xs text-slate-500">
                      Notice Shortfall
                    </div>
                    <div className="font-semibold text-slate-900">
                      {preview.noticePeriodShortfallDays} days
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">
                      Employee Notice Recovery
                    </div>
                    <div className="font-semibold text-rose-600">
                      {fmtInr(preview.noticePayDeduction)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">
                      Employer Notice Compensation
                    </div>
                    <div className="font-semibold text-emerald-600">
                      {fmtInr(preview.employerNoticeCompensation)}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              {preview ? (
                <>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    <div className="rounded-lg border border-slate-200 p-3">
                      <div className="text-xs text-slate-500">
                        Total Days in Period
                      </div>
                      <div className="text-lg font-semibold text-slate-900">
                        {preview.totalDaysInPeriod}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-3">
                      <div className="text-xs text-slate-500">
                        Days Employed
                      </div>
                      <div className="text-lg font-semibold text-slate-900">
                        {preview.daysEmployed}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-3">
                      <div className="text-xs text-slate-500">
                        Days Worked / Paid Leave
                      </div>
                      <div className="text-lg font-semibold text-slate-900">
                        {preview.daysWorked} / {preview.paidLeaveDays}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-3">
                      <div className="text-xs text-slate-500">
                        LOP / LWP Days
                      </div>
                      <div className="text-lg font-semibold text-amber-600">
                        {preview.lopDays}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-3">
                      <label className="mb-1 block text-xs text-slate-500">
                        Payable Days (Override)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={preview.totalDaysInPeriod}
                        value={payableDaysOverride}
                        placeholder={String(preview.payableDays)}
                        onChange={(e) => setPayableDaysOverride(e.target.value)}
                        className="w-full rounded border border-slate-300 px-2 py-1 text-sm"
                      />
                    </div>
                    <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                      <div className="text-xs text-blue-700">
                        Unpaid F&F Exit Salary
                      </div>
                      <div className="text-lg font-semibold text-blue-900">
                        {fmtInr(preview.exitMonthSalaryPayable)}
                      </div>
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                    Prorated Entitlement:{" "}
                    {fmtInr(preview.proratedGrossEntitlement)} · Regular Payroll
                    Already Paid:{" "}
                    {fmtInr(preview.regularPayrollAlreadyPaidGross)} · Remaining
                    F&F Payable: {fmtInr(preview.exitMonthSalaryPayable)}
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading
                  workdays...
                </div>
              )}
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              {preview ? (
                <>
                  <div
                    className={`rounded-lg border p-3 text-xs ${
                      preview.enableEncashment
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-amber-200 bg-amber-50 text-amber-800"
                    }`}
                  >
                    Workspace Leave Encashment Policy:{" "}
                    <strong>
                      {preview.enableEncashment ? "Enabled" : "Disabled"}
                    </strong>{" "}
                    (Leave Type: Earned Leave · Daily Rate:{" "}
                    {fmtInr(preview.dailyEncashmentRate)}/day)
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                    <div className="rounded-lg border border-slate-200 p-3">
                      <div className="text-xs text-slate-500">
                        Available Earned Balance
                      </div>
                      <div className="text-lg font-semibold">
                        {preview.availableEarnedBalance} days
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-3">
                      <div className="text-xs text-slate-500">
                        Eligible Encashable
                      </div>
                      <div className="text-lg font-semibold">
                        {preview.eligibleEncashableDays} days
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-3">
                      <label className="mb-1 block text-xs text-slate-500">
                        Days to Encash
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={preview.eligibleEncashableDays}
                        disabled={!preview.enableEncashment}
                        value={encashLeaveDays}
                        placeholder={String(preview.earnedLeaveDaysBalance)}
                        onChange={(e) => setEncashLeaveDays(e.target.value)}
                        className="w-full rounded border border-slate-300 px-2 py-1 text-sm disabled:bg-slate-100"
                      />
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                      <div className="text-xs text-emerald-700">
                        Encashment Amount
                      </div>
                      <div className="text-lg font-semibold text-emerald-900">
                        {fmtInr(preview.leaveEncashmentAmount)}
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading leave
                  encashment...
                </div>
              )}
            </div>
          )}

          {step === 6 && preview && (
            <div className="space-y-5">
              {preview.warnings.length > 0 && (
                <div className="space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  {preview.warnings.map((w) => (
                    <div key={w} className="flex items-center gap-2">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* EARNINGS */}
                <div className="rounded-lg border border-slate-200 p-4">
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-emerald-700">
                    Earnings
                  </h3>
                  <dl className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-slate-600">Unpaid Exit Salary</dt>
                      <dd className="font-medium">
                        {fmtInr(preview.exitMonthSalaryPayable)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-600">
                        Leave Encashment ({preview.earnedLeaveDaysBalance}d)
                      </dt>
                      <dd className="font-medium">
                        {fmtInr(preview.leaveEncashmentAmount)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-600">
                        Gratuity ({preview.serviceTenureYears} yrs)
                      </dt>
                      <dd className="font-medium">
                        {fmtInr(preview.gratuityAmount)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-600">
                        Approved Unpaid Incentives (
                        {preview.sourceIncentives.length})
                      </dt>
                      <dd className="font-medium">
                        {fmtInr(preview.approvedIncentivesAmount)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-600">
                        Approved Reimbursements (
                        {preview.sourceReimbursements.length})
                      </dt>
                      <dd className="font-medium">
                        {fmtInr(preview.reimbursementsPayable)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-600">
                        Employer Notice Compensation
                      </dt>
                      <dd className="font-medium">
                        {fmtInr(preview.employerNoticeCompensation)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-600">Bonus / Ex-Gratia</dt>
                      <input
                        type="number"
                        min={0}
                        value={bonusOrExGratia}
                        onChange={(e) => setBonusOrExGratia(e.target.value)}
                        className="w-28 rounded border border-slate-300 px-2 py-1 text-right text-sm"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-600">Other Payables</dt>
                      <input
                        type="number"
                        min={0}
                        value={otherPayableAmount}
                        onChange={(e) => setOtherPayableAmount(e.target.value)}
                        className="w-28 rounded border border-slate-300 px-2 py-1 text-right text-sm"
                      />
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-2 font-semibold text-slate-900">
                      <dt>Total Earnings</dt>
                      <dd>{fmtInr(preview.grossPayable)}</dd>
                    </div>
                  </dl>
                </div>

                {/* DEDUCTIONS */}
                <div className="rounded-lg border border-slate-200 p-4">
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-rose-700">
                    Deductions
                  </h3>
                  <dl className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-slate-600">
                        Notice Recovery ({preview.noticePeriodShortfallDays}d)
                      </dt>
                      <dd className="font-medium">
                        {fmtInr(preview.noticePayDeduction)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-600">
                        Outstanding Loans ({preview.sourceLoans.length})
                      </dt>
                      <dd className="font-medium">
                        {fmtInr(preview.outstandingLoanRecovery)}
                      </dd>
                    </div>
                    {preview.statutoryBreakdown.map((st) => (
                      <div key={st.name} className="flex justify-between">
                        <dt className="text-slate-600">{st.name}</dt>
                        <dd className="font-medium">{fmtInr(st.amount)}</dd>
                      </div>
                    ))}
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-600">Other Deductions</dt>
                      <input
                        type="number"
                        min={0}
                        value={otherDeductions}
                        onChange={(e) => setOtherDeductions(e.target.value)}
                        className="w-28 rounded border border-slate-300 px-2 py-1 text-right text-sm"
                      />
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-2 font-semibold text-slate-900">
                      <dt>Total Deductions</dt>
                      <dd>{fmtInr(preview.totalDeductions)}</dd>
                    </div>
                  </dl>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg bg-slate-900 px-5 py-3 text-white">
                <span className="text-sm font-medium">
                  Net Full & Final Settlement Payable
                </span>
                <span className="text-xl font-bold">
                  {fmtInr(preview.netSettlementPayable)}
                </span>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Internal Remarks
                </label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  placeholder="Optional HR / Payroll notes..."
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            type="button"
            disabled={step === 1 || (isEditing && step === 2)}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            {step < 6 ? (
              <button
                type="button"
                disabled={
                  (step === 1 && !selectedEmpId) ||
                  (step === 2 && !leavingDate.trim())
                }
                onClick={() => setStep((s) => Math.min(6, s + 1))}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-40"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={isSubmitting || !preview}
                onClick={handleFinish}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isEditing ? "Save Changes" : "Finish & Save Draft"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
