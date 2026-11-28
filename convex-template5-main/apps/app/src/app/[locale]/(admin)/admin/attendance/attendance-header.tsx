"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AdminTopbar } from "../admin-topbar";

export interface AttendanceHeaderProps {
  currentTab?: "daily" | "shifts" | "exceptions" | "regularization" | "processing";
  currentPageTitle?: string;
}

export function AttendanceHeader({
  currentTab = "daily",
  currentPageTitle = "Attendance Management",
}: AttendanceHeaderProps) {
  const [payrollMonth, setPayrollMonth] = useState("Nov'26");
  const [employeeFilter, setEmployeeFilter] = useState("All");
  const [activeDropdown, setActiveDropdown] = useState<"views" | "actions" | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setActiveDropdown(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const navItems = [
    { label: "Daily Attendance (Who Is In)", href: "/admin/attendance/daily-view", id: "daily" },
    { label: "Monthly Shift Roster", href: "/admin/attendance/shifts", id: "shifts" },
    { label: "Attendance Exceptions", href: "/admin/attendance/exceptions", id: "exceptions" },
    { label: "Regularization Approvals", href: "/admin/attendance/regularization", id: "regularization" },
    { label: "Attendance Processing", href: "/admin/attendance/processing", id: "processing" },
  ];

  return (
    <div className="w-full bg-white border-b border-[#E2E8F0] shadow-xs sticky top-0 z-40">
      <AdminTopbar currentModule="attendance" />

      {/* Attendance Navigation Secondary Subbar */}
      <div className="flex h-12 items-center justify-between px-3 sm:px-6 border-t border-slate-100 bg-white">
        <div className="flex items-center space-x-2 sm:space-x-6 shrink-0">
          <Link
            href="/admin/attendance/daily-view"
            className="flex items-center gap-2 text-sm font-semibold text-slate-900 hover:text-sky-600 transition-colors"
          >
            <span>Attendance</span>
          </Link>

          {/* Horizontal Navigation Pills */}
          <div className="flex items-center space-x-1 text-xs">
            {navItems.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap ${
                  currentTab === item.id
                    ? "bg-slate-100 text-sky-700 font-bold"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        {/* Right Controls */}
        <div className="hidden sm:flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded px-2.5 py-1 text-xs">
            <span className="text-slate-500 font-medium">Payroll Month:</span>
            <select
              value={payrollMonth}
              onChange={(e) => setPayrollMonth(e.target.value)}
              aria-label="Payroll Month"
              className="bg-transparent font-semibold text-slate-800 outline-none cursor-pointer"
            >
              <option value="Nov'26">Nov'26</option>
              <option value="Oct'26">Oct'26</option>
              <option value="Sep'26">Sep'26</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded px-2.5 py-1 text-xs">
            <select
              value={employeeFilter}
              onChange={(e) => setEmployeeFilter(e.target.value)}
              aria-label="Employee Filter"
              className="bg-transparent font-medium text-slate-700 outline-none cursor-pointer"
            >
              <option value="All">All Employees</option>
              <option value="Engineering">Engineering</option>
              <option value="HR">Human Resources</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}