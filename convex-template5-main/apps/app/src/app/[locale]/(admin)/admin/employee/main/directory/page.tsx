"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import {
  ChevronLeft,
  ChevronRight,
  Columns,
  Download,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

type ColumnKey =
  | "contact"
  | "department"
  | "employeeId"
  | "designation"
  | "location"
  | "status"
  | "employmentType"
  | "emailId"
  | "dateOfJoining"
  | "birthday"
  | "noticePeriod";

const DEFAULT_COLUMNS: ColumnKey[] = [
  "contact",
  "department",
  "designation",
  "status",
  "employmentType",
];

const COLUMN_LABELS: Record<ColumnKey, string> = {
  contact: "Contact",
  department: "Department",
  employeeId: "Employee No",
  designation: "Designation",
  location: "Location",
  status: "Employment Status",
  employmentType: "Employment Type",
  emailId: "Email ID",
  dateOfJoining: "Date Of Joining",
  birthday: "Birthday",
  noticePeriod: "Notice Period",
};

function maskPhone(phone?: string) {
  if (!phone) return "—";
  const digits = phone.replace(/\D/g, "");
  if (digits.length <= 4) return "****";
  return `${"*".repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

export default function EmployeeDirectoryPage() {
  const { current: workspaceId } = useWorkspace();
  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [designationFilter, setDesignationFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [employmentTypeFilter, setEmploymentTypeFilter] = useState("active");
  const [columnSearch, setColumnSearch] = useState("");
  const [drawerEmpId, setDrawerEmpId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<"personal" | "job" | "pay" | "statutory" | "identities">("personal");
  const drawerEmp = useMemo(() => (employees ?? []).find((e) => e._id === drawerEmpId) ?? null, [employees, drawerEmpId]);
  const [visibleColumns, setVisibleColumns] =
    useState<ColumnKey[]>(DEFAULT_COLUMNS);
  const [showColumnMenu, setShowColumnMenu] = useState(false);
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [revealedPhones, setRevealedPhones] = useState<Record<string, boolean>>(
    {},
  );
  const [pageSize, setPageSize] = useState(50);
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<"name" | "department" | "designation" | "status">("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const toggleSort = (key: "name" | "department" | "designation" | "status") => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("asc"); }
  };

  const designations = useMemo(() => {
    const set = new Set<string>();
    for (const emp of (employees ?? []) as any[]) {
      if (emp.designation) set.add(emp.designation);
    }
    return Array.from(set).sort();
  }, [employees]);

  const locations = useMemo(() => {
    const set = new Set<string>();
    for (const emp of (employees ?? []) as any[]) {
      if (emp.location) set.add(emp.location);
    }
    return Array.from(set).sort();
  }, [employees]);

  const departments = useMemo(() => {
    const set = new Set<string>();
    for (const emp of (employees ?? []) as any[]) {
      if (emp.department) set.add(emp.department);
    }
    return Array.from(set).sort();
  }, [employees]);

  const filtered = useMemo(() => {
    const list = (employees ?? []) as any[];
    const q = search.trim().toLowerCase();
    return list.filter((emp) => {
      if (statusFilter !== "all" && emp.status !== statusFilter) return false;
      if (departmentFilter !== "all" && emp.department !== departmentFilter)
        return false;
      if (designationFilter !== "all" && emp.designation !== designationFilter)
        return false;
      if (locationFilter !== "all" && emp.location !== locationFilter)
        return false;
      if (employmentTypeFilter !== "all" && emp.status !== employmentTypeFilter)
        return false;
      if (!q) return true;
      const fullName = `${emp.firstName ?? ""} ${emp.lastName ?? ""}`.toLowerCase();
      return (
        fullName.includes(q) ||
        (emp.employeeIdNumber ?? emp.employeeId ?? "").toLowerCase().includes(q) ||
        (emp.email ?? "").toLowerCase().includes(q)
      );
    });
  }, [employees, search, statusFilter, departmentFilter, designationFilter, locationFilter, employmentTypeFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      const getVal = (e: any) => {
        if (sortKey === "name") return `${e.firstName ?? ""} ${e.lastName ?? ""}`.trim().toLowerCase();
        if (sortKey === "department") return (e.department ?? "").toLowerCase();
        if (sortKey === "designation") return (e.designation ?? "").toLowerCase();
        return (e.status ?? "").toLowerCase();
      };
      const cmp = getVal(a).localeCompare(getVal(b));
      return sortDir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [filtered, sortKey, sortDir]);

  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, safePage, pageSize]);

  const handleExportCsv = () => {
    const headers = [
      "Employee ID",
      "Name",
      "Email",
      "Department",
      "Designation",
      "Location",
      "Date Of Joining",
      "Status",
    ];
    const rows = filtered.map((e) => [
      e.employeeId ?? "",
      `${e.firstName ?? ""} ${e.lastName ?? ""}`.trim(),
      e.email ?? "",
      e.department ?? "",
      e.designation ?? "",
      e.location ?? "",
      e.dateOfJoining ?? "",
      e.status ?? "",
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${v.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "employee-directory.csv";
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

  return (
    <div className="space-y-4">
      {/* Breadcrumb & Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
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
              Employee Directory
            </span>
          </div>
          <h1 className="text-lg font-bold text-[#171E25]">
            Employee Directory
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Every addition counts! Keep building a team that moves things
            forward.
          </p>
        </div>
        <Link
          href="/admin/employee/admin-ops/add-employee"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#3E5ECA] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#324EB0] transition"
        >
          <Plus className="h-4 w-4" /> Add Employee
        </Link>
      </div>

      {/* Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by employee name, no. or email"
                className="h-8 w-64 rounded-lg border border-slate-200 pl-8 pr-2.5 text-xs focus:border-[#3E5ECA] focus:outline-none"
              />
            </div>

            <select
              aria-label="Status filter"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="h-8 rounded-lg border border-slate-200 px-2.5 text-xs bg-white focus:border-[#3E5ECA] focus:outline-none"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <select
              aria-label="Department filter"
              value={departmentFilter}
              onChange={(e) => {
                setDepartmentFilter(e.target.value);
                setPage(1);
              }}
              className="h-8 rounded-lg border border-slate-200 px-2.5 text-xs bg-white focus:border-[#3E5ECA] focus:outline-none"
            >
              <option value="all">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div className="relative flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 h-8 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <Download className="h-3.5 w-3.5" /> Export
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowFilterMenu((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Filter
                {(departmentFilter !== "all" || designationFilter !== "all" || locationFilter !== "all" || statusFilter !== "all" || employmentTypeFilter !== "all") && (
                  <span className="rounded-full bg-[#2d5be3] px-1.5 py-0.5 text-[10px] text-white">
                    {[departmentFilter !== "all", designationFilter !== "all", locationFilter !== "all", statusFilter !== "all", employmentTypeFilter !== "all"].filter(Boolean).length}
                  </span>
                )}
              </button>
              {showFilterMenu && (
                <div className="absolute right-0 z-30 mt-2 w-72 rounded-lg border border-slate-200 bg-white p-4 shadow-lg text-xs space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="font-semibold text-slate-800">Filters</span>
                    <button
                      type="button"
                      onClick={() => {
                        setDepartmentFilter("all");
                        setDesignationFilter("all");
                        setLocationFilter("all");
                        setStatusFilter("all");
                        setEmploymentTypeFilter("active");
                      }}
                      className="text-blue-600 hover:underline"
                    >
                      Reset
                    </button>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Department</label>
                    <select value={departmentFilter} onChange={(e) => setDepartmentFilter(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1">
                      <option value="all">All Departments</option>
                      {departments.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Designation</label>
                    <select value={designationFilter} onChange={(e) => setDesignationFilter(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1">
                      <option value="all">All Designations</option>
                      {designations.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Location</label>
                    <select value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1">
                      <option value="all">All Locations</option>
                      {locations.map((l) => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Employment Status</label>
                    <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1">
                      <option value="all">All Status</option>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Employment Type</label>
                    <select value={employmentTypeFilter} onChange={(e) => setEmploymentTypeFilter(e.target.value)} className="w-full rounded border border-slate-300 px-2 py-1">
                      <option value="all">All</option>
                      <option value="active">Active</option>
                      <option value="inactive">Resigned</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowColumnMenu((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 h-8 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <Columns className="h-3.5 w-3.5" /> Columns
            </button>

            {showColumnMenu && (
              <div className="absolute right-0 top-10 z-20 w-56 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
                <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-slate-100">
                  <span className="text-xs font-semibold text-slate-700">
                    Visible Columns
                  </span>
                  <button
                    type="button"
                    onClick={() => setVisibleColumns(DEFAULT_COLUMNS)}
                    className="inline-flex items-center gap-1 text-[11px] text-[#3E5ECA] hover:underline"
                  >
                    <RotateCcw className="h-3 w-3" /> Restore
                  </button>
                </div>
                <div className="space-y-1.5">
                  {(Object.keys(COLUMN_LABELS) as ColumnKey[]).map((col) => {
                    const checked = visibleColumns.includes(col);
                    return (
                      <label
                        key={col}
                        className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setVisibleColumns((prev) =>
                              prev.includes(col)
                                ? prev.filter((c) => c !== col)
                                : [...prev, col],
                            )
                          }
                        />
                        {COLUMN_LABELS[col]}
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th
                  aria-sort={sortKey === "name" ? (sortDir === "asc" ? "ascending" : "descending") : "none"}
                  className="px-4 py-2.5 font-semibold"
                >
                  <button
                    type="button"
                    onClick={() => toggleSort("name")}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    Employee Details <span>{sortKey === "name" ? (sortDir === "asc" ? "↑" : "↓") : "↕"}</span>
                  </button>
                </th>
                {visibleColumns.includes("employeeId") && (
                  <th className="px-4 py-2.5 font-semibold">Employee ID</th>
                )}
                {visibleColumns.includes("contact") && (
                  <th className="px-4 py-2.5 font-semibold">Contact</th>
                )}
                {visibleColumns.includes("department") && (
                  <th className="px-4 py-2.5 font-semibold">Department</th>
                )}
                {visibleColumns.includes("designation") && (
                  <th className="px-4 py-2.5 font-semibold">Designation</th>
                )}
                {visibleColumns.includes("location") && (
                  <th className="px-4 py-2.5 font-semibold">Location</th>
                )}
                {visibleColumns.includes("dateOfJoining") && (
                  <th className="px-4 py-2.5 font-semibold">Date Of Joining</th>
                )}
                {visibleColumns.includes("status") && (
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    No matching employees found.
                  </td>
                </tr>
              ) : (
                pagedRows.map((emp) => {
                  const isRevealed = Boolean(revealedPhones[emp._id]);
                  return (
                    <tr key={emp._id} onClick={() => { setDrawerEmpId(emp._id); setDrawerTab("personal"); }} className="cursor-pointer hover:bg-slate-50/60">
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-purple-100 text-[11px] font-semibold text-purple-700">
                            {(emp.firstName?.[0] ?? "")}{(emp.lastName?.[0] ?? "")}
                          </div>
                          <div>
                            <Link
                              href={`/admin/employee/information/profile?id=${emp._id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="font-semibold text-[#171E25] hover:text-[#3E5ECA] hover:underline"
                            >
                              {emp.firstName} {emp.lastName}
                            </Link>
                            <div className="text-[11px] text-slate-500">
                              #{emp.employeeIdNumber ?? emp.employeeId ?? "—"}
                            </div>
                          </div>
                        </div>
                      </td>
                      {visibleColumns.includes("employeeId") && (
                        <td className="px-4 py-2.5 font-mono text-slate-600">
                          {emp.employeeIdNumber ?? emp.employeeId ?? "—"}
                        </td>
                      )}
                      {visibleColumns.includes("contact") && (
                        <td className="px-4 py-2.5 text-slate-600">
                          <div>{emp.email || "—"}</div>
                          <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500">
                            <span>
                              {isRevealed
                                ? emp.phone || "—"
                                : maskPhone(emp.phone)}
                            </span>
                            {emp.phone && (
                              <button
                                type="button"
                                aria-label="View or reveal phone"
                                onClick={() =>
                                  setRevealedPhones((prev) => ({
                                    ...prev,
                                    [emp._id]: !prev[emp._id],
                                  }))
                                }
                                className="text-slate-400 hover:text-slate-700"
                              >
                                {isRevealed ? (
                                  <EyeOff className="h-3.5 w-3.5" />
                                ) : (
                                  <Eye className="h-3.5 w-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                      {visibleColumns.includes("department") && (
                        <td className="px-4 py-2.5 text-slate-600">
                          {emp.department || "—"}
                        </td>
                      )}
                      {visibleColumns.includes("designation") && (
                        <td className="px-4 py-2.5 text-slate-600">
                          {emp.designation || "—"}
                        </td>
                      )}
                      {visibleColumns.includes("location") && (
                        <td className="px-4 py-2.5 text-slate-600">
                          {emp.location || "—"}
                        </td>
                      )}
                      {visibleColumns.includes("dateOfJoining") && (
                        <td className="px-4 py-2.5 text-slate-600">
                          {emp.dateOfJoining || "—"}
                        </td>
                      )}
                      {visibleColumns.includes("status") && (
                        <td className="px-4 py-2.5">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              emp.status === "active"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {emp.status}
                          </span>
                        </td>
                      )}

                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/50 px-4 py-2.5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-xs"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
            <span>Total items: {filtered.length}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded border border-slate-200 bg-white p-1 disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span>
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded border border-slate-200 bg-white p-1 disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {drawerEmp && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={() => setDrawerEmpId(null)}>
          <div
            role="dialog"
            aria-modal="true"
            className="flex h-full w-full max-w-md flex-col bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {drawerEmp.firstName} {drawerEmp.lastName}
                </h2>
                <p className="text-xs text-slate-500">#{drawerEmp.employeeIdNumber ?? "—"}</p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerEmpId(null)}
                className="rounded px-2 py-1 text-xs text-slate-500 hover:bg-slate-100"
              >
                Close
              </button>
            </div>

            <div className="flex border-b border-slate-200 px-4 text-xs">
              {(
                [
                  ["personal", "Personal"],
                  ["job", "Job"],
                  ["pay", "Pay & Benefits"],
                  ["statutory", "Statutory"],
                  ["identities", "Identities"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDrawerTab(key)}
                  className={`border-b-2 px-3 py-2.5 font-medium ${
                    drawerTab === key
                      ? "border-[#2d5be3] text-[#2d5be3]"
                      : "border-transparent text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-5 text-xs space-y-3">
              {drawerTab === "personal" && (
                <>
                  <div className="flex justify-between"><span className="text-slate-500">Name</span><span className="font-medium">{drawerEmp.firstName} {drawerEmp.lastName}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Email</span><span>{drawerEmp.email ?? "—"}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Phone</span><span>{maskPhone(drawerEmp.phone)}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Gender</span><span>{drawerEmp.gender ?? "—"}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Date of Birth</span><span>{drawerEmp.dateOfBirth ?? "—"}</span></div>
                </>
              )}
              {drawerTab === "job" && (
                <>
                  <div className="flex justify-between"><span className="text-slate-500">Department</span><span>{drawerEmp.department ?? "—"}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Designation</span><span>{drawerEmp.designation ?? "—"}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Location</span><span>{drawerEmp.location ?? "—"}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Status</span><span>{drawerEmp.status}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Date of Joining</span><span>{drawerEmp.joiningDate ?? "—"}</span></div>
                </>
              )}
              {drawerTab === "pay" && (
                <>
                  <div className="flex justify-between"><span className="text-slate-500">Payment Mode</span><span>{drawerEmp.paymentMode ?? "—"}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Bank Name</span><span>{drawerEmp.bankName ?? "—"}</span></div>
                </>
              )}
              {drawerTab === "statutory" && (
                <>
                  <div className="flex justify-between"><span className="text-slate-500">PAN</span><span>{drawerEmp.pan ?? "—"}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">PF Member</span><span>{drawerEmp.isPfMember ? "Yes" : "No"}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">ESI Member</span><span>{drawerEmp.isEsiMember ? "Yes" : "No"}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">UAN</span><span>{drawerEmp.uan ?? "—"}</span></div>
                </>
              )}
              {drawerTab === "identities" && (
                <>
                  <div className="flex justify-between"><span className="text-slate-500">Employee ID</span><span>{drawerEmp.employeeIdNumber ?? "—"}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Aadhaar</span><span>{drawerEmp.aadhaarNumber ?? "—"}</span></div>
                </>
              )}
            </div>

            <div className="border-t border-slate-200 px-5 py-3 flex justify-end">
              <Link
                href={`/en/admin/employee/information/profile?id=${drawerEmp._id}`}
                className="rounded bg-[#2d5be3] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                View Details
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
