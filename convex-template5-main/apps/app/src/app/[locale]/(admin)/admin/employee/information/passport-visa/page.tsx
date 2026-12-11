"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { Eye, EyeOff, Globe, Loader2, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { EmployeeHeader } from "../../employee-header";

function maskDoc(val: string) {
  if (!val) return "—";
  if (val.length <= 4) return "****";
  return `${"*".repeat(Math.max(4, val.length - 4))}${val.slice(-4)}`;
}

export default function PassportVisaPage() {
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
    api.employeeInfo.listPassportsVisas,
    workspaceId && effectiveEmpId
      ? { workspaceId, employeeId: effectiveEmpId }
      : "skip",
  );
  const addRecord = useMutation(api.employeeInfo.addPassportVisa);
  const deleteRecord = useMutation(api.employeeInfo.deletePassportVisa);

  const [addType, setAddType] = useState<"passport" | "visa" | null>(null);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    holderName: "SELF",
    country: "India",
    documentNumber: "",
    documentType: "",
    issuePlace: "",
    issueDate: "",
    validTill: "",
  });

  if (employees === undefined) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
      </div>
    );
  }

  const passports = (records ?? []).filter((r: any) => r.recordType === "passport");
  const visas = (records ?? []).filter((r: any) => r.recordType === "visa");

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <EmployeeHeader
        currentCategory="information"
        currentPageTitle="Passport & Visa"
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
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAddType("passport")}
              className="inline-flex items-center gap-1 rounded-lg bg-[#3E5ECA] px-3 py-1.5 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Add Passport
            </button>
            <button
              type="button"
              onClick={() => setAddType("visa")}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              <Plus className="h-3.5 w-3.5" /> Add Visa
            </button>
          </div>
        </div>

        {(
          [
            { title: "Passport", items: passports },
            { title: "Visa", items: visas },
          ] as const
        ).map((sec) => (
          <div
            key={sec.title}
            className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden"
          >
            <div className="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-800 flex items-center gap-2">
              <Globe className="h-4 w-4 text-[#3E5ECA]" /> {sec.title}
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-4 py-2 font-semibold">Name</th>
                  <th className="px-4 py-2 font-semibold">Country</th>
                  <th className="px-4 py-2 font-semibold">Document No</th>
                  <th className="px-4 py-2 font-semibold">Issue Date</th>
                  <th className="px-4 py-2 font-semibold">Valid Till</th>
                  <th className="px-4 py-2 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sec.items.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-6 text-center text-slate-500"
                    >
                      No {sec.title.toLowerCase()} records added.
                    </td>
                  </tr>
                ) : (
                  sec.items.map((r: any) => {
                    const isRev = Boolean(revealed[r._id]);
                    return (
                      <tr key={r._id}>
                        <td className="px-4 py-2 font-medium">{r.holderName}</td>
                        <td className="px-4 py-2">{r.country}</td>
                        <td className="px-4 py-2 font-mono">
                          <span className="mr-2">
                            {isRev
                              ? r.documentNumber
                              : maskDoc(r.documentNumber)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setRevealed((p) => ({
                                ...p,
                                [r._id]: !p[r._id],
                              }))
                            }
                            className="text-slate-400 hover:text-slate-700"
                          >
                            {isRev ? (
                              <EyeOff className="h-3.5 w-3.5 inline" />
                            ) : (
                              <Eye className="h-3.5 w-3.5 inline" />
                            )}
                          </button>
                        </td>
                        <td className="px-4 py-2">{r.issueDate}</td>
                        <td className="px-4 py-2">{r.validTill}</td>
                        <td className="px-4 py-2 text-right">
                          {workspaceId && (
                            <button
                              type="button"
                              onClick={() =>
                                void deleteRecord({
                                  workspaceId,
                                  recordId: r._id,
                                })
                              }
                              className="text-red-500 hover:text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5 inline" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ))}
      </div>

      {addType && workspaceId && effectiveEmpId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold capitalize">Add {addType}</h3>
              <button type="button" onClick={() => setAddType(null)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            {error && (
              <div className="rounded bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Name *</label>
                <input
                  type="text"
                  value={form.holderName}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, holderName: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Country *</label>
                <input
                  type="text"
                  value={form.country}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, country: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
              <div className="col-span-2">
                <label className="block font-medium mb-1">
                  {addType === "passport" ? "Passport No *" : "Visa No *"}
                </label>
                <input
                  type="text"
                  value={form.documentNumber}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, documentNumber: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Issue Date *</label>
                <input
                  type="date"
                  value={form.issueDate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, issueDate: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Valid Till *</label>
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
                onClick={() => setAddType(null)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setError(null);
                  try {
                    await addRecord({
                      workspaceId,
                      employeeId: effectiveEmpId,
                      recordType: addType,
                      holderName: form.holderName,
                      country: form.country,
                      documentNumber: form.documentNumber,
                      issueDate: form.issueDate,
                      validTill: form.validTill,
                    });
                    setAddType(null);
                    setForm({
                      holderName: "SELF",
                      country: "India",
                      documentNumber: "",
                      documentType: "",
                      issuePlace: "",
                      issueDate: "",
                      validTill: "",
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
