"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Save,
  Search,
  UserMinus,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { EmployeeHeader } from "../../employee-header";

type SeparationMode =
  | "resigned"
  | "terminated"
  | "absconding"
  | "retired"
  | "contract_end"
  | "other";

export default function SeparationPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;

  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<Id<"employees"> | null>(null);

  const [separationMode, setSeparationMode] =
    useState<SeparationMode>("resigned");
  const [resignationSubmittedDate, setResignationSubmittedDate] = useState("");
  const [leavingDate, setLeavingDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [leavingReason, setLeavingReason] = useState("");
  const [noticeServed, setNoticeServed] = useState(true);
  const [hasLeftOrganization, setHasLeftOrganization] = useState(false);
  const [fitForRehire, setFitForRehire] = useState(true);
  const [clearanceCompleted, setClearanceCompleted] = useState(false);
  const [saving, setSaving] = useState(false);

  const activeEmps = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );
  const inactiveEmps = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId, status: "inactive" } : "skip",
  );
  const resignations = useQuery(
    api.resignation.listResignationsAdmin,
    workspaceId ? { workspaceId } : "skip",
  );
  const settlements = useQuery(
    api.fnfSettlement.listFnfSettlements,
    workspaceId ? { workspaceId } : "skip",
  );

  const updateSeparation = useMutation(api.employees.updateEmployeeSeparation);

  const allEmployees = useMemo(() => {
    const map = new Map<string, NonNullable<typeof activeEmps>[number]>();
    for (const e of [...(activeEmps ?? []), ...(inactiveEmps ?? [])]) {
      map.set(e._id, e);
    }
    return Array.from(map.values());
  }, [activeEmps, inactiveEmps]);

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allEmployees.filter((e) => {
      if (!q) return true;
      return (
        `${e.firstName} ${e.lastName}`.toLowerCase().includes(q) ||
        (e.employeeIdNumber ?? "").toLowerCase().includes(q)
      );
    });
  }, [allEmployees, search]);

  const selectedEmployee = useMemo(
    () => allEmployees.find((e) => e._id === selectedId) ?? null,
    [allEmployees, selectedId],
  );

  const selectedResignation = useMemo(
    () =>
      (resignations ?? []).find(
        (r) => r.employeeId === selectedId && r.status !== "withdrawn",
      ),
    [resignations, selectedId],
  );

  const selectedFnf = useMemo(
    () =>
      (settlements ?? []).find(
        (s) => s.employeeId === selectedId && s.clearanceStatus !== "CANCELLED",
      ),
    [settlements, selectedId],
  );

  useEffect(() => {
    if (!selectedEmployee) return;
    setSeparationMode(
      (selectedEmployee.separationMode as SeparationMode) ?? "resigned",
    );
    setResignationSubmittedDate(
      selectedEmployee.resignationSubmittedDate ??
        selectedResignation?.proposedResignationDate ??
        "",
    );
    setLeavingDate(
      selectedEmployee.leavingDate ??
        selectedResignation?.approvedLastWorkingDay ??
        selectedResignation?.expectedLastWorkingDay ??
        new Date().toISOString().slice(0, 10),
    );
    setLeavingReason(
      selectedEmployee.leavingReason ?? selectedResignation?.reason ?? "",
    );
    setNoticeServed(selectedEmployee.noticeServed ?? true);
    setHasLeftOrganization(selectedEmployee.hasLeftOrganization ?? false);
    setFitForRehire(selectedEmployee.fitForRehire ?? true);
    setClearanceCompleted(selectedEmployee.clearanceCompleted ?? false);
  }, [selectedEmployee, selectedResignation]);

  const [formError, setFormError] = useState<string | null>(null);

  const handleSave = async () => {
    if (!workspaceId || !selectedEmployee) return;
    setFormError(null);
    const trimmedLeaving = leavingDate.trim();
    if (!trimmedLeaving) {
      setFormError("Leaving Date (Last Working Day) is required.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedLeaving)) {
      setFormError("Leaving Date must be a valid YYYY-MM-DD date.");
      return;
    }
    const trimmedResigned = resignationSubmittedDate.trim();
    if (trimmedResigned && trimmedLeaving < trimmedResigned) {
      setFormError(
        "Leaving Date must be on or after Resignation Submitted Date.",
      );
      return;
    }
    setSaving(true);
    try {
      await updateSeparation({
        workspaceId,
        employeeId: selectedEmployee._id,
        separationMode,
        resignationSubmittedDate: trimmedResigned || undefined,
        leavingDate: trimmedLeaving,
        leavingReason: leavingReason || undefined,
        noticeServed,
        hasLeftOrganization,
        fitForRehire,
        clearanceCompleted,
      });
      toast.success("Separation details saved.");
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to save separation.";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <EmployeeHeader
        currentCategory="information"
        currentPageTitle="Separation"
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Employee Separation
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Manage resignation acceptance, exit dates, departmental clearance,
              and F&amp;F readiness.
            </p>
          </div>
          <Link
            href="/admin/payroll/final-settlement"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Go to Final Settlement <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left: Employee List */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="relative mb-3">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employee..."
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
              />
            </div>
            <div className="max-h-[520px] divide-y divide-slate-100 overflow-y-auto">
              {filteredEmployees.map((emp) => {
                const fnf = (settlements ?? []).find(
                  (s) =>
                    s.employeeId === emp._id &&
                    s.clearanceStatus !== "CANCELLED",
                );
                return (
                  <button
                    key={emp._id}
                    type="button"
                    onClick={() => setSelectedId(emp._id)}
                    className={`flex w-full items-center justify-between px-3 py-2.5 text-left transition ${
                      selectedId === emp._id
                        ? "bg-blue-50 text-blue-900"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <div>
                      <div className="text-sm font-medium">
                        {emp.firstName} {emp.lastName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {emp.employeeIdNumber ?? emp._id.slice(-6)} ·{" "}
                        {emp.department ?? "General"}
                      </div>
                    </div>
                    <div className="text-right">
                      {fnf ? (
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-700">
                          F&amp;F: {fnf.clearanceStatus}
                        </span>
                      ) : emp.hasLeftOrganization ? (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                          Exited
                        </span>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Separation Details Form */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
            {!selectedEmployee ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <UserMinus className="mb-3 h-10 w-10 text-slate-300" />
                <p className="text-sm font-medium text-slate-700">
                  Select an employee to view or update separation details
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      {selectedEmployee.firstName} {selectedEmployee.lastName}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {selectedEmployee.designation ?? "Employee"} ·{" "}
                      {selectedEmployee.department ?? "General"} · Joined{" "}
                      {selectedEmployee.joiningDate ?? "-"}
                    </p>
                  </div>
                  {selectedFnf && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      F&amp;F {selectedFnf.clearanceStatus}
                    </span>
                  )}
                </div>

                {selectedResignation && (
                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800">
                    Linked Resignation Request:{" "}
                    <strong>{selectedResignation.status.toUpperCase()}</strong>{" "}
                    · Submitted {selectedResignation.proposedResignationDate} ·
                    Approved LWD:{" "}
                    {selectedResignation.approvedLastWorkingDay ??
                      selectedResignation.expectedLastWorkingDay}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Separation Mode
                    </label>
                    <select
                      value={separationMode}
                      onChange={(e) =>
                        setSeparationMode(e.target.value as SeparationMode)
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option value="resigned">Resigned</option>
                      <option value="terminated">Terminated</option>
                      <option value="absconding">Absconding</option>
                      <option value="retired">Retired</option>
                      <option value="contract_end">Contract End</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Resignation Submitted On
                    </label>
                    <input
                      type="date"
                      value={resignationSubmittedDate}
                      onChange={(e) =>
                        setResignationSubmittedDate(e.target.value)
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Leaving Date (Last Working Day) *
                    </label>
                    <input
                      type="date"
                      required
                      value={leavingDate}
                      onChange={(e) => {
                        setLeavingDate(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    {formError && (
                      <p className="mt-1 text-xs font-medium text-red-600">
                        {formError}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Reason for Leaving
                    </label>
                    <input
                      type="text"
                      value={leavingReason}
                      onChange={(e) => setLeavingReason(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      placeholder="e.g., Career progression"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-4">
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={noticeServed}
                      onChange={(e) => setNoticeServed(e.target.checked)}
                    />
                    Notice Served
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={clearanceCompleted}
                      onChange={(e) => setClearanceCompleted(e.target.checked)}
                    />
                    Dept Clearance Done
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={fitForRehire}
                      onChange={(e) => setFitForRehire(e.target.checked)}
                    />
                    Fit for Rehire
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-rose-700">
                    <input
                      type="checkbox"
                      checked={hasLeftOrganization}
                      onChange={(e) => setHasLeftOrganization(e.target.checked)}
                    />
                    Employee has left org
                  </label>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSave}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    Save Separation Details
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
