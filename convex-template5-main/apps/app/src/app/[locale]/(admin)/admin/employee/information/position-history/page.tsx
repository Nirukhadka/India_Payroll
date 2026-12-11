"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { Briefcase, Loader2, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { EmployeeHeader } from "../../employee-header";

const CATEGORIES = [
  "Division",
  "Cost Center",
  "Grade",
  "Designation",
  "Location",
  "Department",
] as const;

export default function PositionHistoryPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );
  const [selectedEmpId, setSelectedEmpId] = useState<string>("");
  const effectiveEmpId = (selectedEmpId || employees?.[0]?._id) as
    | Id<"employees">
    | undefined;

  const history = useQuery(
    api.employeeInfo.listPositionHistory,
    workspaceId && effectiveEmpId
      ? { workspaceId, employeeId: effectiveEmpId }
      : "skip",
  );
  const addHistory = useMutation(api.employeeInfo.addPositionHistory);
  const deleteHistory = useMutation(api.employeeInfo.deletePositionHistory);

  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    value: "",
    effectiveDate: "",
    remarks: "",
  });

  if (employees === undefined) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
      </div>
    );
  }

  const openAddModal = (category: string) => {
    setActiveCategory(category);
    setError(null);
    setForm({ value: "", effectiveDate: "", remarks: "" });
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId || !effectiveEmpId || !activeCategory) return;
    setError(null);
    if (!form.value.trim() || !form.effectiveDate.trim()) {
      setError("Value and Effective Date are required.");
      return;
    }
    setSubmitting(true);
    try {
      await addHistory({
        workspaceId,
        employeeId: effectiveEmpId,
        category: activeCategory,
        value: form.value.trim(),
        effectiveDate: form.effectiveDate.trim(),
        remarks: form.remarks.trim() || undefined,
      });
      setActiveCategory(null);
    } catch (err: any) {
      setError(err?.message ?? "Failed to add position history");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: Id<"employeePositionHistory">) => {
    if (!workspaceId) return;
    await deleteHistory({ workspaceId, positionHistoryId: id });
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <EmployeeHeader
        currentCategory="information"
        currentPageTitle="Position History"
      />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold text-slate-600">
              Employee:
            </label>
            <select
              value={effectiveEmpId ?? ""}
              onChange={(e) => setSelectedEmpId(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
            >
              {(employees ?? []).map((emp: any) => (
                <option key={emp._id} value={emp._id}>
                  {emp.firstName} {emp.lastName} ({emp.employeeId})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {CATEGORIES.map((category) => {
            const items = (history ?? [])
              .filter((item: any) => item.category === category)
              .sort((a: any, b: any) =>
                b.effectiveDate.localeCompare(a.effectiveDate),
              );
            const latest = items[0];

            return (
              <div
                key={category}
                className="rounded-lg border border-[#E2E8F0] bg-white flex flex-col"
              >
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-[#3E5ECA]" />
                    <h3 className="text-sm font-semibold text-slate-800">
                      {category}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAddModal(category)}
                    className="inline-flex items-center gap-1 rounded-md bg-[#3E5ECA] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#324EB0]"
                  >
                    <Plus className="h-3 w-3" /> Add
                  </button>
                </div>

                <div className="p-4 flex-1 space-y-3">
                  {latest ? (
                    <div className="rounded-md bg-slate-50 border border-slate-100 p-3">
                      <div className="text-xs text-slate-500">Current</div>
                      <div className="text-sm font-semibold text-slate-900 mt-0.5">
                        {latest.value}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        Effective from {latest.effectiveDate}
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-400 italic py-2">
                      No {category.toLowerCase()} history recorded.
                    </div>
                  )}

                  {items.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        History ({items.length})
                      </div>
                      <div className="divide-y divide-slate-100 max-h-40 overflow-y-auto">
                        {items.map((item: any) => (
                          <div
                            key={item._id}
                            className="py-2 flex items-start justify-between gap-2 text-xs"
                          >
                            <div>
                              <div className="font-medium text-slate-700">
                                {item.value}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {item.effectiveDate}
                                {item.remarks ? ` · ${item.remarks}` : ""}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDelete(item._id)}
                              className="text-slate-400 hover:text-red-600 p-1"
                              title="Delete"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {activeCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Add {activeCategory}
              </h3>
              <button
                type="button"
                onClick={() => setActiveCategory(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-5 space-y-4">
              {error && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {activeCategory} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.value}
                  onChange={(e) => setForm({ ...form, value: e.target.value })}
                  placeholder={`Enter ${activeCategory.toLowerCase()}`}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-[#3E5ECA] focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Effective Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={form.effectiveDate}
                  onChange={(e) =>
                    setForm({ ...form, effectiveDate: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-[#3E5ECA] focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Remarks
                </label>
                <textarea
                  value={form.remarks}
                  onChange={(e) =>
                    setForm({ ...form, remarks: e.target.value })
                  }
                  rows={2}
                  placeholder="Optional remarks"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-[#3E5ECA] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveCategory(null)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-[#3E5ECA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#324EB0] disabled:opacity-50"
                >
                  {submitting ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
