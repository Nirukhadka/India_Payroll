"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import {
  ArrowLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Filter,
  Loader2,
  Plus,
  Search,
  Shield,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

type SheetPresetId =
  | "all_employee_info"
  | "basic_information"
  | "personal_pii"
  | "location_gender";

const PRESETS: {
  id: SheetPresetId;
  title: string;
  description: string;
  folder: string;
}[] = [
  {
    id: "all_employee_info",
    title: "All Employee Info",
    description: "Complete employee master sheet with status and joining dates",
    folder: "Employee List",
  },
  {
    id: "basic_information",
    title: "Basic Information",
    description: "Employee ID, name, department, designation, and location",
    folder: "Employee List",
  },
  {
    id: "personal_pii",
    title: "Personal Information (PII Data)",
    description: "Restricted PII sheet: DOB, gender, email, and masked phone",
    folder: "Employee List",
  },
  {
    id: "location_gender",
    title: "Location-wise Gender Headcount",
    description: "Live headcount breakdown by work location and gender",
    folder: "Headcount Summaries",
  },
];

function maskPhone(phone?: string) {
  if (!phone) return "—";
  const digits = phone.replace(/\D/g, "");
  if (digits.length <= 4) return "****";
  return `${"*".repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

export default function AnalyticsHubPage() {
  const { current: workspaceId } = useWorkspace();
  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );

  const [activePreset, setActivePreset] =
    useState<SheetPresetId>("all_employee_info");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [viewAllMode, setViewAllMode] = useState(false);

  const filteredEmployees = useMemo(() => {
    const list = employees ?? [];
    const q = search.trim().toLowerCase();
    return list.filter((emp: any) => {
      if (statusFilter !== "all" && emp.status !== statusFilter) return false;
      if (!q) return true;
      const name = `${emp.firstName ?? ""} ${emp.lastName ?? ""}`.toLowerCase();
      return (
        name.includes(q) ||
        (emp.employeeId ?? "").toLowerCase().includes(q) ||
        (emp.email ?? "").toLowerCase().includes(q) ||
        (emp.department ?? "").toLowerCase().includes(q) ||
        (emp.location ?? "").toLowerCase().includes(q)
      );
    });
  }, [employees, search, statusFilter]);

  const locationGenderSummary = useMemo(() => {
    const map = new Map<
      string,
      { location: string; male: number; female: number; other: number; total: number }
    >();
    for (const emp of filteredEmployees as any[]) {
      const loc = emp.location || "Unassigned";
      const cur = map.get(loc) ?? {
        location: loc,
        male: 0,
        female: 0,
        other: 0,
        total: 0,
      };
      const g = (emp.gender ?? "").toLowerCase();
      if (g === "male") cur.male += 1;
      else if (g === "female") cur.female += 1;
      else cur.other += 1;
      cur.total += 1;
      map.set(loc, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [filteredEmployees]);

  const handleExportCsv = () => {
    if (activePreset === "location_gender") {
      const headers = ["Location", "Male", "Female", "Other/Unspecified", "Total"];
      const rows = locationGenderSummary.map((r) => [
        r.location,
        String(r.male),
        String(r.female),
        String(r.other),
        String(r.total),
      ]);
      const csv = [headers, ...rows]
        .map((row) => row.map((v) => `"${v.replace(/"/g, '""')}"`).join(","))
        .join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "location-gender-headcount.csv";
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    const headers = [
      "Emp ID",
      "Emp Name",
      "DOJ",
      "Gender",
      "Email ID",
      "Department",
      "Designation",
      "Location",
      "Status",
    ];
    const rows = (filteredEmployees as any[]).map((e) => [
      e.employeeId ?? "",
      `${e.firstName ?? ""} ${e.lastName ?? ""}`.trim(),
      e.dateOfJoining ?? "",
      e.gender ?? "",
      e.email ?? "",
      e.department ?? "",
      e.designation ?? "",
      e.location ?? "",
      e.status ?? "",
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${v.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activePreset}.csv`;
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

  const currentPreset = PRESETS.find((p) => p.id === activePreset) ?? PRESETS[0]!;

  return (
    <div className="space-y-4">
      {/* Breadcrumb & Header */}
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
            <span className="font-medium text-slate-700">Analytics Hub</span>
          </div>
          <h1 className="text-xl font-bold text-[#171E25]">Analytics Hub</h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewAllMode((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            {viewAllMode ? (
              <>
                <ArrowLeft className="h-3.5 w-3.5" /> Go Back
              </>
            ) : (
              "View All"
            )}
          </button>
          <Link
            href="/admin/employee/admin-ops/add-employee"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#3E5ECA] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#324EB0] transition"
          >
            <Plus className="h-3.5 w-3.5" /> Add Employee
          </Link>
        </div>
      </div>

      {/* Recent Presets Strip */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {viewAllMode ? "All Analytics Sheets" : "Recent"}
          </span>
          <span className="text-xs text-slate-500">
            Live Convex Data · Total Employees: {employees.length}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PRESETS.map((preset) => {
            const isActive = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setActivePreset(preset.id);
                  setViewAllMode(false);
                }}
                className={`text-left rounded-xl border p-3 transition ${
                  isActive
                    ? "border-[#3E5ECA] bg-[#EEF2FF]"
                    : "border-slate-200 bg-slate-50/50 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <FileSpreadsheet
                    className={`h-4 w-4 ${
                      isActive ? "text-[#3E5ECA]" : "text-slate-500"
                    }`}
                  />
                  <span className="text-[10px] font-medium text-slate-500">
                    {preset.folder}
                  </span>
                </div>
                <div className="text-xs font-semibold text-[#171E25]">
                  {preset.title}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                  {preset.description}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Sheet Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#3E5ECA]" />
            <h2 className="text-sm font-semibold text-[#171E25]">
              {currentPreset.title}
            </h2>
            {activePreset === "personal_pii" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                <Shield className="h-3 w-3" /> Admin PII View
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search sheet..."
                className="h-8 w-48 rounded-lg border border-slate-200 pl-8 pr-2.5 text-xs focus:border-[#3E5ECA] focus:outline-none"
              />
            </div>

            <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 h-8">
              <Filter className="h-3.5 w-3.5 text-slate-400" />
              <select
                aria-label="Status filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="text-xs bg-transparent focus:outline-none"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 h-8 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
        </div>

        {/* Sheet Table */}
        <div className="overflow-x-auto">
          {activePreset === "location_gender" ? (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Location</th>
                  <th className="px-4 py-2.5 font-semibold">Male</th>
                  <th className="px-4 py-2.5 font-semibold">Female</th>
                  <th className="px-4 py-2.5 font-semibold">
                    Other / Unspecified
                  </th>
                  <th className="px-4 py-2.5 font-semibold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {locationGenderSummary.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-slate-500"
                    >
                      No matching records found.
                    </td>
                  </tr>
                ) : (
                  locationGenderSummary.map((row) => (
                    <tr key={row.location} className="hover:bg-slate-50/60">
                      <td className="px-4 py-2.5 font-medium text-slate-800">
                        {row.location}
                      </td>
                      <td className="px-4 py-2.5">{row.male}</td>
                      <td className="px-4 py-2.5">{row.female}</td>
                      <td className="px-4 py-2.5">{row.other}</td>
                      <td className="px-4 py-2.5 font-semibold">{row.total}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Emp ID</th>
                  <th className="px-4 py-2.5 font-semibold">Emp Name</th>
                  <th className="px-4 py-2.5 font-semibold">DOJ</th>
                  {activePreset !== "basic_information" && (
                    <th className="px-4 py-2.5 font-semibold">Gender</th>
                  )}
                  {activePreset === "personal_pii" ? (
                    <>
                      <th className="px-4 py-2.5 font-semibold">DOB</th>
                      <th className="px-4 py-2.5 font-semibold">Phone</th>
                    </>
                  ) : (
                    <>
                      <th className="px-4 py-2.5 font-semibold">Department</th>
                      <th className="px-4 py-2.5 font-semibold">Designation</th>
                    </>
                  )}
                  <th className="px-4 py-2.5 font-semibold">Email ID</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEmployees.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-8 text-center text-slate-500"
                    >
                      No matching employees found.
                    </td>
                  </tr>
                ) : (
                  filteredEmployees.map((emp: any) => (
                    <tr key={emp._id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-2.5 font-mono text-slate-600">
                        {emp.employeeId}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-slate-800">
                        <Link
                          href={`/admin/employee/information/profile?id=${emp._id}`}
                          className="hover:text-[#3E5ECA] hover:underline"
                        >
                          {emp.firstName} {emp.lastName}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">
                        {emp.dateOfJoining || "—"}
                      </td>
                      {activePreset !== "basic_information" && (
                        <td className="px-4 py-2.5 text-slate-600">
                          {emp.gender || "—"}
                        </td>
                      )}
                      {activePreset === "personal_pii" ? (
                        <>
                          <td className="px-4 py-2.5 text-slate-600">
                            {emp.dateOfBirth || "—"}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-slate-600">
                            {maskPhone(emp.phone)}
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-4 py-2.5 text-slate-600">
                            {emp.department || "—"}
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">
                            {emp.designation || "—"}
                          </td>
                        </>
                      )}
                      <td className="px-4 py-2.5 text-slate-600">
                        {emp.email || "—"}
                      </td>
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
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/50 px-4 py-2 text-xs text-slate-500">
          <span>
            Total Items: {employees.length} · Filtered Items:{" "}
            {activePreset === "location_gender"
              ? locationGenderSummary.length
              : filteredEmployees.length}
          </span>
        </div>
      </div>
    </div>
  );
}
