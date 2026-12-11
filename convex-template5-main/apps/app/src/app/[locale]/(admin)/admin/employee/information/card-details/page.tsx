"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { CreditCard, Eye, EyeOff, Loader2, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { EmployeeHeader } from "../../employee-header";

function maskValue(val: string) {
  if (!val) return "—";
  if (val.length <= 4) return "****";
  return `${"*".repeat(Math.max(4, val.length - 4))}${val.slice(-4)}`;
}

export default function CardDetailsPage() {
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

  const cards = useQuery(
    api.employeeInfo.listCards,
    workspaceId && effectiveEmpId
      ? { workspaceId, employeeId: effectiveEmpId }
      : "skip",
  );
  const addCard = useMutation(api.employeeInfo.addCard);
  const deleteCard = useMutation(api.employeeInfo.deleteCard);

  const [showAdd, setShowAdd] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    cardType: "Access Card",
    cardNumber: "",
    issueDate: "",
    expiryDate: "",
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
        currentPageTitle="Card Details"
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
            <Plus className="h-3.5 w-3.5" /> Add Card
          </button>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Card Type</th>
                <th className="px-4 py-2.5 font-semibold">Card Number</th>
                <th className="px-4 py-2.5 font-semibold">Issue Date</th>
                <th className="px-4 py-2.5 font-semibold">Expiry Date</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(cards ?? []).length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    <CreditCard className="h-6 w-6 mx-auto mb-1 text-slate-300" />
                    No card records found for this employee.
                  </td>
                </tr>
              ) : (
                (cards ?? []).map((c: any) => {
                  const isRev = Boolean(revealed[c._id]);
                  return (
                    <tr key={c._id}>
                      <td className="px-4 py-2.5 font-medium">{c.cardType}</td>
                      <td className="px-4 py-2.5 font-mono">
                        <span className="mr-2">
                          {isRev ? c.cardNumber : maskValue(c.cardNumber)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setRevealed((p) => ({ ...p, [c._id]: !p[c._id] }))
                          }
                          className="text-slate-400 hover:text-slate-700"
                          aria-label="Toggle card number"
                        >
                          {isRev ? (
                            <EyeOff className="h-3.5 w-3.5 inline" />
                          ) : (
                            <Eye className="h-3.5 w-3.5 inline" />
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-2.5">{c.issueDate || "—"}</td>
                      <td className="px-4 py-2.5">{c.expiryDate || "—"}</td>
                      <td className="px-4 py-2.5">{c.status}</td>
                      <td className="px-4 py-2.5 text-right">
                        {workspaceId && (
                          <button
                            type="button"
                            onClick={() =>
                              void deleteCard({ workspaceId, cardId: c._id })
                            }
                            className="text-red-500 hover:text-red-700"
                            aria-label="Delete card"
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
      </div>

      {showAdd && workspaceId && effectiveEmpId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Add Card</h3>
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
                <label className="block font-medium mb-1">Card Type *</label>
                <select
                  value={form.cardType}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, cardType: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-2"
                >
                  <option value="Access Card">Access Card</option>
                  <option value="Employee ID Card">Employee ID Card</option>
                  <option value="Corporate Card">Corporate Card</option>
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Card Number *</label>
                <input
                  type="text"
                  value={form.cardNumber}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, cardNumber: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Issue Date</label>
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
                  <label className="block font-medium mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={form.expiryDate}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, expiryDate: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                  />
                </div>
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
                    await addCard({
                      workspaceId,
                      employeeId: effectiveEmpId,
                      cardType: form.cardType,
                      cardNumber: form.cardNumber,
                      issueDate: form.issueDate || undefined,
                      expiryDate: form.expiryDate || undefined,
                      status: form.status,
                    });
                    setShowAdd(false);
                    setForm({
                      cardType: "Access Card",
                      cardNumber: "",
                      issueDate: "",
                      expiryDate: "",
                      status: "Active",
                    });
                  } catch (e: any) {
                    setError(e?.message ?? "Failed to add card");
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
