"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

export default function InviteEmployeesPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const employees = useQuery(api.employees.list, workspaceId ? { workspaceId } : "skip");

  const sendInvitations = useMutation(api.employeeInvitations.sendEmployeeInvitations);
  const resendInvitation = useMutation(api.employeeInvitations.resendInvitation);
  const suspendAccess = useMutation(api.employeeInvitations.suspendAccess);
  const reactivateAccess = useMutation(api.employeeInvitations.reactivateAccess);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selectedIds, setSelectedIds] = useState<Set<Id<"employees">>>(new Set());
  const [deliveryMethod, setDeliveryMethod] = useState<"email" | "sms">("email");
  const [sending, setSending] = useState(false);

  const filtered = useMemo(() => {
    const list = employees ?? [];
    return list.filter((emp) => {
      const status = emp.accountStatus ?? "NOT_YET_SENT";
      if (statusFilter !== "ALL" && status !== statusFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      const fullName = `${emp.firstName} ${emp.lastName}`.toLowerCase();
      return (
        fullName.includes(q) ||
        (emp.employeeIdNumber ?? "").toLowerCase().includes(q) ||
        (emp.email ?? "").toLowerCase().includes(q)
      );
    });
  }, [employees, search, statusFilter]);

  const toggleSelect = (id: Id<"employees">) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleConfirmSend = async () => {
    if (!workspaceId || selectedIds.size === 0) return;
    setSending(true);
    try {
      const res = await sendInvitations({
        workspaceId,
        employeeIds: Array.from(selectedIds),
        deliveryMethod,
      });
      if (res.deliveryUnavailable) {
        toast.error(res.message ?? "Delivery provider unavailable.");
      } else {
        toast.success(`Sent ${res.sentCount} invitation(s). Skipped ${res.skippedCount}.`);
        setSelectedIds(new Set());
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send invitations.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6 text-xs text-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            Invite Employees (Email Employee Password)
          </h1>
          <p className="text-slate-500">
            Select employees to send single-use activation links for Employee Self-Service.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3 rounded border border-slate-200 bg-white px-3 py-1.5">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="deliveryMethod"
                checked={deliveryMethod === "email"}
                onChange={() => setDeliveryMethod("email")}
              />
              <span>Email Password</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="deliveryMethod"
                checked={deliveryMethod === "sms"}
                onChange={() => setDeliveryMethod("sms")}
              />
              <span>SMS Password</span>
            </label>
          </div>
          <button
            type="button"
            disabled={selectedIds.size === 0 || sending}
            onClick={() => void handleConfirmSend()}
            className="rounded bg-[#2d5be3] px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {sending ? "Sending..." : `Confirm (${selectedIds.size})`}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by employee name or employee number..."
            className="w-full rounded border border-slate-300 bg-white py-2 pl-8 pr-3 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded border border-slate-300 bg-white px-3 py-2 text-xs"
        >
          <option value="ALL">All Statuses</option>
          <option value="NOT_YET_SENT">NOT_YET_SENT</option>
          <option value="SENT">SENT</option>
          <option value="ACTIVATED">ACTIVATED</option>
          <option value="EXPIRED">EXPIRED</option>
          <option value="SUSPENDED">SUSPENDED</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="p-3 w-10">Select</th>
              <th className="p-3">Employee Number</th>
              <th className="p-3">Employee Name</th>
              <th className="p-3">Email</th>
              <th className="p-3">Mobile Number</th>
              <th className="p-3">Username</th>
              <th className="p-3">Invitation Status</th>
              <th className="p-3">Last Invitation Sent</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((emp) => {
              const status = emp.accountStatus ?? "NOT_YET_SENT";
              return (
                <tr key={emp._id} className="hover:bg-slate-50">
                  <td className="p-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(emp._id)}
                      onChange={() => toggleSelect(emp._id)}
                    />
                  </td>
                  <td className="p-3 font-medium">{emp.employeeIdNumber}</td>
                  <td className="p-3">{emp.firstName} {emp.lastName}</td>
                  <td className="p-3">{emp.email ?? "-"}</td>
                  <td className="p-3">{emp.phone ?? "-"}</td>
                  <td className="p-3">{emp.username ?? emp.employeeIdNumber}</td>
                  <td className="p-3">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                      {status}
                    </span>
                  </td>
                  <td className="p-3">
                    {emp.lastInvitationSentAt
                      ? new Date(emp.lastInvitationSentAt).toLocaleString()
                      : "-"}
                  </td>
                  <td className="p-3 space-x-2">
                    {workspaceId && status !== "SUSPENDED" && (
                      <button
                        type="button"
                        onClick={() =>
                          void resendInvitation({ workspaceId, employeeId: emp._id })
                            .then(() => toast.success("Invitation resent."))
                            .catch((e) => toast.error(e.message))
                        }
                        className="text-blue-600 hover:underline"
                      >
                        Resend Invitation
                      </button>
                    )}
                    {workspaceId && status !== "SUSPENDED" ? (
                      <button
                        type="button"
                        onClick={() =>
                          void suspendAccess({ workspaceId, employeeId: emp._id })
                            .then(() => toast.success("Access suspended."))
                            .catch((e) => toast.error(e.message))
                        }
                        className="text-red-600 hover:underline"
                      >
                        Suspend
                      </button>
                    ) : (
                      workspaceId && (
                        <button
                          type="button"
                          onClick={() =>
                            void reactivateAccess({ workspaceId, employeeId: emp._id })
                              .then(() => toast.success("Access reactivated."))
                              .catch((e) => toast.error(e.message))
                          }
                          className="text-emerald-600 hover:underline"
                        >
                          Reactivate
                        </button>
                      )
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
