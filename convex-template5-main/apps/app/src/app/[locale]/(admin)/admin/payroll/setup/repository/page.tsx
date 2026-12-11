"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PayrollHeader } from "../../payroll-header";

const GROUPS = ["NET PAY", "CALCULATION FIELDS", "EMPLOYEE WORKDAYS"];

export default function PayrollRepositoryPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;

  const components = useQuery(
    api.payrollSetup.listRepositoryComponents,
    workspaceId ? { workspaceId } : "skip",
  );
  const saveComp = useMutation(api.payrollSetup.saveRepositoryComponent);
  const deleteComp = useMutation(api.payrollSetup.deleteRepositoryComponent);

  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] =
    useState<Id<"payrollRepositoryComponents"> | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [salaryType, setSalaryType] = useState<"Income" | "Deduction" | "Others">("Income");
  const [parentGroup, setParentGroup] = useState("NET PAY");
  const [isTaxable, setIsTaxable] = useState(true);
  const [isPfApplicable, setIsPfApplicable] = useState(false);
  const [isEsiApplicable, setIsEsiApplicable] = useState(false);
  const [showInPayslip, setShowInPayslip] = useState(true);
  const [saving, setSaving] = useState(false);

  const filtered = (components ?? []).filter(
    (c) =>
      !search.trim() ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.code.toLowerCase().includes(search.toLowerCase()),
  );

  const loadIntoForm = (c: NonNullable<typeof components>[number]) => {
    setSelectedId(c._id);
    setCode(c.code);
    setName(c.name);
    setDescription(c.description ?? "");
    setSalaryType(c.salaryType);
    setParentGroup(c.parentGroup);
    setIsTaxable(c.isTaxable);
    setIsPfApplicable(c.isPfApplicable);
    setIsEsiApplicable(c.isEsiApplicable);
    setShowInPayslip(c.showInPayslip);
  };

  const resetForm = () => {
    setSelectedId(null);
    setCode("");
    setName("");
    setDescription("");
    setSalaryType("Income");
    setParentGroup("NET PAY");
    setIsTaxable(true);
    setIsPfApplicable(false);
    setIsEsiApplicable(false);
    setShowInPayslip(true);
  };

  const handleSave = async () => {
    if (!workspaceId) return;
    if (!name.trim() || !code.trim()) {
      toast.error("Component Code and Name are required");
      return;
    }
    setSaving(true);
    try {
      await saveComp({
        workspaceId,
        componentId: selectedId ?? undefined,
        code: code.trim(),
        name: name.trim(),
        description: description.trim() || undefined,
        salaryType,
        parentGroup,
        sortOrder: (components?.length ?? 0) + 1,
        isTaxable,
        isPfApplicable,
        isEsiApplicable,
        showInPayslip,
      });
      toast.success("Repository component saved.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <PayrollHeader currentTab="setup" currentSubTitle="Payroll Repository" />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-16">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-64">
            <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search Component"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 rounded bg-[#3557CA] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Child
            </button>
            {selectedId && (
              <button
                type="button"
                onClick={async () => {
                  if (!workspaceId || !selectedId) return;
                  await deleteComp({ workspaceId, componentId: selectedId });
                  resetForm();
                  toast.success("Component deleted.");
                }}
                className="inline-flex items-center gap-1 rounded border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Component Tree */}
          <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 text-xs">
            <div className="font-bold text-slate-900 border-b border-slate-100 pb-2">
              Component Tree
            </div>
            {GROUPS.map((grp) => {
              const items = filtered.filter((c) => c.parentGroup === grp);
              return (
                <div key={grp} className="space-y-1">
                  <div className="font-semibold text-slate-700">{grp}</div>
                  {items.length === 0 ? (
                    <div className="pl-3 text-[11px] text-slate-400">
                      No components
                    </div>
                  ) : (
                    items.map((c) => (
                      <button
                        key={c._id}
                        type="button"
                        onClick={() => loadIntoForm(c)}
                        className={`block w-full rounded px-3 py-1.5 text-left cursor-pointer ${
                          selectedId === c._id
                            ? "bg-sky-50 text-sky-700 font-semibold"
                            : "text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {c.name} ({c.code})
                      </button>
                    ))
                  )}
                </div>
              );
            })}
          </div>

          {/* Detail Form */}
          <div className="lg:col-span-2 rounded-lg border border-slate-200 bg-white p-6 space-y-4 text-xs">
            <h3 className="text-sm font-bold text-slate-900">
              {selectedId ? "Edit Component" : "New Component"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Code *
                </label>
                <input
                  type="text"
                  placeholder="e.g., BASIC"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 outline-none"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g., Basic Salary"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 outline-none"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Salary Type
                </label>
                <select
                  value={salaryType}
                  onChange={(e) =>
                    setSalaryType(
                      e.target.value as "Income" | "Deduction" | "Others",
                    )
                  }
                  className="w-full rounded border border-slate-300 px-3 py-2 outline-none"
                >
                  <option value="Income">Income</option>
                  <option value="Deduction">Deduction</option>
                  <option value="Others">Others</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Parent Group
                </label>
                <select
                  value={parentGroup}
                  onChange={(e) => setParentGroup(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 outline-none"
                >
                  {GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-5 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isTaxable}
                  onChange={(e) => setIsTaxable(e.target.checked)}
                />
                <span>Taxable</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPfApplicable}
                  onChange={(e) => setIsPfApplicable(e.target.checked)}
                />
                <span>PF Applicable</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isEsiApplicable}
                  onChange={(e) => setIsEsiApplicable(e.target.checked)}
                />
                <span>ESI Applicable</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showInPayslip}
                  onChange={(e) => setShowInPayslip(e.target.checked)}
                />
                <span>Show in Payslip</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className="rounded border border-slate-300 px-4 py-1.5 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="rounded bg-[#3557CA] px-4 py-1.5 font-semibold text-white hover:bg-[#2a46a8] cursor-pointer"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
