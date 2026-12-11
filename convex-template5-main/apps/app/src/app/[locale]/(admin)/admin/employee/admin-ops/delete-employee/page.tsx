"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { AlertTriangle, Loader2, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { EmployeeHeader } from "../../employee-header";

export default function DeleteEmployeePage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const [search, setSearch] = useState("");
  const [confirmEmp, setConfirmEmp] = useState<{ _id: Id<"employees">; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );
  const removeEmployee = useMutation(api.employees.remove);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return employees ?? [];
    return (employees ?? []).filter((e: any) => {
      const fullName = `${e.firstName ?? ""} ${e.lastName ?? ""}`.toLowerCase();
      return (
        fullName.includes(q) ||
        (e.email ?? "").toLowerCase().includes(q) ||
        e._id.toLowerCase().includes(q)
      );
    });
  }, [employees, search]);

  const handleDelete = async () => {
    if (!workspaceId || !confirmEmp) return;
    setDeleting(true);
    try {
      await removeEmployee({ workspaceId, employeeId: confirmEmp._id });
      toast.success(`Removed ${confirmEmp.name}. Historical payroll records preserved.`);
      setConfirmEmp(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete employee.");
    } finally {
      setDeleting(false);
    }
  };

  if (employees === undefined) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <EmployeeHeader />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
          <div>
            <strong>Warning:</strong> Employee deletion is intended for erroneous or accidentally created records, not resigned employees. Historical payroll records are preserved.
          </div>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
          <div className="relative max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by employee name or email..."
              className="w-full rounded-md border border-slate-200 pl-9 pr-3 py-2 text-xs outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-2.5">Employee Name</th>
                <th className="px-4 py-2.5">Email</th>
                <th className="px-4 py-2.5">Department</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No matching employees found.
                  </td>
                </tr>
              ) : (
                filtered.map((e: any) => (
                  <tr key={e._id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-medium text-slate-900">
                      {e.firstName} {e.lastName}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{e.email}</td>
                    <td className="px-4 py-2.5 text-slate-600">{e.department || "General"}</td>
                    <td className="px-4 py-2.5 uppercase text-slate-600">{e.status}</td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmEmp({
                            _id: e._id,
                            name: `${e.firstName} ${e.lastName}`,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded border border-rose-200 px-2.5 py-1 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {confirmEmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-5 shadow-xl space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Confirm Employee Deletion
            </h3>
            <p className="text-xs text-slate-600">
              Are you sure you want to remove <strong>{confirmEmp.name}</strong>? Historical payroll records will remain intact.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmEmp(null)}
                className="rounded border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDelete()}
                className="rounded bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deleting ? "Deleting…" : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
