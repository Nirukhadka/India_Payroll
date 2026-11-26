"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import {
  AlertCircle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  Filter,
  Info,
  Loader2,
  Search,
  User,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { WorkforceHeader } from "../workforce-header";

interface LeaveRecord {
  _id: Id<"leaveRequests">;
  employeeId: Id<"employees">;
  leaveType:
    | "casual"
    | "sick"
    | "earned"
    | "unpaid"
    | "restricted_holiday"
    | "comp_off";
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  session?: "full_day" | "session_1" | "session_2";
  daysCount: number;
  reason: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  createdAt: number;
}

export default function TeamLeaveCalendarPage() {
  const { current, workspaces } = useWorkspace();
  const effectiveWorkspaceId = current ?? workspaces[0]?._id;

  // Selected Year & Month (Defaults to Nov 2026 for development workspace)
  const [currentYear, setCurrentYear] = useState(2026);
  const [currentMonth, setCurrentMonth] = useState(10); // 10 = November (0-based)
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [leaveTypeFilter, setLeaveTypeFilter] = useState("all");

  // Drawer state for selected date
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // Queries from Convex
  const liveLeaves = useQuery(
    api.leaves.list,
    effectiveWorkspaceId ? { workspaceId: effectiveWorkspaceId } : "skip",
  );

  const liveEmployees = useQuery(
    api.employees.list,
    effectiveWorkspaceId ? { workspaceId: effectiveWorkspaceId } : "skip",
  );

  const liveHolidays = useQuery(
    api.leaves.getHolidays,
    effectiveWorkspaceId
      ? { workspaceId: effectiveWorkspaceId, year: currentYear }
      : "skip",
  );

  // Build employee lookup map
  const empMap = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        code: string;
        dept: string;
        desig: string;
        email?: string;
        initials: string;
        color: string;
      }
    >();

    const colors = [
      "bg-purple-100 text-purple-700",
      "bg-sky-100 text-sky-700",
      "bg-emerald-100 text-emerald-700",
      "bg-amber-100 text-amber-700",
      "bg-indigo-100 text-indigo-700",
      "bg-rose-100 text-rose-700",
    ];

    (liveEmployees ?? []).forEach((emp, i) => {
      const name =
        `${emp.firstName || ""} ${emp.lastName || ""}`.trim() || "Employee";
      const initials = (
        (emp.firstName?.[0] || "") +
        (emp.lastName?.[0] || emp.firstName?.[1] || "E")
      ).toUpperCase();
      const code =
        emp.employeeIdNumber ??
        (emp._id ? emp._id.slice(-6).toUpperCase() : "EMP");
      const color = colors[i % colors.length] ?? "bg-slate-100 text-slate-700";
      map.set(emp._id, {
        name,
        code,
        dept: emp.department ?? "General",
        desig: emp.designation ?? "Associate",
        email: emp.email,
        initials,
        color,
      });
    });

    return map;
  }, [liveEmployees]);

  // Unique departments for filter
  const departments = useMemo(() => {
    const set = new Set<string>();
    (liveEmployees ?? []).forEach((e) => {
      if (e.department) set.add(e.department);
    });
    return Array.from(set).sort();
  }, [liveEmployees]);

  // Month navigation
  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  // Generate calendar days for current month
  const calendarMatrix = useMemo(() => {
    const firstDay = new Date(currentYear, currentMonth, 1).getDay(); // 0 is Sunday
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();

    const matrix: Array<{
      dayNumber: number;
      dateString: string; // YYYY-MM-DD
      isCurrentMonth: boolean;
      isWeekend: boolean;
    }> = [];

    // Prev month padding
    for (let i = firstDay - 1; i >= 0; i--) {
      const dayNum = daysInPrevMonth - i;
      const prevM = currentMonth === 0 ? 12 : currentMonth;
      const prevY = currentMonth === 0 ? currentYear - 1 : currentYear;
      const dateString = `${prevY}-${String(prevM).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
      matrix.push({
        dayNumber: dayNum,
        dateString,
        isCurrentMonth: false,
        isWeekend: false,
      });
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const dateString = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const dayOfWeek = new Date(currentYear, currentMonth, d).getDay();
      matrix.push({
        dayNumber: d,
        dateString,
        isCurrentMonth: true,
        isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
      });
    }

    // Next month padding to fill 35 or 42 slots
    const totalSlots = matrix.length <= 35 ? 35 : 42;
    const remaining = totalSlots - matrix.length;
    for (let d = 1; d <= remaining; d++) {
      const nextM = currentMonth === 11 ? 1 : currentMonth + 2;
      const nextY = currentMonth === 11 ? currentYear + 1 : currentYear;
      const dateString = `${nextY}-${String(nextM).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      matrix.push({
        dayNumber: d,
        dateString,
        isCurrentMonth: false,
        isWeekend: false,
      });
    }

    return matrix;
  }, [currentYear, currentMonth]);

  // Build active leaves map: dateString -> Array<LeaveRecord>
  const activeLeavesByDate = useMemo(() => {
    const map = new Map<string, LeaveRecord[]>();

    (liveLeaves ?? []).forEach((leave) => {
      // Respect status: approved or pending
      if (leave.status !== "approved" && leave.status !== "pending") return;

      // Filter by department
      if (departmentFilter !== "all") {
        const emp = empMap.get(leave.employeeId);
        if (emp?.dept !== departmentFilter) return;
      }

      // Filter by leave type
      if (leaveTypeFilter !== "all" && leave.leaveType !== leaveTypeFilter) {
        return;
      }

      // Iterate dates from startDate to endDate
      const cur = new Date(leave.startDate);
      const end = new Date(leave.endDate);

      while (cur <= end) {
        const y = cur.getFullYear();
        const m = String(cur.getMonth() + 1).padStart(2, "0");
        const d = String(cur.getDate()).padStart(2, "0");
        const dateKey = `${y}-${m}-${d}`;

        const list = map.get(dateKey) ?? [];
        list.push(leave as LeaveRecord);
        map.set(dateKey, list);

        cur.setDate(cur.getDate() + 1);
      }
    });

    return map;
  }, [liveLeaves, departmentFilter, leaveTypeFilter, empMap]);

  // Holidays lookup map
  const holidayMap = useMemo(() => {
    const map = new Map<string, { name: string; type: string }>();
    (liveHolidays ?? []).forEach((h) => {
      map.set(h.date, { name: h.name, type: h.type });
    });
    return map;
  }, [liveHolidays]);

  // Format Helpers
  const formatLeaveTypeName = (type: string) => {
    switch (type) {
      case "casual":
        return "Casual Leave";
      case "sick":
        return "Sick Leave";
      case "earned":
        return "Earned Leave";
      case "restricted_holiday":
        return "Restricted Holiday";
      case "comp_off":
        return "Comp Off";
      case "unpaid":
        return "Unpaid LOP";
      default:
        return type.toUpperCase();
    }
  };

  const getLeaveTypeColor = (type: string) => {
    switch (type) {
      case "casual":
        return "bg-sky-500 text-white";
      case "sick":
        return "bg-emerald-500 text-white";
      case "earned":
        return "bg-amber-500 text-white";
      case "restricted_holiday":
        return "bg-purple-500 text-white";
      case "comp_off":
        return "bg-indigo-500 text-white";
      default:
        return "bg-slate-500 text-white";
    }
  };

  // Leaves for selected date drawer
  const selectedDateLeaves = selectedDate
    ? activeLeavesByDate.get(selectedDate) ?? []
    : [];
  const selectedDateHoliday = selectedDate
    ? holidayMap.get(selectedDate)
    : null;

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <WorkforceHeader
        currentCategory="leave"
        currentPageTitle="Team Leave Calendar"
      />

      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-16">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Link
            href="/admin"
            className="hover:text-slate-800 transition-colors"
          >
            Home
          </Link>
          <span>&gt;</span>
          <Link
            href="/admin/leave/overview"
            className="hover:text-slate-800 transition-colors"
          >
            Leave
          </Link>
          <span>&gt;</span>
          <span className="font-semibold text-slate-900">
            Team Leave Calendar
          </span>
        </div>

        {/* Calendar Navigation & Filters Toolbar */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4 rounded-lg border border-[#E2E8F0] bg-white shadow-2xs">
          {/* Month Switcher */}
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-1 rounded hover:bg-white text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                aria-label="Previous Month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-4 text-xs font-bold text-slate-800 min-w-[130px] text-center">
                {monthNames[currentMonth]} {currentYear}
              </span>
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-1 rounded hover:bg-white text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                aria-label="Next Month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setCurrentYear(2026);
                setCurrentMonth(10);
              }}
              className="text-xs font-semibold text-sky-700 hover:text-sky-900 px-2 py-1 rounded bg-sky-50 border border-sky-100 transition-colors cursor-pointer"
            >
              Today (Nov &apos;26)
            </button>
          </div>

          {/* Filters & Actions */}
          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end">
            {/* Department Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">
                Dept:
              </span>
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                aria-label="Filter Department"
                className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none cursor-pointer"
              >
                <option value="all">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            {/* Leave Type Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">
                Type:
              </span>
              <select
                value={leaveTypeFilter}
                onChange={(e) => setLeaveTypeFilter(e.target.value)}
                aria-label="Filter Leave Type"
                className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none cursor-pointer"
              >
                <option value="all">All Leave Types</option>
                <option value="casual">Casual Leave</option>
                <option value="sick">Sick Leave</option>
                <option value="earned">Earned Leave</option>
                <option value="restricted_holiday">Restricted Holiday</option>
                <option value="comp_off">Comp Off</option>
                <option value="unpaid">Unpaid LOP</option>
              </select>
            </div>

            <Link
              href="/admin/workflow/leave"
              className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <Eye className="h-3.5 w-3.5 text-slate-500" />
              <span>Leave Workflow</span>
            </Link>
          </div>
        </div>

        {/* Calendar Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-2 text-[11px] text-slate-500">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
              <span>Casual Leave</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              <span>Sick Leave</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              <span>Earned Leave</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-purple-500" />
              <span>Restricted Holiday</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
              <span>Comp Off</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              <span>Public Holiday</span>
            </div>
          </div>
          <span className="text-[10px] text-slate-400">
            Click any date card to view employee details
          </span>
        </div>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* INTERACTIVE MONTHLY CALENDAR GRID                                   */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        <div className="rounded-lg border border-[#E2E8F0] bg-white shadow-2xs overflow-x-auto">
          <div className="min-w-[700px]">
            {/* Weekday Headers */}
            <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50 text-center text-xs font-bold text-slate-600">
              <div className="py-2.5 text-rose-600">Sun</div>
              <div className="py-2.5">Mon</div>
              <div className="py-2.5">Tue</div>
              <div className="py-2.5">Wed</div>
              <div className="py-2.5">Thu</div>
              <div className="py-2.5">Fri</div>
              <div className="py-2.5 text-slate-400">Sat</div>
            </div>

            {/* Calendar Days Matrix */}
            <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
              {calendarMatrix.map((item, idx) => {
                const dayLeaves = activeLeavesByDate.get(item.dateString) ?? [];
                const holiday = holidayMap.get(item.dateString);
                const isSelected = selectedDate === item.dateString;

                return (
                  <button
                    key={`${item.dateString}-${idx}`}
                    type="button"
                    onClick={() => setSelectedDate(item.dateString)}
                    className={`min-h-[96px] p-2 text-left flex flex-col justify-between transition-all cursor-pointer relative group ${
                      !item.isCurrentMonth
                        ? "bg-slate-50/50 text-slate-300"
                        : item.isWeekend
                          ? "bg-slate-50/30 text-slate-600 hover:bg-sky-50/40"
                          : "bg-white text-slate-800 hover:bg-sky-50/40"
                    } ${isSelected ? "ring-2 ring-sky-500 bg-sky-50/60 z-10" : ""}`}
                  >
                    {/* Top Row: Day Number & Holiday Tag */}
                    <div className="flex items-start justify-between w-full">
                      <span
                        className={`text-xs font-semibold rounded-full h-5 w-5 flex items-center justify-center ${
                          item.dateString === "2026-11-26"
                            ? "bg-sky-600 text-white font-bold"
                            : item.isWeekend
                              ? "text-slate-400"
                              : "text-slate-700"
                        }`}
                      >
                        {item.dayNumber}
                      </span>

                      {holiday && item.isCurrentMonth && (
                        <span className="text-[9px] px-1 py-0.2 rounded font-semibold bg-rose-50 text-rose-700 border border-rose-100 max-w-[70px] truncate">
                          {holiday.name}
                        </span>
                      )}
                    </div>

                    {/* Middle: Leave Type Summary Chips */}
                    <div className="space-y-1 my-1 w-full">
                      {dayLeaves.slice(0, 2).map((l, lIdx) => {
                        const emp = empMap.get(l.employeeId);
                        return (
                          <div
                            key={`${l._id}-${lIdx}`}
                            className={`flex items-center justify-between text-[10px] px-1.5 py-0.5 rounded font-medium truncate ${getLeaveTypeColor(
                              l.leaveType,
                            )}`}
                          >
                            <span className="truncate">
                              {emp?.name || "Employee"}
                            </span>
                            <span className="text-[9px] opacity-90 ml-1">
                              {l.daysCount === 0.5 ? "0.5d" : "1d"}
                            </span>
                          </div>
                        );
                      })}

                      {dayLeaves.length > 2 && (
                        <div className="text-[9px] font-bold text-sky-700 bg-sky-50 px-1 py-0.2 rounded text-center border border-sky-100">
                          +{dayLeaves.length - 2} more
                        </div>
                      )}
                    </div>

                    {/* Bottom: Total Count Badge */}
                    <div className="flex items-center justify-between w-full text-[10px] text-slate-400 pt-0.5">
                      {dayLeaves.length > 0 ? (
                        <span className="font-bold text-sky-700">
                          {dayLeaves.length} on leave
                        </span>
                      ) : (
                        <span className="text-[9px] opacity-0 group-hover:opacity-100 transition-opacity">
                          View
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* SELECTED DATE DETAIL SLIDE-OVER DRAWER                                */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      {selectedDate && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-2xs transition-opacity animate-in fade-in duration-200">
          <div className="absolute inset-y-0 right-0 flex max-w-full pl-10">
            <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col justify-between overflow-y-auto">
              {/* Drawer Header */}
              <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 z-10">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center font-bold text-xs">
                    <CalendarIcon className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      {new Date(selectedDate).toLocaleDateString("en-IN", {
                        weekday: "short",
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {selectedDateLeaves.length} employee(s) on leave
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedDate(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors"
                  aria-label="Close drawer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="p-6 space-y-4 text-xs text-slate-700 flex-1">
                {/* Public Holiday Banner if any */}
                {selectedDateHoliday && (
                  <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-rose-800">
                    <div className="font-bold text-xs flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-rose-500" />
                      <span>{selectedDateHoliday.name}</span>
                    </div>
                    <p className="text-[11px] text-rose-600 mt-0.5">
                      Statutory Gazetted Holiday / Observance
                    </p>
                  </div>
                )}

                {/* Empty State */}
                {selectedDateLeaves.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center text-slate-400">
                    <Users className="h-10 w-10 text-slate-300 mb-2 stroke-1" />
                    <p className="text-xs font-semibold text-slate-600">
                      No Employees on Leave
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1 max-w-xs">
                      All employees in this category are scheduled for regular
                      attendance on this date.
                    </p>
                  </div>
                ) : (
                  /* Employee Leave List */
                  <div className="space-y-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                      Scheduled Absences ({selectedDateLeaves.length})
                    </span>

                    {selectedDateLeaves.map((leave, idx) => {
                      const emp = empMap.get(leave.employeeId);
                      return (
                        <div
                          key={`${leave._id}-${idx}`}
                          className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-2 shadow-2xs hover:border-slate-300 transition-all"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <div
                                className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                                  emp?.color || "bg-sky-100 text-sky-700"
                                }`}
                              >
                                {emp?.initials || "EM"}
                              </div>
                              <div>
                                <h4 className="font-bold text-slate-900 text-xs">
                                  {emp?.name || "Employee"}
                                </h4>
                                <p className="text-[11px] text-slate-400">
                                  #
                                  {emp?.code ||
                                    leave.employeeId
                                      .slice(-6)
                                      .toUpperCase()}{" "}
                                  • {emp?.dept || "General"}
                                </p>
                              </div>
                            </div>

                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                leave.status === "approved"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-amber-50 text-amber-700 border border-amber-200"
                              }`}
                            >
                              {leave.status.toUpperCase()}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-[11px]">
                            <div>
                              <span className="text-slate-400 block">
                                Leave Type
                              </span>
                              <span className="font-semibold text-slate-800">
                                {formatLeaveTypeName(leave.leaveType)}
                              </span>
                            </div>

                            <div>
                              <span className="text-slate-400 block">
                                Duration
                              </span>
                              <span className="font-semibold text-slate-800">
                                {leave.daysCount} Day(s)
                              </span>
                            </div>

                            <div className="col-span-2">
                              <span className="text-slate-400 block">
                                Date Range
                              </span>
                              <span className="font-medium text-slate-700">
                                {leave.startDate} to {leave.endDate}
                              </span>
                            </div>

                            <div className="col-span-2 bg-slate-50 p-2 rounded border border-slate-100 text-slate-600">
                              <span className="text-slate-400 block text-[10px] mb-0.5">
                                Reason
                              </span>
                              <span>
                                {leave.reason || "No reason specified."}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Drawer Footer */}
              <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-end sticky bottom-0 z-10">
                <button
                  type="button"
                  onClick={() => setSelectedDate(null)}
                  className="px-4 py-2 rounded-md bg-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-300 transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
