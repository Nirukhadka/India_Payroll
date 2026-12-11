"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { WorkforceHeader } from "../workforce-header";

export default function LeaveTypeReviewerPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const [activeTab, setActiveTab] = useState<"reviewers" | "config">(
    "reviewers",
  );

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );
  const rows = useQuery(
    api.workforceAdmin.listLeaveReviewers,
    workspaceId ? { workspaceId } : "skip",
  );
  const saveReviewer = useMutation(api.workforceAdmin.saveLeaveReviewer);
  const deleteReviewer = useMutation(api.workforceAdmin.deleteLeaveReviewer);

  const [showAdd, setShowAdd] = useState(false);
  const [leaveScheme, setLeaveScheme] = useState("General Leave Scheme");
  const [leaveType, setLeaveType] = useState("Casual Leave");
  const [reviewer1Id, setReviewer1Id] = useState("");
  const [reviewer2Id, setReviewer2Id] = useState("");
  const [provider, setProvider] = useState("Reporting Manager");
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId) return;
    setSaving(true);
    try {
      await saveReviewer({
        workspaceId,
        leaveScheme,
        leaveType,
        reviewer1Id: (reviewer1Id || undefined) as Id<"employees"> | undefined,
        reviewer2Id: (reviewer2Id || undefined) as Id<"employees"> | undefined,
        provider,
      });
      toast.success("Leave reviewer configuration saved.");
      setShowAdd(false);
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to save reviewer.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <WorkforceHeader
        currentCategory="admin-tools"
        currentPageTitle="Leave Type Reviewer"
      />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        <div className="flex items-center justify-between border-b border-slate-200 px-1">
          <div className="flex gap-6">
            <button
              type="button"
              onClick={() => setActiveTab("reviewers")}
              className={`pb-2.5 text-xs font-semibold border-b-2 ${
                activeTab === "reviewers"
                  ? "border-[#3557CA] text-[#3557CA]"
                  : "border-transparent text-slate-500"
              }`}
            >
              Reviewers
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("config")}
              className={`pb-2.5 text-xs font-semibold border-b-2 ${
                activeTab === "config"
                  ? "border-[#3557CA] text-[#3557CA]"
                  : "border-transparent text-slate-500"
              }`}
            >
              Config
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="mb-2 inline-flex items-center gap-1.5 rounded-lg bg-[#3557CA] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8]"
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Leave Scheme</th>
                <th className="px-4 py-2.5 font-semibold">Leave Type</th>
                {activeTab === "reviewers" ? (
                  <>
                    <th className="px-4 py-2.5 font-semibold">Reviewer 1</th>
                    <th className="px-4 py-2.5 font-semibold">Reviewer 2</th>
                  </>
                ) : (
                  <th className="px-4 py-2.5 font-semibold">
                    Reviewer Provider
                  </th>
                )}
                <th className="px-4 py-2.5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows === undefined ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center">
                    <Loader2 className="h-5 w-5 animate-spin text-blue-600 mx-auto" />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400">
                    No reviewer overrides configured. Default reviewer is the
                    employee&apos;s reporting manager.
                  </td>
                </tr>
              ) : (
                rows.map((r: any) => (
                  <tr key={r._id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-2.5 font-medium text-slate-800">
                      {r.leaveScheme}
                    </td>
                    <td className="px-4 py-2.5">{r.leaveType}</td>
                    {activeTab === "reviewers" ? (
                      <>
                        <td className="px-4 py-2.5">{r.reviewer1Name}</td>
                        <td className="px-4 py-2.5">{r.reviewer2Name}</td>
                      </>
                    ) : (
                      <td className="px-4 py-2.5">{r.provider}</td>
                    )}
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          workspaceId &&
                          deleteReviewer({ workspaceId, id: r._id })
                        }
                        className="text-slate-400 hover:text-red-600 p-1"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Add Leave Type Reviewer
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Leave Scheme
                </label>
                <input
                  type="text"
                  value={leaveScheme}
                  onChange={(e) => setLeaveScheme(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Leave Type
                </label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
                >
                  <option value="Casual Leave">Casual Leave</option>
                  <option value="Sick Leave">Sick Leave</option>
                  <option value="Earned Leave">Earned Leave</option>
                  <option value="Restricted Holiday">Restricted Holiday</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Reviewer 1
                </label>
                <select
                  value={reviewer1Id}
                  onChange={(e) => setReviewer1Id(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
                >
                  <option value="">Reporting Manager (Default)</option>
                  {(employees ?? []).map((emp: any) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.firstName} {emp.lastName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Reviewer 2 (Optional)
                </label>
                <select
                  value={reviewer2Id}
                  onChange={(e) => setReviewer2Id(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
                >
                  <option value="">None</option>
                  {(employees ?? []).map((emp: any) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.firstName} {emp.lastName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Reviewer Provider
                </label>
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
                >
                  <option value="Reporting Manager">Reporting Manager</option>
                  <option value="Custom Override">Custom Override</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
