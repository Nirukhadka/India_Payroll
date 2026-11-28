"use client";

import { Calendar, ChevronDown, Clock, History, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AdminTopbar } from "../admin-topbar";

export interface ReportsHeaderProps {
  currentPageTitle?: string;
  onHelpToggle?: () => void;
  isHelpOpen?: boolean;
}

export function ReportsHeader({
  currentPageTitle = "Reports Gallery",
  onHelpToggle,
  isHelpOpen = true,
}: ReportsHeaderProps) {
  const pathname = usePathname();
  const [reportsDropdownOpen, setReportsDropdownOpen] = useState(false);
  const [payrollMonth, setPayrollMonth] = useState("Nov'26");
  const [employeeFilter, setEmployeeFilter] = useState("All");

  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setReportsDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setReportsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const isReportsActive =
    pathname === "/admin/reports" ||
    pathname === "/admin/reports/gallery" ||
    pathname === "/reports";
  const isQueryBuilderActive = pathname?.includes("/querybuilder");
  const isAnalyticsActive = pathname?.includes("/analytics");

  return (
    <div className="w-full bg-white shadow-2xs sticky top-0 z-40 select-none">
      {/* Top Header Row: 9-Dot Launcher + VICTOR CHASEX + Reports Navigation in Single Row */}
      <AdminTopbar>
        <div
          className="flex items-center space-x-2 sm:space-x-3 shrink-0"
          ref={dropdownRef}
        >
          {/* Reports Module Label / Link */}
          <Link
            href="/admin/reports"
            className="text-xs font-semibold text-slate-800 hover:text-sky-700 px-1 py-1 transition-colors"
          >
            <span>Reports</span>
          </Link>

          {/* Reports Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setReportsDropdownOpen((prev) => !prev)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                reportsDropdownOpen
                  ? "bg-slate-100 text-slate-900"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <span>Reports</span>
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>
            {reportsDropdownOpen && (
              <div
                className="absolute left-0 mt-1.5 w-48 rounded-md bg-white border border-[#E2E8F0] shadow-lg py-1 z-50 text-xs"
                onMouseLeave={() => setReportsDropdownOpen(false)}
              >
                <Link
                  href="/admin/reports"
                  onClick={() => setReportsDropdownOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-sky-50 hover:text-sky-700 transition-colors"
                >
                  <span>Reports Gallery</span>
                </Link>
                <Link
                  href="/admin/reports/recent"
                  onClick={() => setReportsDropdownOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-sky-50 hover:text-sky-700 transition-colors"
                >
                  <History className="h-3.5 w-3.5 text-slate-400" />
                  <span>Recent Reports</span>
                </Link>
                <Link
                  href="/reports/payroll-history"
                  onClick={() => setReportsDropdownOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-sky-50 hover:text-sky-700 transition-colors"
                >
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  <span>Payroll History</span>
                </Link>
              </div>
            )}
          </div>

          {/* Query Builder */}
          <Link
            href="/admin/reports/querybuilder"
            className={`flex items-center px-2.5 py-1 rounded-md text-xs font-medium transition-colors shrink-0 ${
              isQueryBuilderActive
                ? "bg-slate-100 text-slate-900 font-semibold"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <span>Query Builder</span>
          </Link>

          {/* Advanced Analytics Hub with BETA Badge */}
          <Link
            href="/admin/reports/analytics"
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors shrink-0 ${
              isAnalyticsActive
                ? "bg-slate-100 text-slate-900 font-semibold"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <span>Advanced Analytics Hub</span>
            <span className="text-[10px] font-bold text-amber-500 uppercase tracking-wider">
              BETA
            </span>
          </Link>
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
          <span className="font-medium text-slate-700">{currentPageTitle}</span>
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
