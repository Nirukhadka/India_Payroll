"use client";

import { Calendar, ChevronDown, History, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AdminTopbar } from "../admin-topbar";

export interface WorkflowHeaderProps {
  currentModule?:
    | "leave"
    | "leave-comp-off"
    | "leave-cancel"
    | "help-desk"
    | "rh-leave"
    | "employee-onboarding"
    | "resignation"
    | "confirmation"
    | "setup";
  currentTab?: "review" | "monitor";
  currentPageTitle?: string;
  breadcrumbSubTitle?: string;
}

export function WorkflowHeader({
  currentModule = "leave",
  currentTab = "review",
  currentPageTitle = "Leave Workflow",
  breadcrumbSubTitle = "Leave Workflow Review",
}: WorkflowHeaderProps) {
  const [payrollMonth, setPayrollMonth] = useState("Nov'26");
  const [employeeFilter, setEmployeeFilter] = useState("All");
  const [activeDropdown, setActiveDropdown] = useState<
    "modules" | "setup" | null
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

  const modules = [
    { label: "Leave", href: "/admin/workflow/leave", id: "leave" },
    {
      label: "Leave Comp Off",
      href: "/admin/workflow/leave-comp-off",
      id: "leave-comp-off",
    },
    {
      label: "Leave Cancel",
      href: "/admin/workflow/leave-cancel",
      id: "leave-cancel",
    },
    {
      label: "Help Desk",
      href: "/admin/workflow/help-desk",
      id: "help-desk",
    },
    {
      label: "Restricted Holiday Leave",
      href: "/admin/workflow/rh-leave",
      id: "rh-leave",
    },
    {
      label: "Employee Onboarding",
      href: "/admin/workflow/employee-onboarding",
      id: "employee-onboarding",
    },
    {
      label: "Resignation",
      href: "/admin/workflow/resignation",
      id: "resignation",
    },
    {
      label: "Confirmation",
      href: "/admin/workflow/confirmation",
      id: "confirmation",
    },
  ];

  const setupItems = [
    {
      label: "Workflow Delegates",
      href: "/admin/workflow/setup/delegates",
    },
    {
      label: "Workflow Reviewers Types",
      href: "/admin/workflow/setup/reviewer-types",
    },
    {
      label: "Workflow Levels",
      href: "/admin/workflow/setup/levels",
    },
  ];

  const currentModuleName =
    modules.find((m) => m.id === currentModule)?.label || "Leave";

  return (
    <div className="w-full bg-white shadow-2xs sticky top-0 z-40 select-none">
      {/* ── Level 1 Header: Single Horizontal Header matching greytHR ── */}
      <AdminTopbar>
        <div
          className="flex items-center gap-1 sm:gap-1.5 min-w-0 shrink"
          ref={menuRef}
        >
          {/* Workflow Module Highlight Pill */}
          <Link
            href="/admin/workflow/leave"
            className="flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-[#E0F2FE] text-[#0369A1] hover:bg-[#BAE6FD] transition-colors shrink-0"
          >
            <span>Workflow</span>
          </Link>

          {/* Modules Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setActiveDropdown(
                  activeDropdown === "modules" ? null : "modules",
                )
              }
              className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors shrink-0 ${
                activeDropdown === "modules"
                  ? "bg-slate-100 text-slate-900 font-semibold"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <span>Modules</span>
              <span className="text-[11px] text-[#0369A1] font-semibold bg-sky-50 px-1.5 py-0.5 rounded ml-0.5 max-w-[110px] truncate">
                {currentModuleName}
              </span>
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>

            {activeDropdown === "modules" && (
              <div className="absolute left-0 mt-1.5 w-56 rounded-md border border-[#E2E8F0] bg-white py-1.5 shadow-lg z-50 text-xs animate-in fade-in-50 zoom-in-95 duration-100">
                <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1 mb-1">
                  Workflow Modules
                </div>
                {modules.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setActiveDropdown(null)}
                    className={`block px-3 py-1.5 transition-colors ${
                      item.id === currentModule
                        ? "bg-sky-50 text-sky-700 font-semibold"
                        : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Setup Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setActiveDropdown(activeDropdown === "setup" ? null : "setup")
              }
              className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors shrink-0 ${
                activeDropdown === "setup"
                  ? "bg-slate-100 text-slate-900 font-semibold"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <span>Setup</span>
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>

            {activeDropdown === "setup" && (
              <div className="absolute left-0 mt-1.5 w-56 rounded-md border border-[#E2E8F0] bg-white py-1.5 shadow-lg z-50 text-xs animate-in fade-in-50 zoom-in-95 duration-100">
                <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1 mb-1">
                  Workflow Setup
                </div>
                {setupItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setActiveDropdown(null)}
                    className="block px-3 py-1.5 text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </AdminTopbar>

      {/* ── Level 2 Secondary Context Bar matching greytHR ── */}
      <div className="flex h-11 items-center justify-between px-4 sm:px-6 bg-white border-b border-[#E2E8F0]">
        {/* Left: Breadcrumbs Home > Leave > Leave Workflow Review */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-normal">
          <Link
            href="/admin"
            className="hover:text-slate-800 transition-colors"
          >
            Home
          </Link>
          <span>&gt;</span>
          <Link
            href="/admin/leave/leave-calendar"
            className="hover:text-slate-800 transition-colors"
          >
            Leave
          </Link>
          <span>&gt;</span>
          <span className="font-medium text-slate-700">
            {breadcrumbSubTitle}
          </span>
        </div>

        {/* Right: Payroll Month + Employee Filter + Recent Activity History Clock */}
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

          {/* Recent Activity History Clock */}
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
