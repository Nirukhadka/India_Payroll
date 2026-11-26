"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { type Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import {
  AlertCircle,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Filter,
  Info,
  Layers,
  Loader2,
  RefreshCw,
  Search,
  SlidersHorizontal,
  User,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AttendanceHeader } from "../attendance-header";

export default function MonthlyShiftRosterPage() {
  const { current, workspaces } = useWorkspace();
  const effectiveWorkspaceId = current ?? workspaces[0]?._id;

  // Selected year and month (e.g. 2026, 11 -> November 2026)
  const [currentYear, setCurrentYear] = useState(2026);
  const [currentMonth, setCurrentMonth] = useState(11); // 1-12
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");

  // Cell Selection State for slide-over drawer / modal
  const [selectedCell, setSelectedCell] = useState<{
    employeeId: string;
    employeeName: string;
    employeeCode: string;
    department: string;
    date: string;
    dayNumber: number;
    currentShiftCode: string;
    currentShiftName: string;
    shiftId?: string;
  } | null>(null);

  const [assignmentShiftId, setAssignmentShiftId] = useState<string>("");
  const [isAssigning, setIsAssigning] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Queries
  const liveEmployees = useQuery(
    api.employees.list,
    effectiveWorkspaceId ? { workspaceId: effectiveWorkspaceId } : "skip",
  );

  const liveShifts = useQuery(
    api.attendance.listShifts,
    effectiveWorkspaceId ? { workspaceId: effectiveWorkspaceId } : "skip",
  );

  const monthParam = `${currentYear}-${String(currentMonth).padStart(2, "0")}`;

  const liveAssignments = useQuery(
    api.attendance.listShiftAssignments,
    effectiveWorkspaceId
      ? {
          workspaceId: effectiveWorkspaceId,
          month: monthParam,
        }
      : "skip",
  );

  const assignShiftMutation = useMutation(api.attendance.assignShift);

  // Days in month calculation
  const daysInMonth = useMemo(() => {
    return new Date(currentYear, currentMonth, 0).getDate();
  }, [currentYear, currentMonth]);

  const daysArray = useMemo(() => {
    const days: Array<{ day: number; weekday: string; dateStr: string; isWeekend: boolean }> = [];
    const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(currentYear, currentMonth - 1, d);
      const dayOfWeek = dateObj.getDay();
      const dateStr = `${currentYear}-${String(currentMonth).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      days.push({
        day: d,
        weekday: weekdays[dayOfWeek] ?? "Su",
        dateStr,
        isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
      });
    }
    return days;
  }, [currentYear, currentMonth, daysInMonth]);

  // Unique departments for filter
  const departments = useMemo(() => {
    const set = new Set<string>();
    (liveEmployees ?? []).forEach((e) => {
      if (e.department) set.add(e.department);
    });
    return Array.from(set).sort();
  }, [liveEmployees]);

  // Shift assignment map: `${employeeId}_${dateStr}` => assignment
  const assignmentMap = useMemo(() => {
    const map = new Map<string, any>();
    (liveAssignments ?? []).forEach((a) => {
      map.set(`${a.employeeId}_${a.effectiveFrom}`, a);
    });
    return map;
  }, [liveAssignments]);

  // Shift Legend Definitions
  const shiftLegend = useMemo(() => {
    return [
      { code: "GS", label: "General Shift (09:00 - 18:00)", bg: "bg-blue-100", text: "text-blue-800", border: "border-blue-200" },
      { code: "MS", label: "Morning Shift (06:00 - 15:00)", bg: "bg-emerald-100", text: "text-emerald-800", border: "border-emerald-200" },
      { code: "NS", label: "Night Shift (21:00 - 06:00)", bg: "bg-purple-100", text: "text-purple-800", border: "border-purple-200" },
      { code: "WO", label: "Weekly Off", bg: "bg-slate-100", text: "text-slate-600", border: "border-slate-200" },
      { code: "PH", label: "Public Holiday", bg: "bg-amber-100", text: "text-amber-800", border: "border-amber-200" },
      { code: "CL", label: "Casual Leave", bg: "bg-rose-100", text: "text-rose-800", border: "border-rose-200" },
      { code: "SL", label: "Sick Leave", bg: "bg-orange-100", text: "text-orange-800", border: "border-orange-200" },
    ];
  }, []);

  // Filtered employees
  const filteredEmployees = useMemo(() => {
    if (!liveEmployees) return [];
    return liveEmployees
      .filter((emp) => emp.status === "active")
      .filter((emp) => {
        const fullName = `${emp.firstName} ${emp.lastName}`.toLowerCase();
        const code = (emp.employeeIdNumber ?? "").toLowerCase();
        const matchesSearch =
          !searchTerm ||
          fullName.includes(searchTerm.toLowerCase()) ||
          code.includes(searchTerm.toLowerCase());
        const matchesDept =
          departmentFilter === "all" || emp.department === departmentFilter;
        return matchesSearch && matchesDept;
      });
  }, [liveEmployees, searchTerm, departmentFilter]);

  // Navigate months
  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      setCurrentYear(currentYear - 1);
      setCurrentMonth(12);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setCurrentYear(currentYear + 1);
      setCurrentMonth(1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];

  // Open assignment drawer
  const handleCellClick = (
    emp: any,
    dayObj: { day: number; weekday: string; dateStr: string; isWeekend: boolean },
    shiftCode: string,
    shiftName: string,
  ) => {
    setSelectedCell({
      employeeId: emp._id,
      employeeName: `${emp.firstName} ${emp.lastName}`,
      employeeCode: emp.employeeIdNumber ?? emp._id.slice(-6).toUpperCase(),
      department: emp.department ?? "General",
      date: dayObj.dateStr,
      dayNumber: dayObj.day,
      currentShiftCode: shiftCode,
      currentShiftName: shiftName,
      shiftId: liveShifts?.[0]?._id,
    });
    setAssignmentShiftId(liveShifts?.[0]?._id ?? "");
    setActionSuccess(null);
  };

  const handleSaveShiftAssignment = async () => {
    if (!selectedCell || !assignmentShiftId || !effectiveWorkspaceId) return;

    setIsAssigning(true);
    setActionSuccess(null);
    try {
      await assignShiftMutation({
        workspaceId: effectiveWorkspaceId as Id<"workspaces">,
        employeeId: selectedCell.employeeId as Id<"employees">,
        shiftId: assignmentShiftId as Id<"shifts">,
        effectiveFrom: selectedCell.date,
        effectiveTo: selectedCell.date,
        createdById: effectiveWorkspaceId as any, // fallback or session actor
      });

      setActionSuccess(`Successfully assigned shift for ${selectedCell.employeeName} on ${selectedCell.date}`);
      setTimeout(() => {
        setSelectedCell(null);
        setActionSuccess(null);
      }, 1200);
    } catch (err: any) {
      alert(`Assignment failed: ${err.message}`);
    } finally {
      setIsAssigning(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans">
      <AttendanceHeader currentTab="shifts" currentPageTitle="Monthly Shift Roster" />

      <main className="flex-1 p-3 sm:p-6 max-w-7xl w-full mx-auto space-y-5">
        {/* Module Title and Navigation Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-sky-50 text-sky-700 rounded-md">
                <Calendar className="w-5 h-5" />
              </span>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                Monthly Shift Roster
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              View and configure workforce shifts, weekly offs, and duty schedules across days 1–{daysInMonth}.
            </p>
          </div>

          {/* Month Selector Buttons */}
          <div className="flex items-center gap-2 self-start sm:self-auto bg-slate-50 border border-slate-200 rounded-lg p-1">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 hover:bg-white text-slate-700 rounded transition-colors"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs sm:text-sm font-semibold text-slate-800 min-w-[130px] text-center">
              {monthNames[currentMonth - 1]} {currentYear}
            </span>
            <button
              onClick={handleNextMonth}
              className="p-1.5 hover:bg-white text-slate-700 rounded transition-colors"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex flex-1 flex-col sm:flex-row items-center gap-3">
            {/* Search */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search employee or ID..."
                className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
              />
            </div>

            {/* Department Filter */}
            <div className="w-full sm:w-48">
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                aria-label="Department Filter"
                className="w-full px-3 py-1.5 text-xs sm:text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
              >
                <option value="all">All Departments ({departments.length})</option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Showing {filteredEmployees.length} employees</span>
          </div>
        </div>

        {/* Shift Legend Ribbon */}
        <div className="bg-white p-3 sm:p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs font-bold text-slate-700 mb-2 uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-sky-600" />
            <span>Shift & Absence Codes</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {shiftLegend.map((item) => (
              <div
                key={item.code}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs border ${item.bg} ${item.text} ${item.border}`}
              >
                <span className="font-bold">{item.code}:</span>
                <span className="font-medium">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 1-31 Day Matrix Table Container */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs min-w-[1200px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="sticky left-0 bg-slate-50 z-20 py-3 px-4 font-semibold w-56 min-w-[220px] max-w-[220px] shadow-xs border-r border-slate-200">
                    Employee & Department
                  </th>
                  {daysArray.map((d) => (
                    <th
                      key={d.day}
                      className={`py-2 px-1 text-center font-semibold min-w-[32px] border-r border-slate-200 ${
                        d.isWeekend ? "bg-slate-100/70 text-slate-500" : ""
                      }`}
                    >
                      <div className="text-[10px] text-slate-400 uppercase">{d.weekday}</div>
                      <div className="font-bold text-slate-700">{d.day}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {liveEmployees === undefined ? (
                  <tr>
                    <td colSpan={daysArray.length + 2} className="py-12 text-center text-slate-400">
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                        <span>Loading shift matrix...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredEmployees.length === 0 ? (
                  <tr>
                    <td colSpan={daysArray.length + 2} className="py-12 text-center text-slate-400">
                      No employees match the filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredEmployees.map((emp) => {
                    return (
                      <tr key={emp._id} className="hover:bg-slate-50/70 transition-colors">
                        {/* Employee Name, Code & Department (Sticky column) */}
                        <td className="sticky left-0 bg-white group-hover:bg-slate-50 z-10 py-2.5 px-4 border-r border-slate-200 shadow-xs w-56 min-w-[220px] max-w-[220px]">
                          <div className="font-semibold text-slate-900 truncate">
                            {emp.firstName} {emp.lastName}
                          </div>
                          <div className="text-[10px] text-slate-400 flex items-center gap-1.5 truncate">
                            <span>{emp.employeeIdNumber ?? emp._id.slice(-6).toUpperCase()}</span>
                            <span>•</span>
                            <span className="text-slate-500 font-medium">{emp.department ?? "General"}</span>
                          </div>
                        </td>

                        {/* Day 1 to N Cells */}
                        {daysArray.map((dayObj) => {
                          const assignment = assignmentMap.get(`${emp._id}_${dayObj.dateStr}`);
                          let shiftCode = "GS";
                          let shiftName = "General Shift (09:00 - 18:00)";
                          let cellStyle = "bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-100";

                          if (dayObj.isWeekend) {
                            shiftCode = "WO";
                            shiftName = "Weekly Off";
                            cellStyle = "bg-slate-100 text-slate-500 hover:bg-slate-200 border-slate-200";
                          }

                          if (assignment?.shift) {
                            shiftCode = assignment.shift.code || "GS";
                            shiftName = `${assignment.shift.name} (${assignment.shift.startTime}-${assignment.shift.endTime})`;
                            cellStyle = "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-100";
                          }

                          return (
                            <td
                              key={dayObj.day}
                              onClick={() => handleCellClick(emp, dayObj, shiftCode, shiftName)}
                              title={`${emp.firstName}: Day ${dayObj.day} - ${shiftName} (Click to change)`}
                              className={`py-1.5 px-0.5 text-center cursor-pointer border-r border-slate-100 transition-colors ${
                                dayObj.isWeekend ? "bg-slate-50/50" : ""
                              }`}
                            >
                              <div
                                className={`mx-auto w-7 h-7 rounded flex items-center justify-center font-bold text-[11px] border ${cellStyle}`}
                              >
                                {shiftCode}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Cell Detail & Shift Reassignment Slide-over Drawer / Modal */}
        {selectedCell && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-sky-50 text-sky-700 rounded-md">
                    <Clock className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Shift Assignment</h3>
                    <p className="text-xs text-slate-500">{selectedCell.date}</p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedCell(null)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Employee Summary */}
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200/80 space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Employee:</span>
                  <span className="font-semibold text-slate-800">
                    {selectedCell.employeeName} ({selectedCell.employeeCode})
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Department:</span>
                  <span className="font-medium text-slate-700">{selectedCell.department}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Current Assigned Shift:</span>
                  <span className="font-semibold text-sky-700">
                    {selectedCell.currentShiftCode} - {selectedCell.currentShiftName}
                  </span>
                </div>
              </div>

              {/* Assignment Form */}
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Select New Shift / Roster Schedule
                </label>
                <select
                  value={assignmentShiftId}
                  onChange={(e) => setAssignmentShiftId(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                >
                  {(liveShifts ?? []).map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} ({s.code}) — {s.startTime} to {s.endTime}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400">
                  Assigning a new shift updates the employee's scheduled hours and grace period for attendance reconciliation.
                </p>
              </div>

              {actionSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{actionSuccess}</span>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedCell(null)}
                  disabled={isAssigning}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveShiftAssignment}
                  disabled={isAssigning || !assignmentShiftId}
                  className="px-4 py-2 text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                >
                  {isAssigning ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Updating...</span>
                    </>
                  ) : (
                    <span>Assign Shift</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
