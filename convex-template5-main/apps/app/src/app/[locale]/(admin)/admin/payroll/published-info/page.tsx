"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileCheck2,
  FileText,
  Filter,
  Info,
  Loader2,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PayrollHeader } from "../payroll-header";

export default function PublishedInformationPage() {
  const { current, workspaces } = useWorkspace();
  const effectiveWorkspaceId = current ?? workspaces[0]?._id;

  const [periodMonth, setPeriodMonth] = useState("2026-11");
  const [searchTerm, setSearchTerm] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  // Queries
  const governance = useQuery(
    api.payrollGovernance.getPayrollGovernanceState,
    effectiveWorkspaceId
      ? { workspaceId: effectiveWorkspaceId, periodMonth }
      : "skip",
  );

  const employees = useQuery(
    api.employees.list,
    effectiveWorkspaceId ? { workspaceId: effectiveWorkspaceId } : "skip",
  );

  const updateControl = useMutation(
    api.payrollGovernance.updatePayrollGovernanceControl,
  );

  const activeEmployees = useMemo(() => {
    if (!employees) return [];
    return employees.filter((e) => e.status === "active");
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    return activeEmployees.filter((e) => {
      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase();
      const name = `${e.firstName} ${e.lastName}`.toLowerCase();
      const code = (e.employeeIdNumber ?? "").toLowerCase();
      return name.includes(term) || code.includes(term);
    });
  }, [activeEmployees, searchTerm]);

  const handleToggleRelease = async () => {
    if (!effectiveWorkspaceId) return;

    const currentVal = governance?.employeeViewReleased ?? false;
    const action = currentVal ? "Hold" : "Release";
    const reason = prompt(
      `Please provide administrative reason to ${action} payslip visibility for ${periodMonth}:`,
    );

    if (!reason || !reason.trim()) {
      alert("An audit reason is required for payslip release/hold actions.");
      return;
    }

    setIsUpdating(true);
    try {
      await updateControl({
        workspaceId: effectiveWorkspaceId,
        periodMonth,
        field: "employeeViewReleased",
        value: !currentVal,
        reason: reason.trim(),
      });
    } catch (err: unknown) {
      alert(`Action failed: ${(err as Error).message}`);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans">
      <PayrollHeader
        currentTab="publishedinfo"
        currentSubTitle="Employee Payslip Release"
      />

      <main className="flex-1 p-3 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
        {/* Module Title Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-sky-50 text-sky-700 rounded-md">
                <FileText className="w-5 h-5" />
              </span>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                Employee Payroll Visibility & Payslip Release
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Control the publication and employee self-service (ESS) release of
              monthly salary slips and tax statements.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs">
              <span className="text-slate-500 font-medium">
                Payroll Period:
              </span>
              <select
                value={periodMonth}
                onChange={(e) => setPeriodMonth(e.target.value)}
                className="bg-transparent font-bold text-slate-800 outline-none cursor-pointer"
              >
                <option value="2026-11">November 2026</option>
                <option value="2026-10">October 2026</option>
                <option value="2026-09">September 2026</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleToggleRelease}
              disabled={isUpdating}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 shadow-xs ${
                governance?.employeeViewReleased
                  ? "bg-amber-100 text-amber-800 hover:bg-amber-200"
                  : "bg-emerald-600 text-white hover:bg-emerald-700"
              }`}
            >
              {governance?.employeeViewReleased ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Hold Payslip Visibility</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>Release Payslips to Employees</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Visibility Banner */}
        <div
          className={`p-4 rounded-xl border flex items-center justify-between text-xs ${
            governance?.employeeViewReleased
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-amber-50 border-amber-200 text-amber-800"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {governance?.employeeViewReleased ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
            )}
            <div>
              <span className="font-bold block">
                {governance?.employeeViewReleased
                  ? "Payslips are currently Released & Live for Employees"
                  : "Payslips are currently On Hold & Hidden"}
              </span>
              <span className="text-[11px] opacity-80">
                {governance?.employeeViewReleased
                  ? `All ${activeEmployees.length} active employees can view, preview and download their PDF payslips via the Employee ESS portal.`
                  : "Employees cannot access or view salary slips for this period until an administrator triggers release."}
              </span>
            </div>
          </div>
          <Link
            href="/admin/payroll/governance"
            className="font-semibold underline hover:opacity-100"
          >
            Audit Governance Controls
          </Link>
        </div>

        {/* Eligible Employees Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-500" />
              <h3 className="text-sm font-bold text-slate-900">
                Workforce Publication Roster ({activeEmployees.length}{" "}
                employees)
              </h3>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search employee..."
                className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-xs">
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-3">Department</th>
                  <th className="py-3 px-3">Designation</th>
                  <th className="py-3 px-3">Period</th>
                  <th className="py-3 px-3">Publication Status</th>
                  <th className="py-3 px-4 text-right">ESS Visibility</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {employees === undefined ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 text-center text-slate-400"
                    >
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                        <span>Loading publication roster...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredEmployees.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 text-center text-slate-400"
                    >
                      No employees match the filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredEmployees.map((emp) => (
                    <tr
                      key={emp._id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        <div>
                          {emp.firstName} {emp.lastName}
                        </div>
                        <div className="text-[11px] text-slate-400 font-normal">
                          {emp.employeeIdNumber ??
                            emp._id.slice(-6).toUpperCase()}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {emp.department ?? "General"}
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {emp.designation ?? "Associate"}
                      </td>
                      <td className="py-3 px-3 text-slate-800 font-medium">
                        {periodMonth}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                            governance?.employeeViewReleased
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}
                        >
                          {governance?.employeeViewReleased
                            ? "PUBLISHED"
                            : "ON HOLD"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span
                          className={`text-xs font-semibold ${
                            governance?.employeeViewReleased
                              ? "text-emerald-700"
                              : "text-slate-400"
                          }`}
                        >
                          {governance?.employeeViewReleased
                            ? "Visible to Employee"
                            : "Hidden"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
