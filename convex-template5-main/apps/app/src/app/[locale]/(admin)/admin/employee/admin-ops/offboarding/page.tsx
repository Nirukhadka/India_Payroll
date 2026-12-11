"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Building,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileCheck,
  Filter,
  History,
  Layers,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  User,
  UserCheck,
  UserMinus,
  UserX,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { EmployeeHeader } from "../../employee-header";

type OffboardingStage = "pre_clearance" | "clearance" | "post_clearance";

interface DepartmentChecklistItem {
  departmentKey: string;
  departmentLabel: string;
  status: "pending" | "completed" | "blocked";
  responsibleOwner: string;
  completedAt?: number;
  completedBy?: Id<"users">;
  remarks?: string;
}

export default function ExitMonitorOffboardingPage() {
  const { current, workspaces } = useWorkspace();
  const effectiveWorkspaceId = (current ?? workspaces[0]?._id) as
    | Id<"workspaces">
    | undefined;

  const [search, setSearch] = useState("");
  const [selectedDept, setSelectedDept] = useState("ALL");
  const [selectedClearanceId, setSelectedClearanceId] =
    useState<Id<"offboardingClearances"> | null>(null);

  // Modal / Drawer state
  const [isInitiateModalOpen, setIsInitiateModalOpen] = useState(false);
  const [isTransitionModalOpen, setIsTransitionModalOpen] = useState(false);
  const [transitionTarget, setTransitionTarget] =
    useState<OffboardingStage | null>(null);
  const [transitionReason, setTransitionReason] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  // Initiate Form State
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("");
  const [separationMode, setSeparationMode] = useState("resigned");
  const [resignationDate, setResignationDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [lastWorkingDay, setLastWorkingDay] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  );
  const [noticePeriodDays, setNoticePeriodDays] = useState("30");
  const [noticeServed, setNoticeServed] = useState(true);
  const [exitReason, setExitReason] = useState("");
  const [initiateRemarks, setInitiateRemarks] = useState("");

  // Live queries
  const kanbanItems = useQuery(
    api.offboarding.listOffboardingKanban,
    effectiveWorkspaceId
      ? {
          workspaceId: effectiveWorkspaceId,
          department: selectedDept !== "ALL" ? selectedDept : undefined,
          search: search.trim() ? search.trim() : undefined,
        }
      : "skip",
  );

  const activeEmployees = useQuery(
    api.employees.list,
    effectiveWorkspaceId ? { workspaceId: effectiveWorkspaceId } : "skip",
  );

  const selectedDetails = useQuery(
    api.offboarding.getOffboardingDetails,
    effectiveWorkspaceId && selectedClearanceId
      ? { workspaceId: effectiveWorkspaceId, clearanceId: selectedClearanceId }
      : "skip",
  );

  // Mutations
  const initiateMutation = useMutation(api.offboarding.initiateOffboarding);
  const transitionMutation = useMutation(
    api.offboarding.transitionOffboardingStage,
  );
  const updateChecklistMutation = useMutation(
    api.offboarding.updateChecklistItem,
  );
  const finalizeClosureMutation = useMutation(
    api.offboarding.finalizeExitClosure,
  );

  // Separate columns
  const preClearanceList = useMemo(
    () => (kanbanItems ?? []).filter((i) => i.stage === "pre_clearance"),
    [kanbanItems],
  );
  const clearanceList = useMemo(
    () => (kanbanItems ?? []).filter((i) => i.stage === "clearance"),
    [kanbanItems],
  );
  const postClearanceList = useMemo(
    () => (kanbanItems ?? []).filter((i) => i.stage === "post_clearance"),
    [kanbanItems],
  );

  // Department list for filter
  const departments = useMemo(() => {
    const set = new Set<string>();
    (activeEmployees ?? []).forEach((e) => {
      if (e.department) set.add(e.department);
    });
    return Array.from(set).sort();
  }, [activeEmployees]);

  // Candidates eligible for offboarding (active employees not already in kanban)
  const existingEmployeeIds = useMemo(
    () => new Set((kanbanItems ?? []).map((k) => k.employeeId)),
    [kanbanItems],
  );

  const eligibleEmployees = useMemo(
    () =>
      (activeEmployees ?? []).filter(
        (e) => !existingEmployeeIds.has(e._id) && e.status === "active",
      ),
    [activeEmployees, existingEmployeeIds],
  );

  // Handle Initiate Offboarding
  const handleInitiateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveWorkspaceId || !selectedEmployeeId) {
      toast.error("Please select an employee.");
      return;
    }

    setIsUpdating(true);
    try {
      const clearanceId = await initiateMutation({
        workspaceId: effectiveWorkspaceId,
        employeeId: selectedEmployeeId as Id<"employees">,
        separationMode,
        resignationDate,
        lastWorkingDay,
        noticePeriodDays: Number.parseInt(noticePeriodDays, 10) || 30,
        noticeServed,
        exitReason: exitReason.trim() || undefined,
        remarks: initiateRemarks.trim() || undefined,
      });

      toast.success("Offboarding process initiated successfully!");
      setIsInitiateModalOpen(false);
      setSelectedEmployeeId("");
      setExitReason("");
      setInitiateRemarks("");
      setSelectedClearanceId(clearanceId);
    } catch (err: unknown) {
      toast.error((err as Error).message || "Failed to initiate offboarding.");
    } finally {
      setIsUpdating(false);
    }
  };

  // Handle Transition
  const handleStageTransition = async () => {
    if (!effectiveWorkspaceId || !selectedClearanceId || !transitionTarget)
      return;
    if (!transitionReason.trim()) {
      toast.error("Please provide a reason or remarks for this transition.");
      return;
    }

    setIsUpdating(true);
    try {
      await transitionMutation({
        workspaceId: effectiveWorkspaceId,
        clearanceId: selectedClearanceId,
        targetStage: transitionTarget,
        reason: transitionReason.trim(),
      });

      toast.success(
        `Transitioned successfully to ${
          transitionTarget === "clearance"
            ? "Clearance"
            : transitionTarget === "post_clearance"
              ? "Post Clearance"
              : "Pre Clearance"
        }`,
      );
      setIsTransitionModalOpen(false);
      setTransitionTarget(null);
      setTransitionReason("");
    } catch (err: unknown) {
      toast.error((err as Error).message || "Stage transition failed.");
    } finally {
      setIsUpdating(false);
    }
  };

  // Handle Checklist item status change
  const handleChecklistToggle = async (
    departmentKey: string,
    currentStatus: "pending" | "completed" | "blocked",
    nextStatus: "pending" | "completed" | "blocked",
  ) => {
    if (!effectiveWorkspaceId || !selectedClearanceId) return;

    let remarks: string | undefined = undefined;
    if (nextStatus === "blocked") {
      const promptRemarks = prompt(
        "Enter blocker details/reason for this department:",
      );
      if (!promptRemarks || !promptRemarks.trim()) {
        toast.error("Remarks are required when blocking a clearance item.");
        return;
      }
      remarks = promptRemarks.trim();
    }

    try {
      await updateChecklistMutation({
        workspaceId: effectiveWorkspaceId,
        clearanceId: selectedClearanceId,
        departmentKey,
        status: nextStatus,
        remarks,
      });
      toast.success(`Clearance item marked as ${nextStatus.toUpperCase()}`);
    } catch (err: unknown) {
      toast.error((err as Error).message || "Checklist update failed.");
    }
  };

  // Handle Final Exit Closure
  const handleFinalizeExit = async () => {
    if (!effectiveWorkspaceId || !selectedClearanceId) return;
    const confirmFit = window.confirm(
      "Is the departing employee marked as 'Fit for Rehire'? (OK for Yes, Cancel for No)",
    );
    const remarks = prompt(
      "Final Administrative remarks for exit closure (Optional):",
    );

    setIsUpdating(true);
    try {
      await finalizeClosureMutation({
        workspaceId: effectiveWorkspaceId,
        clearanceId: selectedClearanceId,
        fitForRehire: confirmFit,
        finalRemarks: remarks?.trim() || undefined,
      });
      toast.success("Exit process finalized and employee marked inactive.");
    } catch (err: unknown) {
      toast.error((err as Error).message || "Failed to finalize exit closure.");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans">
      <EmployeeHeader
        currentCategory="admin"
        currentPageTitle="Offboarding Clearance Kanban"
      />

      <main className="flex-1 p-3 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
        {/* Module Header Ribbon */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-amber-50 text-amber-700 rounded-md">
                <Layers className="w-5 h-5" />
              </span>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                Offboarding & Departmental Clearance Kanban
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Track departing employees across Pre Clearance, Departmental NOC
              Clearance, and Post Clearance settlement closure.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsInitiateModalOpen(true)}
              className="px-4 py-2 text-xs font-semibold bg-[#0D9488] text-white hover:bg-[#0F766E] rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Initiate Offboarding</span>
            </button>
          </div>
        </div>

        {/* Filters and KPI Stats Bar */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Total Exits Tracked
              </span>
              <div className="text-2xl font-bold text-slate-900 mt-0.5">
                {kanbanItems?.length ?? 0}
              </div>
            </div>
            <div className="p-2.5 bg-slate-50 text-slate-600 rounded-lg">
              <UserMinus className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-sky-600 uppercase tracking-wider">
                1. Pre Clearance
              </span>
              <div className="text-2xl font-bold text-slate-900 mt-0.5">
                {preClearanceList.length}
              </div>
            </div>
            <div className="p-2.5 bg-sky-50 text-sky-700 rounded-lg">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-amber-600 uppercase tracking-wider">
                2. Clearance In-Flight
              </span>
              <div className="text-2xl font-bold text-slate-900 mt-0.5">
                {clearanceList.length}
              </div>
            </div>
            <div className="p-2.5 bg-amber-50 text-amber-700 rounded-lg">
              <FileCheck className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">
                3. Post Clearance
              </span>
              <div className="text-2xl font-bold text-slate-900 mt-0.5">
                {postClearanceList.length}
              </div>
            </div>
            <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-lg">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Search & Department Selector */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search employee name, ID or department..."
              className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs text-slate-500 font-medium">
              Department:
            </span>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-700 focus:outline-none"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* ── 3-COLUMN KANBAN BOARD ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {/* COLUMN 1: PRE CLEARANCE */}
          <div className="bg-slate-100/70 p-3.5 rounded-xl border border-slate-200 flex flex-col space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-sky-500" />
                <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Pre Clearance
                </h2>
              </div>
              <span className="px-2 py-0.5 text-xs font-bold bg-white text-sky-700 rounded-full border border-slate-200 shadow-2xs">
                {preClearanceList.length}
              </span>
            </div>

            <p className="text-[11px] text-slate-500 leading-tight">
              Exit initiated. Handover and clearance prerequisites pending.
            </p>

            <div className="space-y-3">
              {preClearanceList.length === 0 ? (
                <div className="p-6 text-center bg-white rounded-lg border border-dashed border-slate-200 text-xs text-slate-400">
                  No employees in Pre Clearance
                </div>
              ) : (
                preClearanceList.map((item) => (
                  <KanbanCard
                    key={item._id}
                    item={item}
                    isSelected={selectedClearanceId === item._id}
                    onSelect={() => setSelectedClearanceId(item._id)}
                    onAction={() => {
                      setSelectedClearanceId(item._id);
                      setTransitionTarget("clearance");
                      setIsTransitionModalOpen(true);
                    }}
                    actionLabel="Start Clearance →"
                    actionColor="bg-sky-600 hover:bg-sky-700 text-white"
                  />
                ))
              )}
            </div>
          </div>

          {/* COLUMN 2: CLEARANCE */}
          <div className="bg-slate-100/70 p-3.5 rounded-xl border border-slate-200 flex flex-col space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Clearance (In-Flight)
                </h2>
              </div>
              <span className="px-2 py-0.5 text-xs font-bold bg-white text-amber-700 rounded-full border border-slate-200 shadow-2xs">
                {clearanceList.length}
              </span>
            </div>

            <p className="text-[11px] text-slate-500 leading-tight">
              Departmental NOCs (IT, Finance, Admin, Manager, HR) in progress.
            </p>

            <div className="space-y-3">
              {clearanceList.length === 0 ? (
                <div className="p-6 text-center bg-white rounded-lg border border-dashed border-slate-200 text-xs text-slate-400">
                  No employees currently in Clearance
                </div>
              ) : (
                clearanceList.map((item) => (
                  <KanbanCard
                    key={item._id}
                    item={item}
                    isSelected={selectedClearanceId === item._id}
                    onSelect={() => setSelectedClearanceId(item._id)}
                    onAction={() => {
                      setSelectedClearanceId(item._id);
                      setTransitionTarget("post_clearance");
                      setIsTransitionModalOpen(true);
                    }}
                    actionLabel="Complete Clearance →"
                    actionColor="bg-amber-600 hover:bg-amber-700 text-white"
                    isReady={item.clearanceProgress.percent === 100}
                  />
                ))
              )}
            </div>
          </div>

          {/* COLUMN 3: POST CLEARANCE */}
          <div className="bg-slate-100/70 p-3.5 rounded-xl border border-slate-200 flex flex-col space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Post Clearance
                </h2>
              </div>
              <span className="px-2 py-0.5 text-xs font-bold bg-white text-emerald-700 rounded-full border border-slate-200 shadow-2xs">
                {postClearanceList.length}
              </span>
            </div>

            <p className="text-[11px] text-slate-500 leading-tight">
              NOC clearances complete. Awaiting final exit closure and F&F
              settlement.
            </p>

            <div className="space-y-3">
              {postClearanceList.length === 0 ? (
                <div className="p-6 text-center bg-white rounded-lg border border-dashed border-slate-200 text-xs text-slate-400">
                  No employees in Post Clearance
                </div>
              ) : (
                postClearanceList.map((item) => (
                  <KanbanCard
                    key={item._id}
                    item={item}
                    isSelected={selectedClearanceId === item._id}
                    onSelect={() => setSelectedClearanceId(item._id)}
                    onAction={() => {
                      setSelectedClearanceId(item._id);
                      handleFinalizeExit();
                    }}
                    actionLabel={
                      item.exitFinalizedAt
                        ? "Exit Finalized"
                        : "Finalize Exit Closure ✓"
                    }
                    actionColor={
                      item.exitFinalizedAt
                        ? "bg-slate-200 text-slate-600 cursor-default"
                        : "bg-emerald-600 hover:bg-emerald-700 text-white"
                    }
                    isFinalized={Boolean(item.exitFinalizedAt)}
                  />
                ))
              )}
            </div>
          </div>
        </div>

        {/* ── DETAIL SLIDE-OVER DRAWER ── */}
        {selectedClearanceId && selectedDetails && (
          <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-2xs flex justify-end">
            <div className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
              {/* Drawer Header */}
              <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#0D9488]/10 text-[#0D9488] font-bold flex items-center justify-center text-sm border border-[#0D9488]/20">
                    {selectedDetails.employee?.firstName?.[0]}
                    {selectedDetails.employee?.lastName?.[0]}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {selectedDetails.employee?.firstName}{" "}
                      {selectedDetails.employee?.lastName}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span>
                        {selectedDetails.employee?.employeeIdNumber ?? "EMP"}
                      </span>
                      <span>•</span>
                      <span>
                        {selectedDetails.employee?.department ?? "General"}
                      </span>
                      <span>•</span>
                      <span className="capitalize">
                        {selectedDetails.stage.replace("_", " ")}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedClearanceId(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 text-xs sm:text-sm">
                {/* Stage Banner */}
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-semibold text-slate-500 uppercase">
                      Current Workflow Stage
                    </span>
                    <div className="text-sm font-bold text-slate-900 capitalize mt-0.5">
                      {selectedDetails.stage.replace("_", " ")}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {selectedDetails.stage === "pre_clearance" && (
                      <button
                        type="button"
                        onClick={() => {
                          setTransitionTarget("clearance");
                          setIsTransitionModalOpen(true);
                        }}
                        className="px-3 py-1.5 text-xs font-semibold bg-sky-600 text-white rounded-lg hover:bg-sky-700 transition"
                      >
                        Move to Clearance →
                      </button>
                    )}
                    {selectedDetails.stage === "clearance" && (
                      <button
                        type="button"
                        onClick={() => {
                          setTransitionTarget("post_clearance");
                          setIsTransitionModalOpen(true);
                        }}
                        className="px-3 py-1.5 text-xs font-semibold bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition"
                      >
                        Move to Post Clearance →
                      </button>
                    )}
                    {selectedDetails.stage === "post_clearance" &&
                      !selectedDetails.exitFinalizedAt && (
                        <button
                          type="button"
                          onClick={handleFinalizeExit}
                          className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition"
                        >
                          Finalize Exit Closure ✓
                        </button>
                      )}
                  </div>
                </div>

                {/* Separation Details Card */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                    <UserMinus className="w-4 h-4 text-slate-500" />
                    <span>Separation & Notice Overview</span>
                  </h4>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400">Separation Mode</span>
                      <div className="font-semibold text-slate-800 capitalize">
                        {selectedDetails.separationMode}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400">Resignation Date</span>
                      <div className="font-semibold text-slate-800">
                        {selectedDetails.resignationDate}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400">
                        Last Working Day (LWD)
                      </span>
                      <div className="font-semibold text-slate-800">
                        {selectedDetails.lastWorkingDay}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400">Notice Period</span>
                      <div className="font-semibold text-slate-800">
                        {selectedDetails.noticePeriodDays} Days{" "}
                        {selectedDetails.noticeServed
                          ? "(Served)"
                          : "(Shortfall/Waived)"}
                      </div>
                    </div>
                  </div>

                  {selectedDetails.exitReason && (
                    <div className="pt-2 border-t border-slate-100 text-xs">
                      <span className="text-slate-400">
                        Exit Reason / Remarks:
                      </span>
                      <p className="text-slate-700 italic mt-0.5">
                        "{selectedDetails.exitReason}"
                      </p>
                    </div>
                  )}
                </div>

                {/* Integration with Existing F&F Settlement Wizard */}
                <div className="bg-sky-50/50 border border-sky-200 rounded-xl p-4 flex flex-col justify-between space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-sky-700" />
                      <h4 className="font-bold text-sky-900 text-xs">
                        Full & Final (F&F) Settlement
                      </h4>
                    </div>
                    {selectedDetails.fnfSettlement ? (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white text-sky-800 border border-sky-300">
                        {selectedDetails.fnfSettlement.clearanceStatus}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800">
                        Settlement Not Yet Calculated
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-sky-800">
                    {selectedDetails.fnfSettlement
                      ? `Net Payable: ₹${Math.round(
                          selectedDetails.fnfSettlement.netSettlementPayable,
                        ).toLocaleString("en-IN")}`
                      : "Calculate notice shortfall, earned leave encashment, gratuity, and deductions in the F&F wizard."}
                  </p>

                  <div className="pt-1 flex items-center justify-between">
                    <Link
                      href="/admin/payroll/final-settlement"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 hover:text-sky-900 underline"
                    >
                      <span>Open F&F Settlement Wizard</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                {/* Departmental Clearance Checklist */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-teal-600" />
                      <span>Departmental Clearance Checklist (NOC)</span>
                    </h4>
                    <span className="text-xs font-bold text-slate-500">
                      {
                        selectedDetails.departmentChecklist.filter(
                          (i) => i.status === "completed",
                        ).length
                      }{" "}
                      / {selectedDetails.departmentChecklist.length} Done
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {selectedDetails.departmentChecklist.map((item) => (
                      <div
                        key={item.departmentKey}
                        className={`p-3 rounded-lg border transition-colors flex flex-col space-y-2 ${
                          item.status === "completed"
                            ? "bg-emerald-50/50 border-emerald-200"
                            : item.status === "blocked"
                              ? "bg-rose-50/50 border-rose-200"
                              : "bg-slate-50 border-slate-200"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-bold text-slate-900 text-xs">
                              {item.departmentLabel}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Owner: {item.responsibleOwner}
                            </div>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                handleChecklistToggle(
                                  item.departmentKey,
                                  item.status,
                                  "completed",
                                )
                              }
                              className={`px-2 py-1 text-[11px] font-semibold rounded ${
                                item.status === "completed"
                                  ? "bg-emerald-600 text-white"
                                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                              }`}
                            >
                              Completed
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleChecklistToggle(
                                  item.departmentKey,
                                  item.status,
                                  "pending",
                                )
                              }
                              className={`px-2 py-1 text-[11px] font-semibold rounded ${
                                item.status === "pending"
                                  ? "bg-amber-500 text-white"
                                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                              }`}
                            >
                              Pending
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleChecklistToggle(
                                  item.departmentKey,
                                  item.status,
                                  "blocked",
                                )
                              }
                              className={`px-2 py-1 text-[11px] font-semibold rounded ${
                                item.status === "blocked"
                                  ? "bg-rose-600 text-white"
                                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                              }`}
                            >
                              Blocked
                            </button>
                          </div>
                        </div>

                        {item.remarks && (
                          <div className="text-[11px] text-slate-600 bg-white/70 p-2 rounded border border-slate-200/50">
                            <strong>Remarks:</strong> {item.remarks}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Activity & Transition History Trail */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                    <History className="w-4 h-4 text-slate-500" />
                    <span>Audit & Transition History</span>
                  </h4>

                  <div className="space-y-3 relative before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                    {selectedDetails.activityHistory.map((act) => (
                      <div
                        key={`${act.timestamp}_${act.action}_${act.actorName}`}
                        className="relative pl-6 text-xs"
                      >
                        <span className="w-2 h-2 rounded-full bg-[#0D9488] absolute left-1.5 top-1.5 ring-4 ring-white" />
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-800">
                            {act.actorName}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(act.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-slate-600 mt-0.5">{act.remarks}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Drawer Footer */}
              <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setSelectedClearanceId(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition"
                >
                  Close Drawer
                </button>

                <div className="text-xs text-slate-400">
                  Last updated:{" "}
                  {new Date(selectedDetails.updatedAt).toLocaleTimeString()}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── INITIATE OFFBOARDING MODAL ── */}
        {isInitiateModalOpen && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-2xs flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-lg w-full border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-2">
                  <UserMinus className="w-4 h-4 text-amber-600" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Initiate Employee Offboarding
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsInitiateModalOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={handleInitiateSubmit}
                className="p-5 space-y-4 text-xs"
              >
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Select Employee *
                  </label>
                  <select
                    value={selectedEmployeeId}
                    onChange={(e) => setSelectedEmployeeId(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                  >
                    <option value="">-- Choose active employee --</option>
                    {eligibleEmployees.map((emp) => (
                      <option key={emp._id} value={emp._id}>
                        {emp.firstName} {emp.lastName} (
                        {emp.employeeIdNumber ?? emp._id.slice(-6)}) -{" "}
                        {emp.department ?? "General"}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Separation Mode *
                    </label>
                    <select
                      value={separationMode}
                      onChange={(e) => setSeparationMode(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none"
                    >
                      <option value="resigned">Resigned</option>
                      <option value="terminated">Terminated</option>
                      <option value="absconding">Absconding</option>
                      <option value="retired">Retired</option>
                      <option value="contract_end">Contract End</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Notice Days *
                    </label>
                    <input
                      type="number"
                      value={noticePeriodDays}
                      onChange={(e) => setNoticePeriodDays(e.target.value)}
                      min="0"
                      max="180"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Resignation Date *
                    </label>
                    <input
                      type="date"
                      value={resignationDate}
                      onChange={(e) => setResignationDate(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Last Working Day (LWD) *
                    </label>
                    <input
                      type="date"
                      value={lastWorkingDay}
                      onChange={(e) => setLastWorkingDay(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-2 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={noticeServed}
                      onChange={(e) => setNoticeServed(e.target.checked)}
                      className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                    />
                    <span className="font-semibold text-slate-700">
                      Notice Period Served Fully
                    </span>
                  </label>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Reason for Separation
                  </label>
                  <input
                    type="text"
                    value={exitReason}
                    onChange={(e) => setExitReason(e.target.value)}
                    placeholder="e.g. Higher education, Better opportunity..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Initial HR Remarks
                  </label>
                  <textarea
                    value={initiateRemarks}
                    onChange={(e) => setInitiateRemarks(e.target.value)}
                    placeholder="Provide any context for the exit handover..."
                    rows={2}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsInitiateModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUpdating}
                    className="px-4 py-2 text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700 rounded-lg transition disabled:opacity-50"
                  >
                    {isUpdating ? "Initiating..." : "Initiate Exit Process"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── STAGE TRANSITION CONFIRMATION MODAL ── */}
        {isTransitionModalOpen && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-2xs flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-2">
                  <ArrowRight className="w-4 h-4 text-teal-600" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Confirm Stage Transition
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsTransitionModalOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4 text-xs">
                <p className="text-slate-600">
                  You are about to transition this employee to{" "}
                  <strong className="text-slate-900 capitalize">
                    {transitionTarget?.replace("_", " ")}
                  </strong>
                  .
                </p>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Transition Remarks / Justification *
                  </label>
                  <textarea
                    value={transitionReason}
                    onChange={(e) => setTransitionReason(e.target.value)}
                    placeholder="Enter audit justification for this stage change..."
                    rows={3}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                    required
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsTransitionModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleStageTransition}
                    disabled={isUpdating}
                    className="px-4 py-2 text-xs font-semibold bg-teal-600 text-white hover:bg-teal-700 rounded-lg transition disabled:opacity-50"
                  >
                    {isUpdating ? "Processing..." : "Confirm Transition"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// ── KANBAN CARD SUBCOMPONENT ──
function KanbanCard({
  item,
  isSelected,
  onSelect,
  onAction,
  actionLabel,
  actionColor,
  isReady = true,
  isFinalized = false,
}: {
  item: NonNullable<
    ReturnType<typeof useQuery<typeof api.offboarding.listOffboardingKanban>>
  >[number];
  isSelected: boolean;
  onSelect: () => void;
  onAction: () => void;
  actionLabel: string;
  actionColor: string;
  isReady?: boolean;
  isFinalized?: boolean;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`p-4 rounded-xl border bg-white shadow-2xs transition cursor-pointer hover:shadow-md flex flex-col justify-between space-y-3 ${
        isSelected
          ? "border-teal-500 ring-2 ring-teal-500/10"
          : "border-slate-200"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-bold text-slate-900 text-xs sm:text-sm">
            {item.employeeName}
          </h3>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
            <span className="font-medium text-slate-600">
              {item.employeeIdNumber}
            </span>
            <span>•</span>
            <span>{item.department}</span>
          </div>
        </div>

        <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-slate-100 text-slate-700 capitalize shrink-0">
          {item.separationMode}
        </span>
      </div>

      {/* Date & Notice details */}
      <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-50 p-2 rounded-lg border border-slate-100">
        <div>
          <span className="text-slate-400 block">Resigned:</span>
          <span className="font-medium text-slate-700">
            {item.resignationDate}
          </span>
        </div>
        <div>
          <span className="text-slate-400 block">LWD:</span>
          <span className="font-bold text-slate-800">
            {item.lastWorkingDay}
          </span>
        </div>
      </div>

      {/* Clearance Progress Bar */}
      <div>
        <div className="flex items-center justify-between text-[11px] mb-1">
          <span className="text-slate-500">Department NOC:</span>
          <span className="font-bold text-slate-700">
            {item.clearanceProgress.completed} / {item.clearanceProgress.total}{" "}
            Done ({item.clearanceProgress.percent}%)
          </span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              item.clearanceProgress.blocked > 0
                ? "bg-rose-500"
                : item.clearanceProgress.percent === 100
                  ? "bg-emerald-500"
                  : "bg-amber-500"
            }`}
            style={{ width: `${item.clearanceProgress.percent}%` }}
          />
        </div>
      </div>

      {/* Action / Transition Button */}
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
        <span className="text-[11px] text-teal-700 font-semibold hover:underline">
          View Details →
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (!isFinalized) onAction();
          }}
          disabled={!isReady || isFinalized}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 shadow-2xs disabled:opacity-50 ${actionColor}`}
        >
          <span>{actionLabel}</span>
        </button>
      </div>
    </div>
  );
}
