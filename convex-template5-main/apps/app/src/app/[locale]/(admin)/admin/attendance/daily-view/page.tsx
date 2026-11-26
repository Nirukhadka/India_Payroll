"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Filter,
  Info,
  Loader2,
  LogOut,
  Search,
  SlidersHorizontal,
  User,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AttendanceHeader } from "../attendance-header";

export default function DailyAttendancePage() {
  const { current, workspaces } = useWorkspace();
  const effectiveWorkspaceId = current ?? workspaces[0]?._id;

  // Selected operational date (defaults to Nov 26, 2026 for development)
  const [selectedDate, setSelectedDate] = useState("2026-11-26");
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [shiftFilter, setShiftFilter] = useState("all");

  // Queries
  const liveEmployees = useQuery(
    api.employees.list,
    effectiveWorkspaceId ? { workspaceId: effectiveWorkspaceId } : "skip",
  );

  const liveAttendance = useQuery(
    api.attendance.list,
    effectiveWorkspaceId
      ? {
          workspaceId: effectiveWorkspaceId,
          startDate: selectedDate,
          endDate: selectedDate,
        }
      : "skip",
  );

  const liveShifts = useQuery(
    api.attendance.listShifts,
    effectiveWorkspaceId ? { workspaceId: effectiveWorkspaceId } : "skip",
  );

  const shiftMap = useMemo(() => {
    const map = new Map<string, { name: string; code: string; time: string }>();
    (liveShifts ?? []).forEach((s) => {
      map.set(s._id, {
        name: s.name,
        code: s.code,
        time: `${s.startTime}-${s.endTime}`,
      });
    });
    return map;
  }, [liveShifts]);

  // Map attendance by employee ID
  const attendanceMap = useMemo(() => {
    const map = new Map<string, any>();
    (liveAttendance ?? []).forEach((r) => {
      map.set(r.employeeId, r);
    });
    return map;
  }, [liveAttendance]);

  // Unique departments for filter
  const departments = useMemo(() => {
    const set = new Set<string>();
    (liveEmployees ?? []).forEach((e) => {
      if (e.department) set.add(e.department);
    });
    return Array.from(set).sort();
  }, [liveEmployees]);

  // Combine active employees with their attendance for selectedDate
  const dailyRows = useMemo(() => {
    if (!liveEmployees) return [];

    return liveEmployees
      .filter((e) => e.status === "active")
      .map((emp) => {
        const att = attendanceMap.get(emp._id);
        const shiftInfo = att?.shiftId
          ? shiftMap.get(att.shiftId)
          : { name: "General Shift", code: "GEN", time: "09:00-18:00" };

        let displayStatus: "present" | "absent" | "half_day" | "paid_leave" | "unpaid_leave" | "holiday" | "weekly_off" = "absent";
        let isMissingPunch = false;

        if (att) {
          displayStatus = att.status;
          if (
            att.completionStatus === "missing_in" ||
            att.completionStatus === "missing_out" ||
            att.completionStatus === "single_punch"
          ) {
            isMissingPunch = true;
          }
        }

        const isLateIn = Boolean(att?.lateInMinutes && att.lateInMinutes > 0);
        const isEarlyOut = Boolean(att?.earlyOutMinutes && att.earlyOutMinutes > 0);

        return {
          employeeId: emp._id,
          employeeCode: emp.employeeIdNumber ?? emp._id.slice(-6).toUpperCase(),
          fullName: `${emp.firstName || ""} ${emp.lastName || ""}`.trim() || "Employee",
          department: emp.department ?? "General",
          designation: emp.designation ?? "Associate",
          shiftName: shiftInfo?.name || "General Shift",
          shiftCode: shiftInfo?.code || "GEN",
          firstIn: att?.checkInTime ?? "-",
          lastOut: att?.checkOutTime ?? "-",
          totalWorkingHours: att?.workDurationHours ?? 0,
          status: displayStatus,
          isMissingPunch,
          isLateIn,
          isEarlyOut,
          lateInMinutes: att?.lateInMinutes ?? 0,
          earlyOutMinutes: att?.earlyOutMinutes ?? 0,
        };
      });
  }, [liveEmployees, attendanceMap, shiftMap]);

  // Metrics calculation
  const summaryMetrics = useMemo(() => {
    const total = dailyRows.length;
    let present = 0;
    let absent = 0;
    let onLeave = 0;
    let lateIn = 0;
    let earlyOut = 0;

    dailyRows.forEach((r) => {
      if (r.status === "present" || r.status === "half_day") present++;
      else if (r.status === "paid_leave" || r.status === "unpaid_leave" || r.status === "holiday") onLeave++;
      else absent++;

      if (r.isLateIn) lateIn++;
      if (r.isEarlyOut) earlyOut++;
    });

    return { total, present, absent, onLeave, lateIn, earlyOut };
  }, [dailyRows]);

  // Filtered rows
  const filteredRows = useMemo(() => {
    return dailyRows.filter((r) => {
      const matchesSearch =
        !searchTerm ||
        r.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.employeeCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.department.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesDept = departmentFilter === "all" || r.department === departmentFilter;
      const matchesShift = shiftFilter === "all" || r.shiftCode === shiftFilter;
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "present" && (r.status === "present" || r.status === "half_day")) ||
        (statusFilter === "absent" && r.status === "absent") ||
        (statusFilter === "on_leave" && (r.status === "paid_leave" || r.status === "unpaid_leave")) ||
        (statusFilter === "late_in" && r.isLateIn) ||
        (statusFilter === "missing_punch" && r.isMissingPunch);

      return matchesSearch && matchesDept && matchesShift && matchesStatus;
    });
  }, [dailyRows, searchTerm, departmentFilter, shiftFilter, statusFilter]);

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <AttendanceHeader currentTab="daily" currentPageTitle="Daily Attendance (Who Is In)" />

      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-16">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Link href="/admin" className="hover:text-slate-800 transition-colors">
            Home
          </Link>
          <span>&gt;</span>
          <span className="text-slate-700">Attendance</span>
          <span>&gt;</span>
          <span className="font-semibold text-slate-900">Daily Attendance (Who Is In)</span>
        </div>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* OPERATIONAL SUMMARY KPI CARDS                                       */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-2xs">
            <span className="text-[11px] font-medium text-slate-400 block mb-1">Total Employees</span>
            <span className="text-xl font-bold text-slate-900">{summaryMetrics.total}</span>
          </div>

          <div className="rounded-lg border border-emerald-100 bg-emerald-50/50 p-3.5 shadow-2xs">
            <span className="text-[11px] font-medium text-emerald-700 block mb-1 flex items-center gap-1">
              <UserCheck className="h-3 w-3" />
              <span>Present Today</span>
            </span>
            <span className="text-xl font-bold text-emerald-700">{summaryMetrics.present}</span>
          </div>

          <div className="rounded-lg border border-rose-100 bg-rose-50/50 p-3.5 shadow-2xs">
            <span className="text-[11px] font-medium text-rose-700 block mb-1 flex items-center gap-1">
              <UserX className="h-3 w-3" />
              <span>Absent Today</span>
            </span>
            <span className="text-xl font-bold text-rose-700">{summaryMetrics.absent}</span>
          </div>

          <div className="rounded-lg border border-amber-100 bg-amber-50/50 p-3.5 shadow-2xs">
            <span className="text-[11px] font-medium text-amber-700 block mb-1 flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              <span>On Leave</span>
            </span>
            <span className="text-xl font-bold text-amber-700">{summaryMetrics.onLeave}</span>
          </div>

          <div className="rounded-lg border border-sky-100 bg-sky-50/50 p-3.5 shadow-2xs">
            <span className="text-[11px] font-medium text-sky-700 block mb-1 flex items-center gap-1">
              <Clock className="h-3 w-3" />
              <span>Late In</span>
            </span>
            <span className="text-xl font-bold text-sky-700">{summaryMetrics.lateIn}</span>
          </div>

          <div className="rounded-lg border border-purple-100 bg-purple-50/50 p-3.5 shadow-2xs">
            <span className="text-[11px] font-medium text-purple-700 block mb-1 flex items-center gap-1">
              <LogOut className="h-3 w-3" />
              <span>Early Out</span>
            </span>
            <span className="text-xl font-bold text-purple-700">{summaryMetrics.earlyOut}</span>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* FILTER TOOLBAR                                                      */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-3 p-3.5 rounded-lg border border-[#E2E8F0] bg-white shadow-2xs">
          {/* Date Picker & Search */}
          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-xs">
              <Calendar className="h-3.5 w-3.5 text-slate-500" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent font-semibold text-slate-800 outline-none cursor-pointer"
              />
            </div>

            <div className="relative w-full sm:w-60">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search employee, ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-sky-500 focus:bg-white transition-all"
              />
            </div>
          </div>

          {/* Dropdown Filters */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              aria-label="Department Filter"
              className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none cursor-pointer"
            >
              <option value="all">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Status Filter"
              className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="present">Present / Half Day</option>
              <option value="absent">Absent</option>
              <option value="on_leave">On Leave</option>
              <option value="late_in">Late Arrival</option>
              <option value="missing_punch">Missing Punch</option>
            </select>

            <Link
              href="/admin/attendance/exceptions"
              className="inline-flex items-center gap-1.5 rounded border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition-colors"
            >
              <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
              <span>Exceptions</span>
            </Link>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* ATTENDANCE TABLE                                                    */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        <div className="rounded-lg border border-[#E2E8F0] bg-white shadow-2xs overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[750px]">
            <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Department & Designation</th>
                <th className="py-3 px-4">Shift</th>
                <th className="py-3 px-4 text-center">First In</th>
                <th className="py-3 px-4 text-center">Last Out</th>
                <th className="py-3 px-4 text-center">Work Hours</th>
                <th className="py-3 px-4">Attendance Status</th>
                <th className="py-3 px-4 text-right">Exceptions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <Users className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-600">No attendance records found</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      No matching records found for date {selectedDate}.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredRows.map((r) => (
                  <tr key={r.employeeId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{r.fullName}</div>
                      <div className="text-[11px] text-slate-400">#{r.employeeCode}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <div>{r.department}</div>
                      <div className="text-[11px] text-slate-400">{r.designation}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700">
                        {r.shiftCode}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-medium text-slate-800">{r.firstIn}</td>
                    <td className="py-3 px-4 text-center font-medium text-slate-800">{r.lastOut}</td>
                    <td className="py-3 px-4 text-center font-bold text-slate-900">
                      {r.totalWorkingHours > 0 ? `${r.totalWorkingHours} hrs` : "-"}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                          r.status === "present"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : r.status === "half_day"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : r.status === "paid_leave"
                            ? "bg-sky-50 text-sky-700 border border-sky-200"
                            : r.status === "weekly_off"
                            ? "bg-purple-50 text-purple-700 border border-purple-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        {r.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {r.isMissingPunch ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                          Missing Punch
                        </span>
                      ) : r.isLateIn ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded">
                          +{r.lateInMinutes}m Late
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400">None</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}