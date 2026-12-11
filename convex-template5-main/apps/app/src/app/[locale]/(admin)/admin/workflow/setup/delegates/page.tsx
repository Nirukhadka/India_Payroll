"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { Info, Plus, Trash2, Edit2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { WorkflowHeader } from "../../workflow-header";

const WORKFLOW_OPTIONS = [
  "All",
  "Confirmation",
  "Help Desk",
  "Leave",
  "Leave Cancel",
  "Leave Comp Off",
  "Letter Signature Approval",
  "Resignations",
  "Restricted Holiday Leave",
];

export default function WorkflowDelegatesPage() {
  const { current: workspaceId } = useWorkspace();
  const [showHelp, setShowHelp] = useState(true);
  const [filterEmployeeId, setFilterEmployeeId] = useState<string>("all");
  const [filterWorkflow, setFilterWorkflow] = useState<string>("Any");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<Id<"workflowDelegates"> | null>(null);

  const [employeeId, setEmployeeId] = useState<string>("");
  const [delegateEmployeeId, setDelegateEmployeeId] = useState<string>("");
  const [workflowType, setWorkflowType] = useState<string>("All");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && modalOpen) setModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );
  const delegates = useQuery(
    api.workflowEngine.listWorkflowDelegates,
    workspaceId
      ? {
          workspaceId,
          employeeId:
            filterEmployeeId !== "all"
              ? (filterEmployeeId as Id<"employees">)
              : undefined,
          workflowType: filterWorkflow,
        }
      : "skip",
  );

  const saveDelegate = useMutation(api.workflowEngine.saveWorkflowDelegate);
  const deleteDelegate = useMutation(api.workflowEngine.deleteWorkflowDelegate);

  const openAdd = () => {
    setEditingId(null);
    setEmployeeId("");
    setDelegateEmployeeId("");
    setWorkflowType("All");
    setStartDate("");
    setEndDate("");
    setErrorMsg(null);
    setModalOpen(true);
  };

  const openEdit = (d: NonNullable<typeof delegates>[number]) => {
    setEditingId(d._id);
    setEmployeeId(d.employeeId);
    setDelegateEmployeeId(d.delegateEmployeeId);
    setWorkflowType(d.workflowType);
    setStartDate(d.startDate);
    setEndDate(d.endDate);
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!workspaceId) return;
    if (!employeeId) {
      setErrorMsg("Please select a User");
      return;
    }
    if (!startDate) {
      setErrorMsg("Please specify the From Date");
      return;
    }
    if (!endDate) {
      setErrorMsg("Please specify the To Date");
      return;
    }
    if (!delegateEmployeeId) {
      setErrorMsg("Please select a Delegatee");
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      await saveDelegate({
        workspaceId,
        delegateId: editingId ?? undefined,
        employeeId: employeeId as Id<"employees">,
        delegateEmployeeId: delegateEmployeeId as Id<"employees">,
        workflowType,
        startDate,
        endDate,
      });
      setModalOpen(false);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save delegate");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <WorkflowHeader
        currentModule="setup"
        currentPageTitle="Workflow Delegates"
      />

      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-16">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Link href="/admin" className="hover:text-slate-800">
            Home
          </Link>
          <span>&gt;</span>
          <span className="font-semibold text-slate-900">Workflow Delegates</span>
        </div>

        {showHelp && (
          <div className="flex items-start justify-between gap-3 rounded border border-sky-200 bg-sky-50/70 px-4 py-3 text-xs text-slate-700">
            <div className="flex items-start gap-2.5">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
              <p>
                Delegate workflow approvals to another employee for a prospective date range.
                Active delegations automatically route pending approvals to the selected delegatee.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowHelp(false)}
              className="shrink-0 font-medium text-sky-700 hover:underline cursor-pointer"
            >
              Hide Help
            </button>
          </div>
        )}

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500">Employee:</span>
                <select
                  aria-label="Filter by Employee"
                  value={filterEmployeeId}
                  onChange={(e) => setFilterEmployeeId(e.target.value)}
                  className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-sky-500"
                >
                  <option value="all">All</option>
                  {(employees ?? []).map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.firstName} {emp.lastName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500">WorkFlow:</span>
                <select
                  aria-label="Filter by Workflow"
                  value={filterWorkflow}
                  onChange={(e) => setFilterWorkflow(e.target.value)}
                  className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-sky-500"
                >
                  <option value="Any">Any</option>
                  {WORKFLOW_OPTIONS.map((wf) => (
                    <option key={wf} value={wf}>
                      {wf}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 rounded bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add New</span>
            </button>
          </div>

          <div className="overflow-x-auto rounded border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">#</th>
                  <th className="px-3 py-2.5 font-semibold">Employee / User</th>
                  <th className="px-3 py-2.5 font-semibold">Work Flow</th>
                  <th className="px-3 py-2.5 font-semibold">From Date</th>
                  <th className="px-3 py-2.5 font-semibold">To Date</th>
                  <th className="px-3 py-2.5 font-semibold">Delegatee</th>
                  <th className="px-3 py-2.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!delegates || delegates.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-3 py-8 text-center text-slate-500">
                      No workflow delegates configured.
                    </td>
                  </tr>
                ) : (
                  delegates.map((d, idx) => (
                    <tr key={d._id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 text-slate-500">{idx + 1}</td>
                      <td className="px-3 py-2.5 font-medium text-slate-800">
                        {d.employeeName}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700">{d.workflowType}</td>
                      <td className="px-3 py-2.5 text-slate-700">{d.startDate}</td>
                      <td className="px-3 py-2.5 text-slate-700">{d.endDate}</td>
                      <td className="px-3 py-2.5 font-medium text-slate-800">
                        {d.delegateName}
                      </td>
                      <td className="px-3 py-2.5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => openEdit(d)}
                          className="inline-flex items-center gap-1 text-sky-600 hover:underline cursor-pointer"
                        >
                          <Edit2 className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            workspaceId &&
                            deleteDelegate({ workspaceId, delegateId: d._id })
                          }
                          className="inline-flex items-center gap-1 text-rose-600 hover:underline cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Delete</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="text-xs text-slate-500">
            Total Items: {delegates?.length ?? 0}
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              {editingId ? "Edit Workflow Delegate" : "Add Workflow Delegate"}
            </h3>
            {errorMsg && (
              <div className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {errorMsg}
              </div>
            )}
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  User *
                </label>
                <select
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-sky-500"
                >
                  <option value="">select an employee...</option>
                  {(employees ?? []).map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.firstName} {emp.lastName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Workflow
                </label>
                <select
                  value={workflowType}
                  onChange={(e) => setWorkflowType(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-sky-500"
                >
                  {WORKFLOW_OPTIONS.map((wf) => (
                    <option key={wf} value={wf}>
                      {wf}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    From Date *
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    To Date *
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-sky-500"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Delegatee *
                </label>
                <select
                  value={delegateEmployeeId}
                  onChange={(e) => setDelegateEmployeeId(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-sky-500"
                >
                  <option value="">select an employee...</option>
                  {(employees ?? []).map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.firstName} {emp.lastName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded border border-slate-300 px-4 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="rounded bg-sky-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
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
