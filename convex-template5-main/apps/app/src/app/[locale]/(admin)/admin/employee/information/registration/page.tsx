"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { FileCheck, Loader2, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { EmployeeHeader } from "../../employee-header";

export default function RegistrationDetailsPage() {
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

  const registrations = useQuery(
    api.employeeInfo.listRegistrations,
    workspaceId && effectiveEmpId
      ? { workspaceId, employeeId: effectiveEmpId }
      : "skip",
  );
  const addReg = useMutation(api.employeeInfo.addRegistration);
  const deleteReg = useMutation(api.employeeInfo.deleteRegistration);

  const [showAdd, setShowAdd] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    registrationNumber: "",
    issuingAuthority: "",
    validTill: "",
    status: "Active",
  });

  if (employees === undefined) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <EmployeeHeader
        currentCategory="information"
        currentPageTitle="Registration Details"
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
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#3E5ECA] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#324EB0]"
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 font-semibold">
                  Registration Number
                </th>
                <th className="px-4 py-2.5 font-semibold">Issuing Authority</th>
                <th className="px-4 py-2.5 font-semibold">Valid Till</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(registrations ?? []).length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    <FileCheck className="h-6 w-6 mx-auto mb-1 text-slate-300" />
                    No registration details found.
                  </td>
                </tr>
              ) : (
                (registrations ?? []).map((r: any) => (
                  <tr key={r._id}>
                    <td className="px-4 py-2.5 font-mono font-medium">
                      {r.registrationNumber}
                    </td>
                    <td className="px-4 py-2.5">{r.issuingAuthority}</td>
                    <td className="px-4 py-2.5">{r.validTill || "—"}</td>
                    <td className="px-4 py-2.5">{r.status}</td>
                    <td className="px-4 py-2.5 text-right">
                      {workspaceId && (
                        <button
                          type="button"
                          onClick={() =>
                            void deleteReg({
                              workspaceId,
                              registrationId: r._id,
                            })
                          }
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5 inline" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && workspaceId && effectiveEmpId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Add Registration Details</h3>
              <button type="button" onClick={() => setShowAdd(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            {error && (
              <div className="rounded bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">
                  Registration Number *
                </label>
                <input
                  type="text"
                  value={form.registrationNumber}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      registrationNumber: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">
                  Issuing Authority *
                </label>
                <input
                  type="text"
                  value={form.issuingAuthority}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      issuingAuthority: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Valid Till</label>
                <input
                  type="date"
                  value={form.validTill}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, validTill: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setError(null);
                  try {
                    await addReg({
                      workspaceId,
                      employeeId: effectiveEmpId,
                      registrationNumber: form.registrationNumber,
                      issuingAuthority: form.issuingAuthority,
                      validTill: form.validTill || undefined,
                      status: form.status,
                    });
                    setShowAdd(false);
                    setForm({
                      registrationNumber: "",
                      issuingAuthority: "",
                      validTill: "",
                      status: "Active",
                    });
                  } catch (e: any) {
                    setError(e?.message ?? "Failed to save");
                  }
                }}
                className="rounded-lg bg-[#3E5ECA] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
