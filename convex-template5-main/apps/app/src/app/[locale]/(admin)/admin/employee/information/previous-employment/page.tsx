"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { Building2, Loader2, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { EmployeeHeader } from "../../employee-header";

export default function PreviousEmploymentPage() {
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

  const records = useQuery(
    api.employeeInfo.listPreviousEmployment,
    workspaceId && effectiveEmpId
      ? { workspaceId, employeeId: effectiveEmpId }
      : "skip",
  );
  const addRecord = useMutation(api.employeeInfo.addPreviousEmployment);
  const deleteRecord = useMutation(api.employeeInfo.deletePreviousEmployment);

  const [showAdd, setShowAdd] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    companyName: "",
    designation: "",
    fromDate: "",
    toDate: "",
    relevantExperienceYears: "0",
    otherExperienceYears: "0",
    remarks: "",
  });

  if (employees === undefined) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
      </div>
    );
  }

  const relevantExp = (records ?? []).reduce(
    (sum: number, r: any) => sum + (r.relevantExperienceYears || 0),
    0,
  );
  const otherExp = (records ?? []).reduce(
    (sum: number, r: any) => sum + (r.otherExperienceYears || 0),
    0,
  );
  const totalExp = relevantExp + otherExp;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId || !effectiveEmpId) return;
    setError(null);

    if (
      !form.companyName.trim() ||
      !form.designation.trim() ||
      !form.fromDate.trim() ||
      !form.toDate.trim()
    ) {
      setError("Company Name, Designation, From Date, and To Date are required.");
      return;
    }
    if (form.toDate < form.fromDate) {
      setError("To Date must be on or after From Date.");
      return;
    }

    const rel = Number.parseFloat(form.relevantExperienceYears) || 0;
    const oth = Number.parseFloat(form.otherExperienceYears) || 0;
    if (rel < 0 || oth < 0) {
      setError("Experience years cannot be negative.");
      return;
    }

    setSubmitting(true);
    try {
      await addRecord({
        workspaceId,
        employeeId: effectiveEmpId,
        companyName: form.companyName.trim(),
        designation: form.designation.trim(),
        fromDate: form.fromDate.trim(),
        toDate: form.toDate.trim(),
        relevantExperienceYears: rel,
        otherExperienceYears: oth,
        remarks: form.remarks.trim() || undefined,
      });
      setShowAdd(false);
      setForm({
        companyName: "",
        designation: "",
        fromDate: "",
        toDate: "",
        relevantExperienceYears: "0",
        otherExperienceYears: "0",
        remarks: "",
      });
    } catch (err: any) {
      setError(err?.message ?? "Failed to add previous employment");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: Id<"employeePreviousEmployment">) => {
    if (!workspaceId) return;
    await deleteRecord({ workspaceId, previousEmploymentId: id });
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <EmployeeHeader
        currentCategory="information"
        currentPageTitle="Previous Employment"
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
          <button
            type="button"
            onClick={() => {
              setError(null);
              setShowAdd(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#3E5ECA] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#324EB0]"
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="border-b border-slate-100 px-4 py-3 flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#3E5ECA]" />
              <h3 className="text-sm font-semibold text-slate-800">
                Previous Employment
              </h3>
            </div>
            {records === undefined ? (
              <div className="p-8 flex justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
              </div>
            ) : records.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No previous employment records found. Click Add to create one.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {records.map((rec: any) => (
                  <div
                    key={rec._id}
                    className="p-4 flex items-start justify-between gap-4 hover:bg-slate-50/50"
                  >
                    <div className="space-y-1">
                      <div className="text-sm font-semibold text-slate-900">
                        {rec.companyName}
                      </div>
                      <div className="text-xs font-medium text-slate-600">
                        {rec.designation}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {rec.fromDate} to {rec.toDate} · Relevant:{" "}
                        {rec.relevantExperienceYears} yrs · Other:{" "}
                        {rec.otherExperienceYears} yrs
                      </div>
                      {rec.remarks && (
                        <div className="text-[11px] text-slate-500">
                          Remarks: {rec.remarks}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(rec._id)}
                      className="text-slate-400 hover:text-red-600 p-1"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 h-fit space-y-4">
            <h3 className="text-sm font-semibold text-slate-800 border-b border-slate-100 pb-2.5">
              Experience Summary
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Total Experience</span>
                <span className="font-semibold text-slate-900">
                  {totalExp.toFixed(1)} Years
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Relevant Experience</span>
                <span className="font-semibold text-slate-900">
                  {relevantExp.toFixed(1)} Years
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Other Experience</span>
                <span className="font-semibold text-slate-900">
                  {otherExp.toFixed(1)} Years
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Add Previous Employment
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-5 space-y-3">
              {error && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Company Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.companyName}
                  onChange={(e) =>
                    setForm({ ...form, companyName: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Designation <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.designation}
                  onChange={(e) =>
                    setForm({ ...form, designation: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    From Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={form.fromDate}
                    onChange={(e) =>
                      setForm({ ...form, fromDate: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    To Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={form.toDate}
                    onChange={(e) =>
                      setForm({ ...form, toDate: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Relevant Exp (Years)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={form.relevantExperienceYears}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        relevantExperienceYears: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Other Exp (Years)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={form.otherExperienceYears}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        otherExperienceYears: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  />
                </div>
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
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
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
