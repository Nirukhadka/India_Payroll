"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { ChevronDown, ChevronRight, Filter, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { WorkflowHeader } from "../../workflow-header";

const ASSIGNMENT_TYPES = [
  "Self",
  "User",
  "Employee Specific",
  "Category Based Admin",
  "Employee",
  "GHR User",
  "Category Based",
  "Category Based Employee Group",
  "All Employees",
  "Manager",
  "Manager's Manager",
  "Named User",
];

export default function WorkflowReviewersTypesPage() {
  const { current: workspaceId } = useWorkspace();
  const [search, setSearch] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterAssignment, setFilterAssignment] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<Id<"workflowReviewerTypes"> | null>(null);
  const [title, setTitle] = useState("");
  const [assignmentType, setAssignmentType] = useState("");
  const [namedUserId, setNamedUserId] = useState("");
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
  const reviewerTypes = useQuery(
    api.workflowEngine.listReviewerTypes,
    workspaceId
      ? {
          workspaceId,
          search,
          assignmentType: filterAssignment,
          status: filterStatus,
        }
      : "skip",
  );

  const saveReviewerType = useMutation(api.workflowEngine.saveReviewerType);
  const toggleStatus = useMutation(api.workflowEngine.toggleReviewerTypeStatus);
  const deleteReviewerType = useMutation(api.workflowEngine.deleteReviewerType);

  const openAdd = () => {
    setEditingId(null);
    setTitle("");
    setAssignmentType("");
    setNamedUserId("");
    setErrorMsg(null);
    setModalOpen(true);
  };

  const openEdit = (rt: NonNullable<typeof reviewerTypes>[number]) => {
    setEditingId(rt._id);
    setTitle(rt.typeName);
    setAssignmentType(rt.assignmentType ?? "Manager");
    setNamedUserId(rt.namedUserId ?? "");
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!workspaceId) return;
    if (!title.trim()) {
      setErrorMsg("Please enter title");
      return;
    }
    if (!assignmentType) {
      setErrorMsg("Please select Assignment Type");
      return;
    }
    if (assignmentType === "Named User" && !namedUserId) {
      setErrorMsg("Please select a user");
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      await saveReviewerType({
        workspaceId,
        reviewerTypeId: editingId ?? undefined,
        title: title.trim(),
        assignmentType,
        namedUserId:
          assignmentType === "Named User" && namedUserId
            ? (namedUserId as Id<"employees">)
            : undefined,
      });
      setModalOpen(false);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save reviewer type");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <WorkflowHeader
        currentModule="setup"
        currentPageTitle="Workflow Reviewers Types"
      />

      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-16">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Link href="/admin" className="hover:text-slate-800">
            Home
          </Link>
          <span>&gt;</span>
          <span className="font-semibold text-slate-900">
            Workflow Reviewers Types
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="relative w-64">
              <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search"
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

          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Reviewer Type</span>
          </button>
        </div>

        {filterOpen && (
          <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs flex flex-wrap items-end gap-4 text-xs">
            <div>
              <label className="block text-slate-500 mb-1">Assignment Type</label>
              <select
                value={filterAssignment}
                onChange={(e) => setFilterAssignment(e.target.value)}
                className="rounded border border-slate-300 px-3 py-1.5 outline-none"
              >
                <option value="ALL">ALL</option>
                {ASSIGNMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Status</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="rounded border border-slate-300 px-3 py-1.5 outline-none"
              >
                <option value="ALL">ALL</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                setFilterAssignment("ALL");
                setFilterStatus("ALL");
              }}
              className="rounded border border-slate-300 px-3 py-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Reset
            </button>
          </div>
        )}

        <div className="space-y-2.5">
          {!reviewerTypes || reviewerTypes.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
              No reviewer types found. Click &ldquo;Add Reviewer Type&rdquo; to create one.
            </div>
          ) : (
            reviewerTypes.map((rt) => {
              const isExpanded = expandedId === rt._id;
              return (
                <div
                  key={rt._id}
                  className="rounded-lg border border-slate-200 bg-white shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : rt._id)}
                    className="flex w-full items-center justify-between px-4 py-3 text-left text-xs cursor-pointer hover:bg-slate-50/60"
                  >
                    <div className="flex items-center gap-3">
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-slate-400" />
                      )}
                      <div>
                        <div className="font-semibold text-slate-900">{rt.typeName}</div>
                        <div className="text-[11px] text-slate-500">
                          Assignment Type: {rt.assignmentType ?? rt.typeName}
                          {rt.namedUserName ? ` (${rt.namedUserName})` : ""}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                          rt.status === "active"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-slate-100 text-slate-600 border border-slate-200"
                        }`}
                      >
                        {rt.status}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(rt.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/50 px-4 py-2.5 text-xs">
                      <button
                        type="button"
                        onClick={() => openEdit(rt)}
                        className="rounded border border-slate-300 bg-white px-3 py-1 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          workspaceId &&
                          toggleStatus({
                            workspaceId,
                            reviewerTypeId: rt._id,
                            status: rt.status === "active" ? "inactive" : "active",
                          })
                        }
                        className="rounded border border-amber-300 bg-white px-3 py-1 font-medium text-amber-700 hover:bg-amber-50 cursor-pointer"
                      >
                        {rt.status === "active" ? "Deactivate" : "Activate"}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              {editingId ? "Edit Reviewer Type" : "Add Reviewer Type"}
            </h3>
            {errorMsg && (
              <div className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {errorMsg}
              </div>
            )}
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  placeholder="Enter Title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Assignment Type *
                </label>
                <select
                  value={assignmentType}
                  disabled={Boolean(editingId)}
                  onChange={(e) => setAssignmentType(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-sky-500 disabled:bg-slate-100"
                >
                  <option value="">Select</option>
                  {ASSIGNMENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              {assignmentType === "Named User" && (
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Select Named User *
                  </label>
                  <select
                    value={namedUserId}
                    onChange={(e) => setNamedUserId(e.target.value)}
                    className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-sky-500"
                  >
                    <option value="">Select</option>
                    {(employees ?? []).map((emp) => (
                      <option key={emp._id} value={emp._id}>
                        {emp.firstName} {emp.lastName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="flex items-center justify-between pt-2">
              {editingId ? (
                <button
                  type="button"
                  onClick={async () => {
                    if (workspaceId && editingId) {
                      await deleteReviewerType({
                        workspaceId,
                        reviewerTypeId: editingId,
                      });
                      setModalOpen(false);
                    }
                  }}
                  className="rounded border border-rose-300 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  Delete
                </button>
              ) : (
                <div />
              )}
              <div className="flex gap-2">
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
        </div>
      )}
    </div>
  );
}
