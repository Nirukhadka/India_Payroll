"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  Lock,
  Pencil,
  Sparkles,
  Trash2,
  Unlock,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PayrollHeader } from "./payroll-header";

interface MonthItem {
  label: string;
  year: string;
  locked: boolean;
  isNew?: boolean;
  current?: boolean;
}

export default function PayrollOverviewPage() {
  const { current, workspaces } = useWorkspace();
  const effectiveWorkspaceId = current ?? workspaces[0]?._id;

  // Convex data query
  const employees = useQuery(
    api.employees.list,
    effectiveWorkspaceId ? { workspaceId: effectiveWorkspaceId } : "skip",
  );

  const [helpOpen, setHelpOpen] = useState(true);
  const [fyStartYear, setFyStartYear] = useState(2026);
  const [activeMonth, setActiveMonth] = useState("Nov");
  const [activeYear, setActiveYear] = useState("2026");
  const [selectedDepartment, setSelectedDepartment] = useState("All");
  const [activityOpen, setActivityOpen] = useState(false);
  const [cutoffModalOpen, setCutoffModalOpen] = useState(false);
  const [cutoffStart, setCutoffStart] = useState("");
  const [cutoffEnd, setCutoffEnd] = useState("");
  const [cutoffError, setCutoffError] = useState<string | null>(null);
  const [savingCutoff, setSavingCutoff] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("indiapay_payroll_period");
      if (saved) {
        const parsed = JSON.parse(saved) as {
          month?: string;
          year?: string;
          fyStartYear?: number;
        };
        if (parsed.month) setActiveMonth(parsed.month);
        if (parsed.year) setActiveYear(parsed.year);
        if (parsed.fyStartYear) setFyStartYear(parsed.fyStartYear);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persistPeriod = (month: string, year: string, fy: number) => {
    try {
      localStorage.setItem(
        "indiapay_payroll_period",
        JSON.stringify({ month, year, fyStartYear: fy }),
      );
    } catch {
      // ignore storage errors
    }
  };

  // Map month label to 2-digit month
  const MONTH_TO_NUM: Record<string, string> = {
    Jan: "01",
    Feb: "02",
    Mar: "03",
    Apr: "04",
    May: "05",
    Jun: "06",
    Jul: "07",
    Aug: "08",
    Sep: "09",
    Oct: "10",
    Nov: "11",
    Dec: "12",
  };

  // Active month period format derived dynamically from selected month & year (e.g., "2026-11")
  const periodMonth = `${activeYear}-${MONTH_TO_NUM[activeMonth] ?? "11"}`;

  // Real Convex query for active-workspace payroll overview (Net Pay, Gross, Deductions, Lifecycle stats)
  const overview = useQuery(
    api.payrollLifecycle.getPayrollOverview,
    effectiveWorkspaceId
      ? { workspaceId: effectiveWorkspaceId, periodMonth }
      : "skip",
  );

  // Real Convex query for persistent payroll controls
  const controls = useQuery(
    api.payrollLifecycle.getPayrollControls,
    effectiveWorkspaceId
      ? { workspaceId: effectiveWorkspaceId, periodMonth }
      : "skip",
  );

  // Real Convex query for operational exceptions & payout pending
  const exceptions = useQuery(
    api.payrollLifecycle.getPayrollOperationalExceptions,
    effectiveWorkspaceId
      ? { workspaceId: effectiveWorkspaceId, periodMonth }
      : "skip",
  );

  const updateControl = useMutation(api.payrollLifecycle.updatePayrollControl);
  const savedCutoff = useQuery(
    api.payrollLifecycle.getPayrollCutoff,
    effectiveWorkspaceId
      ? { workspaceId: effectiveWorkspaceId, periodMonth }
      : "skip",
  );
  const updateCutoff = useMutation(api.payrollLifecycle.updatePayrollCutoff);
  const activityLogs = useQuery(
    api.payrollLifecycle.getPayrollActivityLogs,
    effectiveWorkspaceId && activityOpen
      ? { workspaceId: effectiveWorkspaceId }
      : "skip",
  );

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const payrollInputsLocked = controls?.payrollInputsLocked ?? true;
  const employeeViewReleased = controls?.employeeViewReleased ?? true;
  const itStatementReleased = controls?.itStatementReleased ?? true;
  const payrollLocked = controls?.payrollLocked ?? true;

  const handleToggle = async (
    field:
      | "payrollInputsLocked"
      | "employeeViewReleased"
      | "itStatementReleased"
      | "payrollLocked",
    val: boolean,
    label: string,
  ) => {
    if (!effectiveWorkspaceId) return;
    try {
      await updateControl({
        workspaceId: effectiveWorkspaceId,
        periodMonth,
        field,
        value: val,
      });
      showToast(label);
    } catch (err: unknown) {
      showToast((err as Error)?.message || "Failed to update control");
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // 12-month timeline generated dynamically for the selected Financial Year (Apr..Mar)
  const FY_MONTHS = [
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
    "Jan",
    "Feb",
    "Mar",
  ];
  const months: MonthItem[] = FY_MONTHS.map((label, idx) => {
    const yr = idx < 9 ? String(fyStartYear) : String(fyStartYear + 1);
    return {
      label,
      year: yr,
      locked: fyStartYear < 2026 || (fyStartYear === 2026 && idx < 7),
      current: fyStartYear === 2026 && label === "Nov",
      isNew: fyStartYear === 2026 && label === "Dec",
    };
  });

  const filteredEmployees = (employees ?? []).filter((emp: any) => {
    if (selectedDepartment === "All") return true;
    const dept = (emp.department ?? "").toLowerCase();
    if (selectedDepartment === "HR") {
      return dept === "hr" || dept === "human resources";
    }
    return dept === selectedDepartment.toLowerCase();
  });

  const totalEmployeesCount =
    selectedDepartment === "All"
      ? (overview?.totalEmployees ?? employees?.length ?? 0)
      : filteredEmployees.length;
  const netPayAmount = overview?.netPay ?? 0;
  const grossPayAmount = overview?.grossPay ?? 0;
  const deductionsAmount = overview?.deductions ?? 0;
  const workDaysCount = overview?.workDays ?? 30;
  const additionsCount = overview?.additionsCount ?? 0;
  const settlementsCount = overview?.settlementsCount ?? 0;
  const exclusionsCount = overview?.exclusionsCount ?? 0;
  const separationsCount = overview?.separationsCount ?? 0;
  const deltaVsPrev = overview?.deltaCount ?? 0;
  const hasPayrollRun = overview?.hasRun ?? false;

  // Format INR currency values
  const formatINR = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
    }).format(val);
  };

  // Compute donut chart stroke percentages dynamically based on real gross and net pay
  const grossDash =
    grossPayAmount > 0
      ? Math.round(((grossPayAmount - deductionsAmount) / grossPayAmount) * 100)
      : 0;
  const dedDash = grossPayAmount > 0 ? 100 - grossDash : 0;

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F7F7F7] text-[#394657] font-sans antialiased text-[14px]">
      {/* ── Level 1 & 2 Header with Full 8-Category Flyouts ── */}
      <PayrollHeader
        currentTab="overview"
        selectedMonth={`${activeMonth}'${activeYear.slice(-2)}`}
        monthOptions={months.map((m) => ({
          label: `${m.label}'${m.year.slice(-2)}`,
          value: `${m.label}'${m.year.slice(-2)}`,
        }))}
        onMonthChange={(val) => {
          const [mLabel, yrShort] = val.split("'");
          if (mLabel && yrShort) {
            const fullYr = `20${yrShort}`;
            setActiveMonth(mLabel);
            setActiveYear(fullYr);
            persistPeriod(mLabel, fullYr, fyStartYear);
          }
        }}
        selectedDepartment={selectedDepartment}
        onDepartmentChange={setSelectedDepartment}
        onRecentActivityClick={() => setActivityOpen(true)}
      />

      {/* ── Main Viewport Content matching greytHR cougar-container ── */}
      <main className="flex-1 w-full p-4 sm:p-5 space-y-4 max-w-[1920px] mx-auto pb-20">
        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed top-14 right-6 z-50 rounded bg-[#1E293B] px-4 py-2 text-xs font-semibold text-white shadow-xl animate-in fade-in slide-in-from-top-2">
            {toastMessage}
            {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
        )}

        {/* 1. Help Banner Container */}
        {helpOpen && (
          <div className="relative rounded bg-[#F8FAFC] border border-[#E2E8F0] p-4 text-[13px] leading-relaxed text-[#5A6A7C] shadow-2xs">
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              className="absolute top-4 right-4 text-xs font-semibold text-[#0d6efd] hover:underline"
            >
              Hide Help
            </button>
            <p className="pr-20">
              The <strong className="text-slate-800">Overview</strong> page
              gives you a summary of the current month&apos;s payroll. All data
              that you view and activities you perform, such as Locking or
              Unlocking the Payroll Inputs, Payroll, and IT Statement, are for
              the current month&apos;s payroll. Once done, all data you view and
              the activities you perform are specific to that chosen payroll
              month. You can also view details related to the Net Payout Amount
              for the chosen payroll month.
            </p>
            <p className="mt-2 text-xs">
              Explore the Payroll overview page with{" "}
              <a href="#help-doc" className="text-[#0d6efd] hover:underline">
                Help-Doc
              </a>
              ,{" "}
              <a href="#videos" className="text-[#0d6efd] hover:underline">
                How-to Videos
              </a>{" "}
              and{" "}
              <a href="#faqs" className="text-[#0d6efd] hover:underline">
                FAQs
              </a>
              .
            </p>
            {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
        )}

        {/* 2. 12-Month Payroll Slider / Timeline */}
        <div className="flex items-center justify-between bg-white rounded border border-[#E4E9F0] py-1.5 px-3 shadow-2xs overflow-x-auto">
          <button
            type="button"
            onClick={() => {
              const nextFy = fyStartYear - 1;
              const idx = FY_MONTHS.indexOf(activeMonth);
              const nextYr = idx >= 0 && idx < 9 ? String(nextFy) : String(nextFy + 1);
              setFyStartYear(nextFy);
              setActiveYear(nextYr);
              persistPeriod(activeMonth, nextYr, nextFy);
            }}
            className="p-1 text-slate-400 hover:text-slate-600 transition"
            title="Previous Year"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-1 sm:gap-2 flex-1 justify-around">
            {months.map((m) => {
              const isSelected = activeMonth === m.label;
              return (
                <div
                  key={m.label}
                  onClick={() => {
                    setActiveMonth(m.label);
                    setActiveYear(m.year);
                    persistPeriod(m.label, m.year, fyStartYear);
                    showToast(`Selected ${m.label} ${m.year} payroll`);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      setActiveMonth(m.label);
                      setActiveYear(m.year);
                    }
                  }}
                  className={`flex flex-col items-center justify-center cursor-pointer px-4 py-1.5 rounded transition text-center min-w-[76px] relative select-none ${
                    isSelected
                      ? "bg-[#3557CA] text-white font-semibold shadow-xs"
                      : "text-[#5A6A7C] hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-1 text-[13px]">
                    {m.locked && (
                      <Lock className="h-3 w-3 inline text-slate-400" />
                    )}
                    <span>{m.label}</span>
                    {m.isNew && (
                      <span className="absolute -top-1 -right-1 bg-[#EF4444] text-white text-[9px] px-1 rounded-sm font-bold leading-tight">
                        New
                      </span>
                    )}
                    {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
                  <span
                    className={`text-[11px] ${
                      isSelected ? "text-blue-100" : "text-slate-400"
                    }`}
                  >
                    {m.year}
                  </span>
                  {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
              );
            })}
            {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
          <button
            type="button"
            onClick={() => {
              const nextFy = fyStartYear + 1;
              const idx = FY_MONTHS.indexOf(activeMonth);
              const nextYr = idx >= 0 && idx < 9 ? String(nextFy) : String(nextFy + 1);
              setFyStartYear(nextFy);
              setActiveYear(nextYr);
              persistPeriod(activeMonth, nextYr, nextFy);
            }}
            className="p-1 text-slate-400 hover:text-slate-600 transition"
            title="Next Year"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

        {/* 3. PF Ceiling Limit Notification Strip */}
        <div className="flex items-center gap-2 rounded border border-[#F5C573] bg-[#FFF7EB] px-4 py-2.5 text-[13px] text-[#394657]">
          <Info className="h-4 w-4 text-[#F2B13F] flex-shrink-0" />
          <span>
            PF wage ceiling limit revision is effective from September 2026
            Payroll. To modify, please{" "}
            <Link
              href="/admin/system-settings/payroll/preferences"
              className="text-[#0d6efd] font-medium hover:underline"
            >
              click here
            </Link>
            .
          </span>
          {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

        {/* 4. Month Title & Process Payroll Strip */}
        <div className="flex items-center justify-between rounded-t border-t border-x border-[#E4E9F0] bg-[#EEF2F6]/60 px-5 py-3.5">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[#394657]">
                {activeMonth === "Nov"
                  ? "November 2026"
                  : `${activeMonth} 2026`}
              </h2>
              <button
                type="button"
                onClick={() =>
                  showToast("Payroll deletion is disabled in verified mode")
                }
                title="Delete Payroll"
                className="text-[#0d6efd] hover:text-blue-800 transition"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
            <div className="flex items-center gap-1.5 text-xs text-[#5A6A7C] italic mt-0.5">
              <span>
                {savedCutoff
                  ? `Cutoff from ${savedCutoff.cutoffStartDate} to ${savedCutoff.cutoffEndDate}`
                  : `Cutoff from 01 ${activeMonth} ${activeYear} to ${workDaysCount} ${activeMonth} ${activeYear}`}
              </span>
              <button
                type="button"
                onClick={() => {
                  const defaultStart = `${periodMonth}-01`;
                  const defaultEnd = `${periodMonth}-${String(workDaysCount).padStart(2, "0")}`;
                  setCutoffStart(savedCutoff?.cutoffStartDate ?? defaultStart);
                  setCutoffEnd(savedCutoff?.cutoffEndDate ?? defaultEnd);
                  setCutoffError(null);
                  setCutoffModalOpen(true);
                }}
                title="Edit Cutoff"
                className="text-[#0d6efd] hover:text-blue-800 not-italic"
              >
                <Pencil className="h-3 w-3" />
              </button>
              {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
            {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

          <div className="flex items-center gap-3">
            <span
              title={
                hasPayrollRun
                  ? `Payroll Processed${overview?.finalizedAt ? ` on ${new Date(overview.finalizedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}` : ""}`
                  : `Payroll Not Processed for ${activeMonth} ${activeYear}`
              }
              className="text-[#0d6efd] cursor-pointer"
            >
              <Info className="h-5 w-5" />
            </span>
            <Link
              href="/admin/payroll/process"
              className="rounded bg-[#0d6efd] px-5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#0b5ed7] transition"
            >
              Process Payroll
            </Link>
            {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
          {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

        {/* 5. Upper Content Card: 3 Columns (Payout Details, Employee Details, Actions) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-0 rounded-b border border-[#E4E9F0] bg-white p-5 shadow-xs">
          {/* Column 1: Payout Details */}
          <div className="md:col-span-4 border-r border-[#F0F2F5] pr-6">
            <h3 className="text-base font-bold text-[#394657]">
              Payout Details
            </h3>
            <div className="mt-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FCD2CA]" />
                <span className="text-lg font-bold text-[#394657]">
                  {overview === undefined ? (
                    <Loader2 className="h-4 w-4 animate-spin text-slate-400 inline" />
                  ) : hasPayrollRun ? (
                    formatINR(netPayAmount)
                  ) : (
                    "₹0.00"
                  )}
                </span>
                {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
              <p className="text-xs text-[#5A6A7C] pl-4">
                {hasPayrollRun ? "Net Pay" : "Net Pay (Payroll Not Processed)"}
              </p>
              {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

            {/* Custom Circular Doughnut Chart matching greytHR overview */}
            <div className="my-4 flex items-center justify-center">
              <div className="relative h-32 w-32">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 36 36">
                  {/* Gross segment */}
                  <path
                    className="text-[#A6B7F7]"
                    strokeWidth="4"
                    strokeDasharray={
                      hasPayrollRun && grossPayAmount > 0
                        ? `${grossDash}, 100`
                        : "0, 100"
                    }
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  {/* Deductions segment */}
                  <path
                    className="text-[#FCD2CA]"
                    strokeWidth="4"
                    strokeDasharray={
                      hasPayrollRun && deductionsAmount > 0
                        ? `${dedDash}, 100`
                        : "0, 100"
                    }
                    strokeDashoffset={
                      hasPayrollRun && grossPayAmount > 0
                        ? `-${grossDash}`
                        : "0"
                    }
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
              {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

            {/* Metrics Breakdown Table */}
            <table className="w-full text-xs text-[#394657] mt-2">
              <tbody>
                <tr>
                  <td className="py-1">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-2xs bg-[#A6B7F7]" />
                      <span className="font-semibold text-slate-800">
                        {overview === undefined ? (
                          <Loader2 className="h-3 w-3 animate-spin text-slate-400 inline" />
                        ) : hasPayrollRun ? (
                          formatINR(grossPayAmount)
                        ) : (
                          "₹0.00"
                        )}
                      </span>
                      {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
                    <div className="text-[11px] text-[#5A6A7C] pl-3.5">
                      Gross Pay
                      {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
                  </td>
                  <td className="py-1">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-2xs bg-[#71DBE3]" />
                      <span className="font-semibold text-slate-800">
                        {overview === undefined ? (
                          <Loader2 className="h-3 w-3 animate-spin text-slate-400 inline" />
                        ) : hasPayrollRun ? (
                          formatINR(deductionsAmount)
                        ) : (
                          "₹0.00"
                        )}
                      </span>
                      {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
                    <div className="text-[11px] text-[#5A6A7C] pl-3.5">
                      Deductions
                      {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
                  </td>
                </tr>
                <tr>
                  <td className="py-2" colSpan={2}>
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-2xs bg-[#37C0D3]" />
                      <span className="font-semibold text-slate-800">
                        {workDaysCount}
                      </span>
                      {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
                    <div className="text-[11px] text-[#5A6A7C] pl-3.5">
                      Work Days
                      {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
                  </td>
                </tr>
              </tbody>
            </table>
            {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

          {/* Column 2: Employee Details */}
          <div className="md:col-span-4 border-r border-[#F0F2F5] px-6">
            <h3 className="text-base font-bold text-[#394657]">
              Employee Details
            </h3>
            <div className="rounded-lg bg-[#EDFAED] border border-[#E2F0E2] p-3 mt-3 mb-4">
              <div className="text-lg font-bold text-[#394657]">
                {overview === undefined ? (
                  <Loader2 className="h-4 w-4 animate-spin text-slate-400 inline" />
                ) : (
                  totalEmployeesCount
                )}
                {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
              <div className="text-xs text-[#5A6A7C]">Total Employees</div>
              <div className="text-xs text-[#48A84D] font-medium mt-0.5">
                {deltaVsPrev >= 0 ? `+${deltaVsPrev}` : deltaVsPrev} vs previous
                month
                {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
              {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

            {/* Lifecycle Stats Table */}
            <table className="w-full text-xs text-[#394657]">
              <tbody>
                <tr>
                  <td className="py-1">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-2xs bg-[#A6B7F7]" />
                      <span className="font-semibold">
                        {String(additionsCount).padStart(2, "0")}
                      </span>
                      {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
                    <div className="text-[11px] text-[#5A6A7C] pl-3.5">
                      Addition
                      {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
                  </td>
                  <td className="py-1">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-2xs bg-[#FCD2CA]" />
                      <span className="font-semibold">
                        {String(settlementsCount).padStart(2, "0")}
                      </span>
                      {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
                    <div className="text-[11px] text-[#5A6A7C] pl-3.5">
                      Settlements
                      {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
                  </td>
                </tr>
                <tr>
                  <td className="py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-2xs bg-[#8BDECE]" />
                      <span className="font-semibold">
                        {String(exclusionsCount).padStart(2, "0")}
                      </span>
                      {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
                    <div className="text-[11px] text-[#5A6A7C] pl-3.5">
                      Exclusion
                      {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
                  </td>
                  <td className="py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-2xs bg-[#E2BBED]" />
                      <span className="font-semibold">
                        {String(separationsCount).padStart(2, "0")}
                      </span>
                      {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
                    <div className="text-[11px] text-[#5A6A7C] pl-3.5">
                      Separation
                      {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
                  </td>
                </tr>
              </tbody>
            </table>
            {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

          {/* Column 3: Payroll Controls (Exact 5 Interactive Toggles) */}
          <div className="md:col-span-4 pl-6 flex flex-col justify-center">
            <div className="space-y-4 text-xs">
              {/* Control 1: Payroll Inputs Lock/Unlock */}
              <div className="flex items-center justify-between">
                <span className="text-[#5A6A7C]">Payroll Inputs</span>
                <div className="inline-flex rounded shadow-2xs border border-[#CBD5E1]">
                  <button
                    type="button"
                    onClick={() =>
                      handleToggle(
                        "payrollInputsLocked",
                        false,
                        "Payroll inputs unlocked",
                      )
                    }
                    className={`px-3 py-1 transition ${
                      !payrollInputsLocked
                        ? "bg-[#3557CA] text-white font-semibold rounded-l"
                        : "text-slate-400 bg-slate-50 hover:bg-slate-100"
                    }`}
                  >
                    Unlock
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleToggle(
                        "payrollInputsLocked",
                        true,
                        "Payroll inputs locked",
                      )
                    }
                    className={`px-3 py-1 transition ${
                      payrollInputsLocked
                        ? "bg-[#3557CA] text-white font-semibold rounded-r"
                        : "text-slate-400 bg-slate-50 hover:bg-slate-100"
                    }`}
                  >
                    Lock
                  </button>
                  {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
                {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

              {/* Control 2: Employee View Release/Hold */}
              <div className="flex items-center justify-between">
                <span className="text-[#5A6A7C]">Employee View Release</span>
                <div className="inline-flex rounded shadow-2xs border border-[#CBD5E1]">
                  <button
                    type="button"
                    onClick={() =>
                      handleToggle(
                        "employeeViewReleased",
                        true,
                        "Employee payslip view released",
                      )
                    }
                    className={`px-3 py-1 transition ${
                      employeeViewReleased
                        ? "bg-[#3557CA] text-white font-semibold rounded-l"
                        : "text-slate-400 bg-slate-50 hover:bg-slate-100"
                    }`}
                  >
                    Release
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleToggle(
                        "employeeViewReleased",
                        false,
                        "Employee payslip view placed on hold",
                      )
                    }
                    className={`px-3 py-1 transition ${
                      !employeeViewReleased
                        ? "bg-[#3557CA] text-white font-semibold rounded-r"
                        : "text-slate-400 bg-slate-50 hover:bg-slate-100"
                    }`}
                  >
                    Hold
                  </button>
                  {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
                {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

              {/* Control 3: Update Payslips Link */}
              <div className="flex items-center justify-between">
                <span className="text-[#5A6A7C]">
                  Update Payslips With Revised Employee Information
                </span>
                <button
                  type="button"
                  onClick={() =>
                    showToast("Payslips updated with revised employee data")
                  }
                  className="text-xs font-bold text-[#0d6efd] hover:underline"
                >
                  Update
                </button>
                {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

              {/* Control 4: IT Statement Employee View Release/Hold */}
              <div className="flex items-center justify-between">
                <span className="text-[#5A6A7C]">
                  IT Statement Employee View
                </span>
                <div className="inline-flex rounded shadow-2xs border border-[#CBD5E1]">
                  <button
                    type="button"
                    onClick={() =>
                      handleToggle(
                        "itStatementReleased",
                        true,
                        "IT Statement released to employee portal",
                      )
                    }
                    className={`px-3 py-1 transition ${
                      itStatementReleased
                        ? "bg-[#3557CA] text-white font-semibold rounded-l"
                        : "text-slate-400 bg-slate-50 hover:bg-slate-100"
                    }`}
                  >
                    Release
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleToggle(
                        "itStatementReleased",
                        false,
                        "IT Statement employee view held",
                      )
                    }
                    className={`px-3 py-1 transition ${
                      !itStatementReleased
                        ? "bg-[#3557CA] text-white font-semibold rounded-r"
                        : "text-slate-400 bg-slate-50 hover:bg-slate-100"
                    }`}
                  >
                    Hold
                  </button>
                  {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
                {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

              {/* Control 5: Final Payroll Lock/Unlock */}
              <div className="flex items-center justify-between">
                <span className="text-[#5A6A7C]">Payroll</span>
                <div className="inline-flex rounded shadow-2xs border border-[#CBD5E1]">
                  <button
                    type="button"
                    onClick={() =>
                      handleToggle(
                        "payrollLocked",
                        false,
                        "Payroll unlocked for reprocessing",
                      )
                    }
                    className={`px-3 py-1 transition ${
                      !payrollLocked
                        ? "bg-[#3557CA] text-white font-semibold rounded-l"
                        : "text-slate-400 bg-slate-50 hover:bg-slate-100"
                    }`}
                  >
                    Unlock
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleToggle(
                        "payrollLocked",
                        true,
                        "Payroll locked successfully",
                      )
                    }
                    className={`px-3 py-1 transition ${
                      payrollLocked
                        ? "bg-[#3557CA] text-white font-semibold rounded-r"
                        : "text-slate-400 bg-slate-50 hover:bg-slate-100"
                    }`}
                  >
                    Lock
                  </button>
                  {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
                {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
              {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
            {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
          {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

        {/* 6. Lower 6-Card Operational Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {/* Card 1: Negative Salary */}
          <div className="rounded border border-[#E4E9F0] bg-white p-4 shadow-2xs min-h-[140px] flex flex-col">
            <h4 className="text-xs font-semibold text-[#5A6A7C] border-b border-[#F0F2F5] pb-2">
              Negative Salary
            </h4>
            <div className="flex-1 flex items-center justify-center text-xs text-[#7F8FA4]">
              {exceptions === undefined ? (
                <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
              ) : exceptions.negativeSalaryCount > 0 ? (
                <span className="text-base font-bold text-red-600">
                  {exceptions.negativeSalaryCount} Records
                </span>
              ) : (
                "No Records"
              )}
              {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
            {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

          {/* Card 2: Hold Salary Payout */}
          <div className="rounded border border-[#E4E9F0] bg-white p-4 shadow-2xs min-h-[140px] flex flex-col">
            <h4 className="text-xs font-semibold text-[#5A6A7C] border-b border-[#F0F2F5] pb-2">
              Hold Salary Payout
            </h4>
            <div className="flex-1 flex items-center justify-center text-xs text-[#7F8FA4]">
              {exceptions === undefined ? (
                <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
              ) : exceptions.holdSalaryCount > 0 ? (
                <span className="text-base font-bold text-amber-600">
                  {exceptions.holdSalaryCount} Records
                </span>
              ) : (
                "No Records"
              )}
              {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
            {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

          {/* Card 3: Stop Salary Processing */}
          <div className="rounded border border-[#E4E9F0] bg-white p-4 shadow-2xs min-h-[140px] flex flex-col">
            <h4 className="text-xs font-semibold text-[#5A6A7C] border-b border-[#F0F2F5] pb-2">
              Stop Salary Processing
            </h4>
            <div className="flex-1 flex items-center justify-center text-xs text-[#7F8FA4]">
              {exceptions === undefined ? (
                <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
              ) : exceptions.stopProcessingCount > 0 ? (
                <span className="text-base font-bold text-red-500">
                  {exceptions.stopProcessingCount} Records
                </span>
              ) : (
                "No Records"
              )}
              {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
            {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

          {/* Card 4: Payout Pending */}
          <div className="rounded border border-[#E4E9F0] bg-white p-4 shadow-2xs min-h-[140px] flex flex-col">
            <h4 className="text-xs font-semibold text-[#5A6A7C] border-b border-[#F0F2F5] pb-2">
              Payout Pending
            </h4>
            <div className="pt-2 space-y-2 text-xs">
              <div className="flex items-baseline justify-between border-b border-slate-50 pb-1.5">
                <span className="text-[12px] text-[#5A6A7C]">
                  Bank Transfer(Net Pay)
                </span>
                <span className="text-base font-bold text-[#0d6efd]">
                  {exceptions === undefined ? (
                    <Loader2 className="h-3 w-3 animate-spin text-slate-400" />
                  ) : (
                    exceptions.payoutPendingBankCount
                  )}
                </span>
                {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
              <div className="flex items-baseline justify-between">
                <span className="text-[12px] text-[#5A6A7C]">Cash</span>
                <span className="text-base font-bold text-[#0d6efd]">
                  {exceptions === undefined ? (
                    <Loader2 className="h-3 w-3 animate-spin text-slate-400" />
                  ) : (
                    exceptions.payoutPendingCashCount
                  )}
                </span>
                {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
              {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
            {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

          {/* Card 5: Settled Employees */}
          <div className="rounded border border-[#E4E9F0] bg-white p-4 shadow-2xs min-h-[140px] flex flex-col">
            <h4 className="text-xs font-semibold text-[#5A6A7C] border-b border-[#F0F2F5] pb-2">
              Settled Employees
            </h4>
            <div className="flex-1 flex items-center justify-center text-xs text-[#7F8FA4]">
              {exceptions === undefined ? (
                <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
              ) : exceptions.settledEmployeesCount > 0 ? (
                <span className="text-base font-bold text-slate-700">
                  {exceptions.settledEmployeesCount} Settled
                </span>
              ) : (
                "No Records"
              )}
              {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
            {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>

          {/* Card 6: Locations Without PT State */}
          <div className="rounded border border-[#E4E9F0] bg-white p-4 shadow-2xs min-h-[140px] flex flex-col">
            <h4 className="text-xs font-semibold text-[#5A6A7C] border-b border-[#F0F2F5] pb-2">
              Locations Without PT State
            </h4>
            <div className="flex-1 flex items-center justify-center text-xs text-[#7F8FA4]">
              No Records
              {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
            {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
          {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
      </main>

      {/* 7. Floating Purple "What's New!" Button positioned in bottom right corner */}
      <div className="fixed bottom-3 right-4 z-20 opacity-90 hover:opacity-100 transition-opacity pointer-events-auto">
        <button
          type="button"
          onClick={() =>
            showToast("What's New: Payroll November 2026 release updates")
          }
          className="flex items-center gap-1.5 rounded-full bg-[#9333EA] px-3 py-1 text-xs font-semibold text-white shadow-md hover:bg-[#7E22CE] transition cursor-pointer"
        >
          <Sparkles className="h-3 w-3" />
          What&apos;s New!
        </button>
        {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
      {/* Activity Log Drawer */}
      {activityOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#3557CA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Activity Log
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {activityLogs === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-[#3557CA]" />
                </div>
              ) : activityLogs.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No recent payroll activity recorded.
                </div>
              ) : (
                activityLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="rounded-md border border-slate-100 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-800">
                      {log.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} ·{" "}
                      {log.actorName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Cutoff Modal */}
      {cutoffModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Edit Cutoff Period — {activeMonth} {activeYear}
              </h3>
              <button
                type="button"
                onClick={() => setCutoffModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!effectiveWorkspaceId) return;
                setCutoffError(null);
                if (!cutoffStart.trim() || !cutoffEnd.trim()) {
                  setCutoffError(
                    "Cutoff Start Date and End Date are required.",
                  );
                  return;
                }
                if (cutoffEnd < cutoffStart) {
                  setCutoffError(
                    "Cutoff End Date must be on or after Cutoff Start Date.",
                  );
                  return;
                }
                setSavingCutoff(true);
                try {
                  await updateCutoff({
                    workspaceId: effectiveWorkspaceId,
                    periodMonth,
                    cutoffStartDate: cutoffStart.trim(),
                    cutoffEndDate: cutoffEnd.trim(),
                  });
                  setCutoffModalOpen(false);
                  showToast("Payroll cutoff updated.");
                } catch (err: any) {
                  setCutoffError(
                    err?.message ?? "Failed to update payroll cutoff.",
                  );
                } finally {
                  setSavingCutoff(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {cutoffError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {cutoffError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff Start Date
                </label>
                <input
                  type="date"
                  value={cutoffStart}
                  onChange={(e) => setCutoffStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Cutoff End Date
                </label>
                <input
                  type="date"
                  value={cutoffEnd}
                  onChange={(e) => setCutoffEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCutoffModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCutoff}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {savingCutoff ? "Saving..." : "Save Cutoff"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
