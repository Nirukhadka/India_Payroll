"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  FileCheck2,
  FileText,
  Info,
  Layers,
  Loader2,
  Lock,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PayrollHeader } from "../payroll-header";

export default function ProcessPayrollPage() {
  const { current, workspaces } = useWorkspace();
  const effectiveWorkspaceId = current ?? workspaces[0]?._id;
  const [selectedPeriod, setSelectedPeriod] = useState("2026-11");
  const periodMonth = selectedPeriod;

  // Dynamic real checklist from Convex
  const checklistData = useQuery(
    api.payrollLifecycle.getProcessingChecklist,
    effectiveWorkspaceId ? { workspaceId: effectiveWorkspaceId, periodMonth } : "skip"
  );

  const calculatePreview = useQuery(
    api.payroll.calculatePreview,
    effectiveWorkspaceId ? { workspaceId: effectiveWorkspaceId, periodMonth } : "skip"
  );

  const overviewData = useQuery(
    api.payrollLifecycle.getPayrollOverview,
    effectiveWorkspaceId ? { workspaceId: effectiveWorkspaceId, periodMonth } : "skip"
  );
  const runsHistory = useQuery(
    api.payroll.listRuns,
    effectiveWorkspaceId ? { workspaceId: effectiveWorkspaceId } : "skip"
  );

  const rolloverPreview = useQuery(
    api.payrollLifecycle.previewNextMonthRollover,
    effectiveWorkspaceId ? { workspaceId: effectiveWorkspaceId, currentPeriod: periodMonth } : "skip"
  );

  const createRun = useMutation(api.payroll.createRun);
  const updateStatutory = useMutation(api.payrollLifecycle.updateStatutoryFilingStatus);
  const lockAndRollover = useMutation(api.payrollLifecycle.lockPeriodAndRolloverToNextMonth);

  const [helpOpen, setHelpOpen] = useState(true);
  const [processingState, setProcessingState] = useState<
    "ready" | "processing" | "completed" | "error"
  >("ready");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [rolloverState, setRolloverState] = useState<
    "idle" | "locking" | "success" | "error"
  >("idle");
  const [rolloverMessage, setRolloverMessage] = useState<string | null>(null);

  const handleProcess = async () => {
    if (!effectiveWorkspaceId) return;
    if (checklistData && !checklistData.canProcess) {
      setErrorMessage("Cannot process payroll while mandatory checklist items are incomplete.");
      return;
    }

    setProcessingState("processing");
    setErrorMessage(null);
    try {
      await createRun({
        workspaceId: effectiveWorkspaceId,
        periodMonth,
      });
      setProcessingState("completed");
    } catch (err: unknown) {
      setProcessingState("error");
      setErrorMessage((err as Error)?.message || "Failed to process payroll run");
    }
  };

  const handleVerifyStatutory = async (type: "epf" | "esi" | "ecr") => {
    if (!effectiveWorkspaceId || !overviewData?.payrollRunId) return;
    try {
      await updateStatutory({
        workspaceId: effectiveWorkspaceId,
        payrollRunId: overviewData.payrollRunId,
        filingType: type,
        status: "verified",
        referenceNumber: `VERIFIED-${type.toUpperCase()}-${Date.now().toString().slice(-6)}`,
      });
    } catch (err: unknown) {
      setErrorMessage((err as Error)?.message || "Failed to verify statutory filing");
    }
  };

  const handleLockAndRollover = async () => {
    if (!effectiveWorkspaceId) return;
    setRolloverState("locking");
    setRolloverMessage(null);
    try {
      const res = await lockAndRollover({
        workspaceId: effectiveWorkspaceId,
        currentPeriod: periodMonth,
      });
      setRolloverState("success");
      setRolloverMessage(
        `Successfully locked ${res.fromPeriod} and rolled over to ${res.nextPeriod}! Next month period initialized with ${res.eligibleHeadcount} eligible employees.`
      );
      setSelectedPeriod(res.nextPeriod);
    } catch (err: unknown) {
      setRolloverState("error");
      setRolloverMessage((err as Error)?.message || "Failed to lock period and execute next-month rollover");
    }
  };

  const tasks = checklistData?.tasks ?? [];
  const completedCount = tasks.filter((t) => t.completed).length;
  const canProcess = checklistData?.canProcess ?? false;
  const statStatus = overviewData?.statutoryFilingStatus;

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F7F7F7] text-[#394657] font-sans antialiased text-[14px]">
      <PayrollHeader currentTab="process" />

      <main className="flex-1 w-full p-6 space-y-6 max-w-[1920px] mx-auto">
        {/* Help Banner Container matching greytHR */}
        {helpOpen && (
          <div className="relative rounded bg-[#F8FAFC] border border-[#E2E8F0] p-4 text-[13px] leading-relaxed text-[#5A6A7C] shadow-2xs">
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              className="absolute top-4 right-4 text-xs font-semibold text-[#3E5ECC] hover:underline"
            >
              Hide Help
            </button>
            <p>
              The <strong className="text-slate-800">Payroll Process</strong>{" "}
              page helps you to process the payroll with the help of the
              provided checklist. The checklist indicates the prerequisite tasks
              that you need to complete to process the payroll for period{" "}
              <strong className="text-[#3557CA] font-semibold">{periodMonth}</strong>.
            </p>
            <p className="mt-1">
              Once mandatory verification items are marked complete, click the{" "}
              <strong className="text-slate-800">Process Payroll</strong> button
              to compute gross-to-net calculations and persist the payroll run.
            </p>
          </div>
        )}

        {/* Blocking Warnings Banner if mandatory checks fail */}
        {checklistData && !canProcess && checklistData.blockingReasons.length > 0 && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 shadow-2xs">
            <div className="flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-red-600 mt-0.5 shrink-0" />
              <div>
                <h4 className="text-sm font-bold text-red-900">
                  Payroll Processing Blocked
                </h4>
                <p className="text-xs text-red-700 mt-1">
                  The following mandatory requirements must be resolved before payroll can be calculated:
                </p>
                <ul className="mt-2 list-disc list-inside text-xs text-red-800 space-y-1">
                  {checklistData.blockingReasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* 2-Column Checklist Container matching greytHR reference */}
        <div className="rounded-lg border border-[#E4E9F0] bg-white p-6 shadow-xs min-h-[400px]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {/* Left Column: Checklist / Incomplete Tasks */}
            <div className="space-y-4">
              <h3 className="text-base font-bold text-[#394657]">Checklist</h3>

              {checklistData === undefined ? (
                <div className="flex items-center gap-2 py-4 text-xs text-slate-400">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Validating workspace payroll prerequisites...</span>
                </div>
              ) : (
                <div className="space-y-3">
                  {tasks
                    .filter((t) => !t.completed)
                    .map((t) => (
                      <div
                        key={t.id}
                        className="flex items-start gap-3 text-xs text-slate-800 select-none p-2 rounded border border-amber-200 bg-amber-50/40"
                      >
                        <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                        <div>
                          <span className="font-semibold text-slate-900">{t.label}</span>
                          <p className="text-[11px] text-slate-500 mt-0.5">{t.description}</p>
                        </div>
                      </div>
                    ))}
                  {tasks.filter((t) => !t.completed).length === 0 && (
                    <div className="text-xs text-emerald-700 font-medium py-3 flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <span>All prerequisite verification tasks completed!</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Column: Completed Tasks */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#394657]">
                  Completed Tasks ({completedCount}/{tasks.length})
                </h3>
              </div>

              <div className="space-y-2 pt-1">
                {tasks
                  .filter((t) => t.completed)
                  .map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between py-1.5 border-b border-slate-50 text-xs"
                    >
                      <div className="flex items-center gap-2 text-slate-700">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        <div>
                          <span className="font-medium">{t.label}</span>
                          <p className="text-[10px] text-slate-400">{t.description}</p>
                        </div>
                      </div>
                      <span className="text-[11px] font-semibold text-emerald-600">Verified</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          {/* Action Buttons: Process Payroll & Cancel */}
          <div className="mt-10 pt-4 border-t border-[#E4E9F0] flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!canProcess || processingState === "processing"}
              onClick={handleProcess}
              className={`rounded px-5 py-2 text-xs font-semibold text-white shadow-2xs transition inline-flex items-center gap-2 ${
                !canProcess
                  ? "bg-slate-300 cursor-not-allowed opacity-75"
                  : "bg-[#3E5ECC] hover:bg-[#344EA8] cursor-pointer"
              }`}
            >
              {processingState === "processing" ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Computing Gross-to-Net...
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Process Payroll
                </>
              )}
            </button>
            <Link
              href="/admin/payroll"
              className="rounded border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
            >
              Cancel
            </Link>

            {processingState === "completed" && (
              <span className="inline-flex items-center gap-1.5 text-xs text-emerald-600 font-semibold pl-3">
                <CheckCircle2 className="h-4 w-4" />
                Payroll Run Saved &amp; Ready for Approval Review!
              </span>
            )}

            {errorMessage && (
              <span className="inline-flex items-center gap-1.5 text-xs text-red-600 font-semibold pl-3">
                <AlertCircle className="h-4 w-4" />
                {errorMessage}
              </span>
            )}
          </div>

          {/* ══════════════════════════════════════════════════════════════════════ */}
          {/* MONTH-END CLOSING & AUTOMATIC NEXT-MONTH ROLLOVER SECTION             */}
          {/* ══════════════════════════════════════════════════════════════════════ */}
          <div className="mt-12 pt-8 border-t-2 border-slate-200">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900">
                    Enterprise Month-End Closing &amp; Next-Month Rollover
                  </h2>
                  <span className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider ${
                    overviewData?.isLocked
                      ? "bg-purple-100 text-purple-800"
                      : overviewData?.runStatus === "processed"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-100 text-slate-700"
                  }`}>
                    {overviewData?.isLocked ? "LOCKED" : overviewData?.runStatus ?? "NOT INITIALIZED"}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Finalize statutory compliance filing, verify EPF/ESI/ECR reconciliation, and roll over to {rolloverPreview?.nextPeriod || "next period"}.
                </p>
              </div>

              {/* Next Month Period Indicator */}
              <div className="flex items-center gap-3">
                <label
                  htmlFor="active-period-select"
                  className="text-xs text-slate-500"
                >
                  Active Period:
                </label>
                <select
                  id="active-period-select"
                  aria-label="Active Period"
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                  className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white"
                >
                  <option value="2026-11">November 2026 (Closing)</option>
                  <option value="2026-12">December 2026 (Next Period)</option>
                </select>
              </div>
            </div>

            {/* 4-Step Month-End Pipeline Stepper */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
              {/* Step 1: Process Payroll */}
              <div className="p-3.5 rounded border border-slate-200 bg-slate-50/50">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                  <span className="font-semibold text-slate-700">1. Calculate &amp; Process</span>
                  {overviewData?.runStatus ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Clock className="h-4 w-4 text-slate-400" />
                  )}
                </div>
                <div className="text-sm font-bold text-slate-900">
                  {overviewData?.runStatus ? "Processed" : "Pending"}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Net payout calculated: ₹{overviewData?.netPay?.toLocaleString("en-IN") || 0}
                </p>
              </div>

              {/* Step 2: Statutory Verification */}
              <div className="p-3.5 rounded border border-slate-200 bg-slate-50/50">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                  <span className="font-semibold text-slate-700">2. Statutory Records</span>
                  {rolloverPreview?.statutoryReady ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-amber-500" />
                  )}
                </div>
                <div className="text-sm font-bold text-slate-900">
                  {rolloverPreview?.statutoryReady ? "Verified" : "Verification Pending"}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  EPF: {statStatus?.epf?.status || "unverified"} · ESI: {statStatus?.esi?.status || "unverified"}
                </p>
              </div>

              {/* Step 3: Finalize & Release */}
              <div className="p-3.5 rounded border border-slate-200 bg-slate-50/50">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                  <span className="font-semibold text-slate-700">3. Finalize &amp; Payout</span>
                  {overviewData?.finalizedAt ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Clock className="h-4 w-4 text-slate-400" />
                  )}
                </div>
                <div className="text-sm font-bold text-slate-900">
                  {overviewData?.finalizedAt ? "Finalized" : "Pending"}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Payslips and bank statements unlocked
                </p>
              </div>

              {/* Step 4: Next-Month Rollover */}
              <div className="p-3.5 rounded border border-slate-200 bg-slate-50/50">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                  <span className="font-semibold text-slate-700">4. Lock &amp; Rollover</span>
                  {overviewData?.isLocked ? (
                    <Lock className="h-4 w-4 text-purple-600" />
                  ) : (
                    <Clock className="h-4 w-4 text-slate-400" />
                  )}
                </div>
                <div className="text-sm font-bold text-slate-900">
                  {overviewData?.isLocked ? `Locked (${overviewData.rolloverTargetPeriod})` : "Ready to Lock"}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Carries forward leave &amp; applies revisions
                </p>
              </div>
            </div>

            {/* Statutory Action Verification Panel */}
            <div className="mt-6 rounded border border-blue-100 bg-blue-50/30 p-4">
              <h4 className="text-xs font-bold text-blue-900 uppercase tracking-wider mb-2">
                Mandatory Statutory Verification Gate
              </h4>
              <p className="text-xs text-blue-700 mb-4">
                Statutory filing status must be verified before period lock. Confirm compliance records below:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-white p-3 rounded border border-blue-200 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-800">EPFO Monthly ECR</span>
                    <p className="text-[11px] text-slate-500">Status: {statStatus?.epf?.status ?? "not_generated"}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleVerifyStatutory("epf")}
                    className="px-2.5 py-1 text-[11px] font-semibold rounded bg-blue-600 text-white hover:bg-blue-700 transition"
                  >
                    Verify EPF
                  </button>
                </div>

                <div className="bg-white p-3 rounded border border-blue-200 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-800">ESIC Monthly Return</span>
                    <p className="text-[11px] text-slate-500">Status: {statStatus?.esi?.status ?? "not_generated"}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleVerifyStatutory("esi")}
                    className="px-2.5 py-1 text-[11px] font-semibold rounded bg-blue-600 text-white hover:bg-blue-700 transition"
                  >
                    Verify ESI
                  </button>
                </div>

                <div className="bg-white p-3 rounded border border-blue-200 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-800">ECR Filing Text File</span>
                    <p className="text-[11px] text-slate-500">Status: {statStatus?.ecr?.status ?? "not_generated"}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleVerifyStatutory("ecr")}
                    className="px-2.5 py-1 text-[11px] font-semibold rounded bg-blue-600 text-white hover:bg-blue-700 transition"
                  >
                    Verify ECR
                  </button>
                </div>
              </div>
            </div>

            {/* Next Month Readiness Preview Card */}
            {rolloverPreview && (
              <div className="mt-6 rounded border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-purple-600" />
                    Next-Month Rollover Preview ({rolloverPreview.nextPeriod})
                  </h4>
                  <span className="text-xs font-semibold text-slate-600">
                    Eligible Headcount: {rolloverPreview.eligibleHeadcount} Employees
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 text-center">
                  <div className="p-2.5 rounded bg-slate-50 border border-slate-100">
                    <span className="text-[11px] text-slate-500">New Additions</span>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">
                      {rolloverPreview.nextMonthAdditionsCount}
                    </div>
                  </div>
                  <div className="p-2.5 rounded bg-slate-50 border border-slate-100">
                    <span className="text-[11px] text-slate-500">Separations Excluded</span>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">
                      {rolloverPreview.separationsExcludedCount}
                    </div>
                  </div>
                  <div className="p-2.5 rounded bg-slate-50 border border-slate-100">
                    <span className="text-[11px] text-slate-500">Approved Salary Revisions</span>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">
                      {rolloverPreview.salaryRevisionsCount}
                    </div>
                  </div>
                  <div className="p-2.5 rounded bg-slate-50 border border-slate-100">
                    <span className="text-[11px] text-slate-500">Approved Incentives</span>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">
                      ₹{rolloverPreview.totalIncentivesAmount.toLocaleString("en-IN")}
                    </div>
                  </div>
                </div>

                {/* Blockers Alert if any */}
                {rolloverPreview.blockers.length > 0 && !overviewData?.isLocked && (
                  <div className="mt-4 p-3 rounded bg-amber-50 border border-amber-200 text-xs text-amber-800">
                    <div className="font-bold flex items-center gap-1.5 mb-1">
                      <AlertCircle className="h-4 w-4 text-amber-600" />
                      Outstanding Month-End Closing Blockers:
                    </div>
                    <ul className="list-disc pl-5 space-y-0.5">
                      {rolloverPreview.blockers.map((b, idx) => (
                        <li key={idx}>{b}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Final Rollover Action Button */}
                <div className="mt-5 flex items-center justify-between pt-4 border-t border-slate-100">
                  <p className="text-xs text-slate-500">
                    {overviewData?.isLocked
                      ? `Period ${periodMonth} is locked and rollover has completed.`
                      : `Locking will permanently close ${periodMonth} and initialize ${rolloverPreview.nextPeriod}.`}
                  </p>

                  <button
                    type="button"
                    disabled={!rolloverPreview.canRollover || rolloverState === "locking" || overviewData?.isLocked}
                    onClick={handleLockAndRollover}
                    className={`px-5 py-2 rounded text-xs font-bold text-white transition flex items-center gap-2 ${
                      overviewData?.isLocked
                        ? "bg-purple-700 cursor-default opacity-90"
                        : !rolloverPreview.canRollover
                        ? "bg-slate-300 cursor-not-allowed"
                        : "bg-purple-600 hover:bg-purple-700 cursor-pointer shadow-sm"
                    }`}
                  >
                    {rolloverState === "locking" ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Executing Month-End Closing &amp; Rollover...
                      </>
                    ) : overviewData?.isLocked ? (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        Period Locked &amp; Rolled Over
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        Lock Period &amp; Rollover to {rolloverPreview.nextPeriod}
                      </>
                    )}
                  </button>
                </div>

                {rolloverMessage && (
                  <div className={`mt-3 p-3 rounded text-xs font-semibold flex items-center gap-2 ${
                    rolloverState === "success"
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-red-50 text-red-800 border border-red-200"
                  }`}>
                    {rolloverState === "success" ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
                    )}
                    <span>{rolloverMessage}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Processing Log / Run History (GreytHR Last 20 process log) */}
        <div className="rounded-lg border border-[#E2E8F0] bg-white shadow-2xs overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-3.5 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-800">
              Processing Log / Run History
            </h3>
            <span className="text-xs text-slate-500">
              Last {(runsHistory ?? []).slice(0, 20).length} process log
            </span>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Payroll</th>
                <th className="px-4 py-2.5 font-semibold">Description</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {runsHistory === undefined ? (
                <tr>
                  <td colSpan={3} className="p-6 text-center">
                    <Loader2 className="h-5 w-5 animate-spin text-blue-600 mx-auto" />
                  </td>
                </tr>
              ) : runsHistory.length === 0 ? (
                <tr>
                  <td colSpan={3} className="p-6 text-center text-slate-400">
                    No payroll runs processed yet.
                  </td>
                </tr>
              ) : (
                runsHistory.slice(0, 20).map((run: any) => (
                  <tr key={run._id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {run.periodMonth}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <div>
                        Processed {run.employeeCount ?? 0} employee(s) · Net Pay ₹
                        {(run.totalNetPay ?? 0).toLocaleString("en-IN")}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Processed on{" "}
                        {new Date(run.createdAt).toLocaleString()}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold uppercase text-emerald-700">
                        {run.status ?? "COMPLETED"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>

      {/* Floating What's New Button */}
      <div className="fixed bottom-4 right-4 z-40">
        <button
          type="button"
          className="flex items-center gap-1.5 rounded-full bg-[#9333EA] px-4 py-2 text-xs font-semibold text-white shadow-lg hover:bg-[#7E22CE] transition"
        >
          <Sparkles className="h-3.5 w-3.5" />
          What&apos;s New!
        </button>
      </div>
    </div>
  );
}
