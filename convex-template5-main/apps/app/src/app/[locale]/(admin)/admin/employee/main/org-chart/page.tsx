"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import {
  ChevronDown,
  ChevronRight,
  Download,
  Loader2,
  Maximize2,
  Minimize2,
  Search,
  UserPlus,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

export default function OrgChartPage() {
  const { current: workspaceId } = useWorkspace();
  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );
  const assignManager = useMutation(api.employees.assignManager);
  const massTransfer = useMutation(api.employees.massTransferManager);

  const [search, setSearch] = useState("");
  const [zoom, setZoom] = useState(1);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showMassModal, setShowMassModal] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState<string>("");
  const [selectedMgrId, setSelectedMgrId] = useState<string>("");
  const [massSelectedIds, setMassSelectedIds] = useState<string[]>([]);
  const [massTargetMgrId, setMassTargetMgrId] = useState<string>("");
  const [draggedEmpId, setDraggedEmpId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeEmployees = useMemo(
    () => ((employees ?? []) as any[]).filter((e) => e.status !== "inactive"),
    [employees],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activeEmployees;
    return activeEmployees.filter((e) =>
      `${e.firstName ?? ""} ${e.lastName ?? ""} ${e.employeeId ?? ""} ${e.designation ?? ""}`
        .toLowerCase()
        .includes(q),
    );
  }, [activeEmployees, search]);

  const unassigned = useMemo(
    () =>
      filtered.filter(
        (e) =>
          !e.reportingManagerId &&
          !activeEmployees.some((other) => other.reportingManagerId === e._id),
      ),
    [filtered, activeEmployees],
  );

  const roots = useMemo(
    () =>
      filtered.filter(
        (e) =>
          !e.reportingManagerId &&
          activeEmployees.some((other) => other.reportingManagerId === e._id),
      ),
    [filtered, activeEmployees],
  );

  const childrenMap = useMemo(() => {
    const map = new Map<string, any[]>();
    for (const e of filtered) {
      if (e.reportingManagerId) {
        const arr = map.get(e.reportingManagerId) ?? [];
        arr.push(e);
        map.set(e.reportingManagerId, arr);
      }
    }
    return map;
  }, [filtered]);

  const handleAssign = async (empId: string, mgrId?: string) => {
    if (!workspaceId) return;
    setErrorMsg(null);
    try {
      await assignManager({
        workspaceId,
        employeeId: empId as Id<"employees">,
        managerId: mgrId ? (mgrId as Id<"employees">) : undefined,
      });
      setShowAssignModal(false);
    } catch (err: any) {
      setErrorMsg(err?.message ?? "Failed to assign manager");
    }
  };

  const handleMassTransfer = async () => {
    if (!workspaceId || massSelectedIds.length === 0) return;
    setErrorMsg(null);
    try {
      await massTransfer({
        workspaceId,
        employeeIds: massSelectedIds as Id<"employees">[],
        newManagerId: massTargetMgrId
          ? (massTargetMgrId as Id<"employees">)
          : undefined,
      });
      setShowMassModal(false);
      setMassSelectedIds([]);
    } catch (err: any) {
      setErrorMsg(err?.message ?? "Mass transfer failed");
    }
  };

  const handleExport = () => {
    const headers = ["Employee ID", "Name", "Designation", "Manager ID"];
    const rows = activeEmployees.map((e) => [
      e.employeeId ?? "",
      `${e.firstName ?? ""} ${e.lastName ?? ""}`.trim(),
      e.designation ?? "",
      e.reportingManagerId ?? "",
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "org-chart.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (employees === undefined) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
      </div>
    );
  }

  const renderNode = (emp: any, depth = 0): React.ReactNode => {
    const kids = childrenMap.get(emp._id) ?? [];
    const isCollapsed = Boolean(collapsed[emp._id]);
    return (
      <div key={emp._id} className="ml-4 border-l border-slate-200 pl-4 py-1.5">
        <div
          draggable
          onDragStart={() => setDraggedEmpId(emp._id)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => {
            if (draggedEmpId && draggedEmpId !== emp._id) {
              void handleAssign(draggedEmpId, emp._id);
              setDraggedEmpId(null);
            }
          }}
          className="inline-flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-2xs hover:border-[#3E5ECA] cursor-grab"
        >
          {kids.length > 0 && (
            <button
              type="button"
              onClick={() =>
                setCollapsed((prev) => ({ ...prev, [emp._id]: !prev[emp._id] }))
              }
              className="text-slate-400 hover:text-slate-700"
              aria-label="Toggle branch"
            >
              {isCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
          )}
          <div>
            <Link
              href={`/admin/employee/information/profile?id=${emp._id}`}
              className="text-xs font-semibold text-[#171E25] hover:text-[#3E5ECA] hover:underline"
            >
              {emp.firstName} {emp.lastName}
            </Link>
            <div className="text-[11px] text-slate-500">
              {emp.designation || "Employee"} · {emp.employeeId}
            </div>
          </div>
          {kids.length > 0 && (
            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
              {kids.length}
            </span>
          )}
        </div>
        {!isCollapsed && kids.map((k) => renderNode(k, depth + 1))}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
            <Link href="/admin" className="hover:text-blue-600">
              Home
            </Link>
            <ChevronRight className="h-3 w-3" />
            <Link
              href="/admin/employee/main/overview"
              className="hover:text-blue-600"
            >
              Employee
            </Link>
            <ChevronRight className="h-3 w-3" />
            <span className="font-medium text-slate-700">
              Organization Chart
            </span>
          </div>
          <h1 className="text-xl font-bold text-[#171E25]">
            Organization Chart
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowMassModal(true)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Mass Transfer
          </button>
          <button
            type="button"
            onClick={() => setShowAssignModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#3E5ECA] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#324EB0]"
          >
            <UserPlus className="h-3.5 w-3.5" /> Assign Manager
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 flex items-center justify-between">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Main Org Chart Canvas */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search"
                className="h-8 w-52 rounded-lg border border-slate-200 pl-8 pr-2.5 text-xs focus:border-[#3E5ECA] focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCollapsed({})}
                className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                title="Expand All"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const next: Record<string, boolean> = {};
                  for (const e of activeEmployees) next[e._id] = true;
                  setCollapsed(next);
                }}
                className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                title="Collapse All"
              >
                <Minimize2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.4, z + 0.1))}
                className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                title="Zoom In"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.7, z - 0.1))}
                className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                title="Zoom Out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" /> Export
              </button>
            </div>
          </div>

          <div
            className="min-h-[300px] overflow-auto"
            style={{ transform: `scale(${zoom})`, transformOrigin: "top left" }}
          >
            {roots.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center text-xs text-slate-500">
                <Users className="h-8 w-8 text-slate-300 mb-2" />
                <p>No reporting hierarchy configured yet.</p>
                <p className="mt-1">
                  Use <strong>Assign Manager</strong> or drag an unassigned
                  employee onto a manager.
                </p>
              </div>
            ) : (
              roots.map((r) => renderNode(r))
            )}
          </div>
        </div>

        {/* Unassigned Sidebar */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-[#171E25]">
              Unassigned ({unassigned.length})
            </h2>
          </div>
          <p className="rounded-lg bg-blue-50 px-3 py-2 text-[11px] text-blue-700 mb-3">
            Assign manager using drag and drop or the Assign Manager button.
          </p>
          <div className="space-y-2 max-h-[380px] overflow-y-auto">
            {unassigned.map((emp) => (
              <div
                key={emp._id}
                draggable
                onDragStart={() => setDraggedEmpId(emp._id)}
                className="flex items-center justify-between rounded-lg border border-slate-200 p-2.5 hover:border-[#3E5ECA] cursor-grab"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-800">
                    {emp.firstName} {emp.lastName}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {emp.designation || "Employee"} · {emp.employeeId}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedEmpId(emp._id);
                    setShowAssignModal(true);
                  }}
                  className="text-[11px] font-medium text-[#3E5ECA] hover:underline"
                >
                  Assign
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Assign Manager Modal */}
      {showAssignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">
                Assign Manager
              </h3>
              <button type="button" onClick={() => setShowAssignModal(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Employee
                </label>
                <select
                  value={selectedEmpId}
                  onChange={(e) => setSelectedEmpId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-2"
                >
                  <option value="">Select employee...</option>
                  {activeEmployees.map((e) => (
                    <option key={e._id} value={e._id}>
                      {e.firstName} {e.lastName} ({e.employeeId})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Reporting Manager
                </label>
                <select
                  value={selectedMgrId}
                  onChange={(e) => setSelectedMgrId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-2"
                >
                  <option value="">None (Top Level / Unassigned)</option>
                  {activeEmployees.map((e) => (
                    <option key={e._id} value={e._id}>
                      {e.firstName} {e.lastName} ({e.employeeId})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAssignModal(false)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedEmpId}
                onClick={() =>
                  void handleAssign(selectedEmpId, selectedMgrId || undefined)
                }
                className="rounded-lg bg-[#3E5ECA] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                Save Assignment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mass Transfer Modal */}
      {showMassModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">
                Mass Transfer
              </h3>
              <button type="button" onClick={() => setShowMassModal(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Select Employees
                </label>
                <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-200 p-2 space-y-1">
                  {activeEmployees.map((e) => (
                    <label
                      key={e._id}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={massSelectedIds.includes(e._id)}
                        onChange={() =>
                          setMassSelectedIds((prev) =>
                            prev.includes(e._id)
                              ? prev.filter((id) => id !== e._id)
                              : [...prev, e._id],
                          )
                        }
                      />
                      {e.firstName} {e.lastName} ({e.employeeId})
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Target Manager
                </label>
                <select
                  value={massTargetMgrId}
                  onChange={(e) => setMassTargetMgrId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-2"
                >
                  <option value="">None (Unassign)</option>
                  {activeEmployees.map((e) => (
                    <option key={e._id} value={e._id}>
                      {e.firstName} {e.lastName} ({e.employeeId})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowMassModal(false)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={massSelectedIds.length === 0}
                onClick={() => void handleMassTransfer()}
                className="rounded-lg bg-[#3E5ECA] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                Transfer ({massSelectedIds.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
