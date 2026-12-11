"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import {
  ChevronDown,
  ChevronRight,
  Filter,
  Plus,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { WorkflowHeader } from "../../workflow-header";

const WORKFLOW_TYPES = [
  "Leave",
  "Leave Comp Off",
  "Leave Cancel",
  "Help Desk",
  "Restricted Holiday Leave",
  "Employee Onboarding",
  "Resignation",
  "Confirmation",
  "Request Hub",
  "Loan",
  "Event",
];

const APPLICATION_ACTIONS = ["Approve & Forward", "Approve", "Reject"];

interface LevelConfigItem {
  levelIndex: number;
  reviewerTypeId: string;
  reviewerTypeTitle: string;
  actions: string[];
  autoForwardDueDays?: number;
  tasksCount?: number;
}

export default function WorkflowLevelsPage() {
  const { current: workspaceId } = useWorkspace();
  const [tab, setTab] = useState<"active" | "closed">("active");
  const [search, setSearch] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterWorkflowType, setFilterWorkflowType] = useState("All");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Wizard state
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [editingPolicyId, setEditingPolicyId] =
    useState<Id<"workflowPolicies"> | null>(null);

  const [workflowType, setWorkflowType] = useState("Leave");
  const [policyName, setPolicyName] = useState("");
  const [policyDescription, setPolicyDescription] = useState("");
  const [requestType, setRequestType] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("All Current Employees");
  const [initiator, setInitiator] = useState("Employee");
  const [totalLevels, setTotalLevels] = useState(1);
  const [levelsConfig, setLevelsConfig] = useState<LevelConfigItem[]>([
    {
      levelIndex: 1,
      reviewerTypeId: "MANAGER",
      reviewerTypeTitle: "Manager",
      actions: ["Approve", "Reject"],
      autoForwardDueDays: 0,
      tasksCount: 0,
    },
  ]);
  const [escalationDays, setEscalationDays] = useState<number>(3);
  const [canReopen, setCanReopen] = useState(false);
  const [autoClose, setAutoClose] = useState(false);
  const [autoCloseDays, setAutoCloseDays] = useState<number>(7);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const policies = useQuery(
    api.workflowEngine.listWorkflowPolicies,
    workspaceId
      ? {
          workspaceId,
          tab,
          workflowType: filterWorkflowType,
          search,
        }
      : "skip",
  );
  const reviewerTypes = useQuery(
    api.workflowEngine.listReviewerTypes,
    workspaceId ? { workspaceId, status: "Active" } : "skip",
  );

  const savePolicy = useMutation(api.workflowEngine.saveWorkflowPolicy);
  const updatePolicyStatus = useMutation(
    api.workflowEngine.updateWorkflowPolicyStatus,
  );
  const deletePolicy = useMutation(api.workflowEngine.deleteWorkflowPolicy);

  const openWizardNew = () => {
    setEditingPolicyId(null);
    setWizardStep(1);
    setWorkflowType("Leave");
    setPolicyName("");
    setPolicyDescription("");
    setRequestType("");
    setEmployeeFilter("All Current Employees");
    setInitiator("Employee");
    setTotalLevels(1);
    setLevelsConfig([
      {
        levelIndex: 1,
        reviewerTypeId: "MANAGER",
        reviewerTypeTitle: "Manager",
        actions: ["Approve", "Reject"],
        autoForwardDueDays: 0,
        tasksCount: 0,
      },
    ]);
    setEscalationDays(3);
    setCanReopen(false);
    setAutoClose(false);
    setAutoCloseDays(7);
    setErrorMsg(null);
    setWizardOpen(true);
  };

  const openWizardEdit = (p: NonNullable<typeof policies>[number]) => {
    setEditingPolicyId(p._id);
    setWizardStep(1);
    setWorkflowType(p.workflowType);
    setPolicyName(p.policyName);
    setPolicyDescription(p.policyDescription ?? "");
    setRequestType(p.requestType ?? "");
    setEmployeeFilter(p.employeeFilter);
    setInitiator(p.initiator);
    setTotalLevels(p.totalLevels);
    setLevelsConfig(p.levelsConfig);
    setEscalationDays(p.escalationDays ?? 3);
    setCanReopen(Boolean(p.canReopen));
    setAutoClose(Boolean(p.autoClose));
    setAutoCloseDays(p.autoCloseDays ?? 7);
    setErrorMsg(null);
    setWizardOpen(true);
  };

  const handleTotalLevelsChange = (count: number) => {
    setTotalLevels(count);
    const next: LevelConfigItem[] = [];
    for (let i = 1; i <= count; i++) {
      const existing = levelsConfig.find((l) => l.levelIndex === i);
      next.push(
        existing ?? {
          levelIndex: i,
          reviewerTypeId: "MANAGER",
          reviewerTypeTitle: "Manager",
          actions:
            i < count ? ["Approve & Forward", "Reject"] : ["Approve", "Reject"],
          autoForwardDueDays: 0,
          tasksCount: 0,
        },
      );
    }
    setLevelsConfig(next);
  };

  const handleSavePolicy = async (targetStatus: "draft" | "active") => {
    if (!workspaceId) return;
    if (!policyName.trim()) {
      setErrorMsg("Policy Name is required");
      setWizardStep(1);
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      await savePolicy({
        workspaceId,
        policyId: editingPolicyId ?? undefined,
        workflowType,
        policyName: policyName.trim(),
        policyDescription: policyDescription.trim() || undefined,
        requestType: requestType.trim() || undefined,
        employeeFilter,
        initiator,
        totalLevels,
        levelsConfig,
        escalationDays,
        canReopen,
        autoClose,
        autoCloseDays,
        status: targetStatus,
      });
      setWizardOpen(false);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save policy");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <WorkflowHeader
        currentModule="setup"
        currentPageTitle="Workflow Levels"
      />

      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-16">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Link href="/admin" className="hover:text-slate-800">
            Home
          </Link>
          <span>&gt;</span>
          <span className="font-semibold text-slate-900">Workflow Levels</span>
        </div>

        {!wizardOpen ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-2">
              <div className="flex items-center gap-4 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setTab("active")}
                  className={`pb-2 border-b-2 cursor-pointer ${
                    tab === "active"
                      ? "border-sky-600 text-sky-700 font-semibold"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Active
                </button>
                <button
                  type="button"
                  onClick={() => setTab("closed")}
                  className={`pb-2 border-b-2 cursor-pointer ${
                    tab === "closed"
                      ? "border-sky-600 text-sky-700 font-semibold"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Closed
                </button>
              </div>

              <button
                type="button"
                onClick={openWizardNew}
                className="inline-flex items-center gap-1.5 rounded bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Workflow Level</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative w-64">
                <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search Policy"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs outline-none focus:border-sky-500"
                />
              </div>
              <button
                type="button"
                onClick={() => setFilterOpen(!filterOpen)}
                className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Filter className="h-3.5 w-3.5" />
                <span>Filter</span>
              </button>
            </div>

            {filterOpen && (
              <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs flex items-end gap-4 text-xs">
                <div>
                  <label className="block text-slate-500 mb-1">Workflow Type</label>
                  <select
                    value={filterWorkflowType}
                    onChange={(e) => setFilterWorkflowType(e.target.value)}
                    className="rounded border border-slate-300 px-3 py-1.5 outline-none"
                  >
                    <option value="All">All</option>
                    {WORKFLOW_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => setFilterWorkflowType("All")}
                  className="rounded border border-slate-300 px-3 py-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Reset
                </button>
              </div>
            )}

            <div className="space-y-2.5">
              {!policies || policies.length === 0 ? (
                <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
                  {tab === "closed"
                    ? "Nothing to show! Seems your workflow policy is still active. Once closed, it will show up here."
                    : "No workflow policies configured. Click \"Add Workflow Level\" to create one."}
                </div>
              ) : (
                policies.map((p) => {
                  const isExpanded = expandedId === p._id;
                  return (
                    <div
                      key={p._id}
                      className="rounded-lg border border-slate-200 bg-white shadow-2xs"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : p._id)}
                        className="flex w-full items-center justify-between px-4 py-3 text-left text-xs cursor-pointer hover:bg-slate-50/60"
                      >
                        <div className="flex items-center gap-3">
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4 text-slate-400" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-slate-400" />
                          )}
                          <div>
                            <div className="font-semibold text-slate-900">
                              {p.policyName}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Workflow Type: {p.workflowType} · Reviewer Level:{" "}
                              {p.totalLevels} Level{p.totalLevels > 1 ? "s" : ""}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                              p.status === "active"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : p.status === "draft"
                                  ? "bg-amber-50 text-amber-700 border border-amber-200"
                                  : "bg-slate-100 text-slate-600 border border-slate-200"
                            }`}
                          >
                            {p.status}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {new Date(p.updatedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/50 px-4 py-2.5 text-xs">
                          <button
                            type="button"
                            onClick={() => openWizardEdit(p)}
                            className="rounded border border-slate-300 bg-white px-3 py-1 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            View Details
                          </button>
                          {p.status === "draft" && (
                            <button
                              type="button"
                              onClick={() =>
                                workspaceId &&
                                updatePolicyStatus({
                                  workspaceId,
                                  policyId: p._id,
                                  status: "active",
                                })
                              }
                              className="rounded border border-emerald-300 bg-white px-3 py-1 font-medium text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                            >
                              Activate
                            </button>
                          )}
                          {p.status === "active" && (
                            <button
                              type="button"
                              onClick={() =>
                                workspaceId &&
                                updatePolicyStatus({
                                  workspaceId,
                                  policyId: p._id,
                                  status: "closed",
                                })
                              }
                              className="rounded border border-amber-300 bg-white px-3 py-1 font-medium text-amber-700 hover:bg-amber-50 cursor-pointer"
                            >
                              Disable
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              workspaceId &&
                              deletePolicy({ workspaceId, policyId: p._id })
                            }
                            className="rounded border border-rose-300 bg-white px-3 py-1 font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Left Sidebar: Steps + Summary */}
            <div className="space-y-4">
              <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-2 text-xs">
                {[
                  { num: 1 as const, label: "1. General Settings" },
                  { num: 2 as const, label: "2. Workflow Levels" },
                  { num: 3 as const, label: "3. Workflow Policy" },
                ].map((s) => (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => setWizardStep(s.num)}
                    className={`w-full rounded px-3 py-2 text-left font-medium cursor-pointer ${
                      wizardStep === s.num
                        ? "bg-sky-50 text-sky-700 border border-sky-200 font-semibold"
                        : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs space-y-2">
                <div className="font-semibold text-slate-900">Summary:</div>
                <div>
                  <span className="text-slate-500">Workflow Type:</span>{" "}
                  <span className="font-medium">{workflowType}</span>
                </div>
                <div>
                  <span className="text-slate-500">Policy Name:</span>{" "}
                  <span className="font-medium">{policyName || "—"}</span>
                </div>
                <div>
                  <span className="text-slate-500">Employee Filter:</span>{" "}
                  <span className="font-medium">{employeeFilter}</span>
                </div>
                <div>
                  <span className="text-slate-500">Levels:</span>{" "}
                  <span className="font-medium">{totalLevels}</span>
                </div>
              </div>
            </div>

            {/* Right Main Form */}
            <div className="lg:col-span-3 rounded-lg border border-slate-200 bg-white p-6 space-y-5 text-xs">
              {errorMsg && (
                <div className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">
                  {errorMsg}
                </div>
              )}

              {wizardStep === 1 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-900">
                    1. General Settings
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        Workflow Type *
                      </label>
                      <select
                        value={workflowType}
                        onChange={(e) => setWorkflowType(e.target.value)}
                        className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-sky-500"
                      >
                        {WORKFLOW_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        Policy Name *
                      </label>
                      <input
                        type="text"
                        placeholder="Enter Policy Name"
                        value={policyName}
                        onChange={(e) => setPolicyName(e.target.value)}
                        className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      Policy Description
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Enter Description"
                      value={policyDescription}
                      onChange={(e) => setPolicyDescription(e.target.value)}
                      className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-sky-500"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        Employee Filter *
                      </label>
                      <select
                        value={employeeFilter}
                        onChange={(e) => setEmployeeFilter(e.target.value)}
                        className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-sky-500"
                      >
                        <option value="All Current Employees">
                          All Current Employees
                        </option>
                        <option value="Confirmed Employees">
                          Confirmed Employees
                        </option>
                        <option value="Probation Employees">
                          Probation Employees
                        </option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        Request Type (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g., Travel Request"
                        value={requestType}
                        onChange={(e) => setRequestType(e.target.value)}
                        className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {wizardStep === 2 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-900">
                    2. Workflow Levels
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        Workflow Initiator *
                      </label>
                      <select
                        value={initiator}
                        onChange={(e) => setInitiator(e.target.value)}
                        className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-sky-500"
                      >
                        <option value="Employee">Employee</option>
                        <option value="Manager">Manager</option>
                        <option value="Admin">Admin</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        Reviewer Levels
                      </label>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => handleTotalLevelsChange(n)}
                            className={`rounded border px-3 py-1.5 font-medium cursor-pointer ${
                              totalLevels === n
                                ? "border-sky-600 bg-sky-50 text-sky-700"
                                : "border-slate-300 text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            {n} Level{n > 1 ? "s" : ""}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {levelsConfig.map((lvl, idx) => (
                      <div
                        key={lvl.levelIndex}
                        className="rounded border border-slate-200 bg-slate-50/50 p-4 space-y-3"
                      >
                        <div className="font-semibold text-slate-800">
                          Reviewer Level {lvl.levelIndex} *
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-slate-600 mb-1">
                              Reviewer Type
                            </label>
                            <select
                              value={lvl.reviewerTypeTitle}
                              onChange={(e) => {
                                const val = e.target.value;
                                const match = (reviewerTypes ?? []).find(
                                  (r) => r.typeName === val,
                                );
                                const next = [...levelsConfig];
                                next[idx] = {
                                  ...lvl,
                                  reviewerTypeId: match?._id ?? val,
                                  reviewerTypeTitle: val,
                                };
                                setLevelsConfig(next);
                              }}
                              className="w-full rounded border border-slate-300 bg-white px-3 py-1.5 outline-none"
                            >
                              <option value="Manager">Manager</option>
                              <option value="Manager's Manager">
                                Manager&apos;s Manager
                              </option>
                              <option value="HR Admin">HR Admin</option>
                              {(reviewerTypes ?? []).map((rt) => (
                                <option key={rt._id} value={rt.typeName}>
                                  {rt.typeName}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-slate-600 mb-1">
                              Auto-forward Due Days
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={lvl.autoForwardDueDays ?? 0}
                              onChange={(e) => {
                                const next = [...levelsConfig];
                                next[idx] = {
                                  ...lvl,
                                  autoForwardDueDays: Number(e.target.value) || 0,
                                };
                                setLevelsConfig(next);
                              }}
                              className="w-full rounded border border-slate-300 bg-white px-3 py-1.5 outline-none"
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-4">
                          <span className="text-slate-600">
                            Application Actions:
                          </span>
                          {APPLICATION_ACTIONS.map((act) => {
                            const checked = lvl.actions.includes(act);
                            return (
                              <label
                                key={act}
                                className="inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => {
                                    const next = [...levelsConfig];
                                    const nextActions = checked
                                      ? lvl.actions.filter((a) => a !== act)
                                      : [...lvl.actions, act];
                                    next[idx] = { ...lvl, actions: nextActions };
                                    setLevelsConfig(next);
                                  }}
                                />
                                <span>{act}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {wizardStep === 3 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-900">
                    3. Workflow Policy
                  </h3>
                  <div className="rounded border border-slate-200 p-4 space-y-3">
                    <div className="font-semibold text-slate-800">
                      A. Workflow Settings — Escalation
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">
                        Escalation Duration (Only for final reviewer, in days)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={escalationDays}
                        onChange={(e) =>
                          setEscalationDays(Number(e.target.value) || 0)
                        }
                        className="w-32 rounded border border-slate-300 px-3 py-1.5 outline-none"
                      />
                    </div>
                  </div>
                  <div className="rounded border border-slate-200 p-4 space-y-2.5">
                    <div className="font-semibold text-slate-800">
                      Initiator Actions
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={canReopen}
                        onChange={(e) => setCanReopen(e.target.checked)}
                      />
                      <span>Initiator can reopen the workflow.</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoClose}
                        onChange={(e) => setAutoClose(e.target.checked)}
                      />
                      <span>Enable auto close.</span>
                    </label>
                    {autoClose && (
                      <div className="flex items-center gap-2 pl-6">
                        <span>Auto-close after</span>
                        <input
                          type="number"
                          min={1}
                          value={autoCloseDays}
                          onChange={(e) =>
                            setAutoCloseDays(Number(e.target.value) || 1)
                          }
                          className="w-20 rounded border border-slate-300 px-2 py-1 outline-none"
                        />
                        <span>day(s)</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setWizardOpen(false)}
                  className="rounded border border-slate-300 px-4 py-1.5 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <div className="flex items-center gap-2">
                  {wizardStep > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setWizardStep((wizardStep - 1) as 1 | 2 | 3)
                      }
                      className="rounded border border-slate-300 px-4 py-1.5 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Go Back
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSavePolicy("draft")}
                    className="rounded border border-sky-600 px-4 py-1.5 font-semibold text-sky-700 hover:bg-sky-50 cursor-pointer"
                  >
                    Save Policy
                  </button>
                  {wizardStep < 3 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setWizardStep((wizardStep + 1) as 1 | 2 | 3)
                      }
                      className="rounded bg-sky-600 px-4 py-1.5 font-semibold text-white hover:bg-sky-700 cursor-pointer"
                    >
                      Next
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleSavePolicy("active")}
                      className="rounded bg-emerald-600 px-4 py-1.5 font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      Review and Submit
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
