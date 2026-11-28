"use client";

import {
  Calendar,
  ChevronDown,
  ChevronRight,
  Clock,
  ExternalLink,
  History,
  Settings,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AdminTopbar } from "../admin-topbar";

export interface WorkforceHeaderProps {
  currentCategory?: "overview" | "leave" | "admin-tools";
  currentPageTitle?: string;
}

export function WorkforceHeader({
  currentCategory = "overview",
  currentPageTitle = "Leave Overview",
}: WorkforceHeaderProps) {
  const [payrollMonth, setPayrollMonth] = useState("Nov'26");
  const [employeeFilter, setEmployeeFilter] = useState("All");
  const [activeDropdown, setActiveDropdown] = useState<
    "leave" | "admin-tools" | null
  >(null);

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

  const leaveItems = [
    { label: "Leave Calendar", href: "/admin/leave/leave-calendar" },
    { label: "Employee Leave", href: "/admin/leave/employee-leave" },
    { label: "Leave Granter", href: "/admin/leave/leave-granter" },
    { label: "Year End Process", href: "/admin/leave/year-end-process" },
    { label: "Leave Recalculator", href: "/admin/leave/leave-recalculator" },
  ];

  const adminToolsItems = [
    { label: "Holiday List", href: "/admin/leave/holiday-list" },
    { label: "Weekend Override", href: "/admin/leave/weekend-override" },
    { label: "Employee Week Days", href: "/admin/leave/employee-week-days" },
    { label: "Leave Type Reviewer", href: "/admin/leave/leave-type-reviewer" },
  ];

  return (
    <div className="w-full bg-white shadow-2xs sticky top-0 z-40">
      {/* Global Topbar with Single-Row Header matching greytHR */}
      <AdminTopbar>
        <div
          className="flex items-center space-x-2 sm:space-x-4 shrink-0"
          ref={menuRef}
        >
          {/* Workforce Management highlight pill (light purple background) */}
          <Link
            href="/admin/leave/overview"
            className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F3E8FF] text-[#6B21A8] hover:bg-[#E9D5FF] transition-colors"
          >
            <span>Workforce Management</span>
          </Link>

          {/* Leave Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setActiveDropdown(activeDropdown === "leave" ? null : "leave")
              }
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                currentCategory === "leave" || activeDropdown === "leave"
                  ? "bg-slate-100 text-slate-900"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <span>Leave</span>
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>

            {activeDropdown === "leave" && (
              <div className="absolute left-0 mt-1.5 w-52 rounded-md border border-[#E2E8F0] bg-white py-1 shadow-lg z-50">
                {leaveItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setActiveDropdown(null)}
                    className="block px-4 py-2 text-xs font-normal text-slate-700 hover:bg-sky-50 hover:text-sky-700 transition-colors"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Admin Tools Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setActiveDropdown(
                  activeDropdown === "admin-tools" ? null : "admin-tools",
                )
              }
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                currentCategory === "admin-tools" ||
                activeDropdown === "admin-tools"
                  ? "bg-slate-100 text-slate-900"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <span>Admin Tools</span>
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>

            {activeDropdown === "admin-tools" && (
              <div className="absolute left-0 mt-1.5 w-56 rounded-md border border-[#E2E8F0] bg-white py-1 shadow-lg z-50">
                {adminToolsItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setActiveDropdown(null)}
                    className="block px-4 py-2 text-xs font-normal text-slate-700 hover:bg-sky-50 hover:text-sky-700 transition-colors"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </AdminTopbar>

      {/* Row 2: Secondary Context Bar matching greytHR */}
      <div className="flex h-11 items-center justify-between px-4 sm:px-6 bg-white border-b border-[#E2E8F0]">
        {/* Left: Breadcrumbs */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-normal">
          <Link
            href="/admin"
            className="hover:text-slate-800 transition-colors"
          >
            Home
          </Link>
          <span>&gt;</span>
          <span className="font-medium text-slate-700">
            Workforce Management
          </span>
        </div>

        {/* Right: Payroll Month + Employee Filter + History Clock */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Payroll Month Picker */}
          <div className="flex items-center gap-1.5 rounded border border-[#CBD5E0] bg-white px-2.5 py-1 text-xs shadow-2xs hover:border-slate-400 transition-colors">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <span className="text-slate-500 font-normal">Payroll Month:</span>
            <select
              value={payrollMonth}
              onChange={(e) => setPayrollMonth(e.target.value)}
              aria-label="Payroll Month"
              className="bg-transparent font-medium text-slate-800 outline-none cursor-pointer"
            >
              <option value="Nov'26">Nov&apos;26</option>
              <option value="Oct'26">Oct&apos;26</option>
              <option value="Sep'26">Sep&apos;26</option>
            </select>
            <ChevronDown className="h-3 w-3 text-slate-400 pointer-events-none" />
          </div>

          {/* Employee Filter */}
          <div className="flex items-center gap-1.5 rounded border border-[#CBD5E0] bg-white px-2.5 py-1 text-xs shadow-2xs hover:border-slate-400 transition-colors">
            <Users className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={employeeFilter}
              onChange={(e) => setEmployeeFilter(e.target.value)}
              aria-label="Employee Filter"
              className="bg-transparent font-medium text-slate-800 outline-none cursor-pointer"
            >
              <option value="All">All</option>
              <option value="Engineering">Engineering</option>
              <option value="HR">Human Resources</option>
              <option value="Sales">Sales</option>
            </select>
            <ChevronDown className="h-3 w-3 text-slate-400 pointer-events-none" />
          </div>

          {/* History / Recent Clock */}
          <button
            type="button"
            title="Recent Activity"
            aria-label="Recent Activity"
            className="flex h-7 w-7 items-center justify-center rounded border border-[#CBD5E0] bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition active:scale-95 shadow-2xs"
          >
            <History className="h-3.5 w-3.5 text-slate-600" />
          </button>
        </div>
      </div>
    </div>
  );
}
