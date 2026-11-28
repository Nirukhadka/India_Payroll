"use client";

import { Calendar, ChevronDown, Clock, History, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AdminTopbar } from "../admin-topbar";

export interface SystemSettingsHeaderProps {
  currentCategory?: string;
  currentPageTitle?: string;
  onHelpToggle?: () => void;
  isHelpOpen?: boolean;
}

export function SystemSettingsHeader({
  currentCategory = "General",
  currentPageTitle = "Company Settings",
  onHelpToggle,
  isHelpOpen = true,
}: SystemSettingsHeaderProps) {
  const pathname = usePathname();
  const [payrollMonth, setPayrollMonth] = useState("Nov'26");
  const [employeeFilter, setEmployeeFilter] = useState("All");
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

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

  // greytHR System Settings Navigation Structure
  const navCategories: Record<
    string,
    { label: string; items: { label: string; href: string }[] }
  > = {
    general: {
      label: "General",
      items: [
        {
          label: "Company Settings",
          href: "/admin/system-settings/general/company-info",
        },
        {
          label: "General Options",
          href: "/admin/system-settings/general/preferences",
        },
        { label: "List of Values", href: "/admin/system-settings/general/lov" },
        {
          label: "Bank Branch",
          href: "/admin/system-settings/general/bank-branch",
        },
        {
          label: "Company Bank Details",
          href: "/admin/system-settings/general/company-bank",
        },
        { label: "States", href: "/admin/system-settings/general/state" },
      ],
    },
    employee: {
      label: "Employee",
      items: [
        { label: "Employee Hub", href: "/admin/system-settings/employee" },
        {
          label: "Employee Options",
          href: "/admin/system-settings/employee/preferences",
        },
        {
          label: "Employee No Series",
          href: "/admin/system-settings/employee/emp-no-series",
        },
        {
          label: "Category Group",
          href: "/admin/system-settings/employee/transitiongroup",
        },
        {
          label: "Employee Positions",
          href: "/admin/system-settings/employee/positions",
        },
        {
          label: "Leaving Reasons",
          href: "/admin/system-settings/employee/leaving-reason",
        },
        {
          label: "Asset Group Settings",
          href: "/admin/system-settings/employee/asset-group-settings",
        },
        {
          label: "Employee Directory Config",
          href: "/admin/system-settings/employee/dirconfig",
        },
      ],
    },
    payroll: {
      label: "Payroll",
      items: [
        {
          label: "Payroll Options",
          href: "/admin/system-settings/payroll/preferences",
        },
        {
          label: "Statutory Settings",
          href: "/admin/system-settings/payroll/preferences",
        },
        {
          label: "FBP Policy Setup",
          href: "/admin/system-settings/payroll/preferences",
        },
      ],
    },
    incomeTax: {
      label: "Income Tax",
      items: [
        {
          label: "Income Tax Options",
          href: "/admin/system-settings/income-tax/preferences",
        },
        {
          label: "Tax Slabs",
          href: "/admin/system-settings/income-tax/preferences",
        },
        {
          label: "IT Declarations Master",
          href: "/admin/system-settings/income-tax/preferences",
        },
      ],
    },
    leave: {
      label: "Leave",
      items: [
        {
          label: "Leave Options",
          href: "/admin/system-settings/leave/preferences",
        },
        {
          label: "Leave Scheme",
          href: "/admin/system-settings/leave/preferences",
        },
        {
          label: "Weekend Policy",
          href: "/admin/system-settings/leave/preferences",
        },
      ],
    },
    integrations: {
      label: "Integrations",
      items: [
        {
          label: "Event Notifications",
          href: "/admin/system-settings/integrations",
        },
        {
          label: "Outgoing Webhooks",
          href: "/admin/system-settings/integrations",
        },
      ],
    },
    more: {
      label: "More",
      items: [
        {
          label: "Attendance Policy",
          href: "/admin/system-settings/leave/preferences",
        },
        {
          label: "Claims & Reimbursements",
          href: "/admin/system-settings/payroll/preferences",
        },
        {
          label: "Mail Event Handlers",
          href: "/admin/system-settings/general/preferences",
        },
      ],
    },
  };

  return (
    <div className="w-full bg-white shadow-2xs sticky top-0 z-40 select-none">
      {/* ── Level 1 Header: Single Horizontal Header matching greytHR ── */}
      <AdminTopbar>
        <div
          className="flex items-center gap-0.5 sm:gap-1.5 shrink-0"
          ref={menuRef}
        >
          {/* System Settings Highlight Module Title */}
          <Link
            href="/admin/system-settings"
            className="flex items-center px-2 py-1 text-xs font-medium text-slate-800 hover:text-blue-600 transition-colors shrink-0"
          >
            <span>System Settings</span>
          </Link>

          {/* greytHR Settings Dropdown Menus */}
          {Object.entries(navCategories).map(([key, cat]) => {
            const isOpen = activeDropdown === key;
            const isCategoryActive =
              (key === "general" &&
                pathname?.includes("/system-settings/general")) ||
              (key === "employee" &&
                pathname?.includes("/system-settings/employee")) ||
              (key === "payroll" &&
                pathname?.includes("/system-settings/payroll")) ||
              (key === "incomeTax" &&
                pathname?.includes("/system-settings/income-tax")) ||
              (key === "leave" &&
                pathname?.includes("/system-settings/leave")) ||
              (key === "integrations" &&
                pathname?.includes("/system-settings/integrations")) ||
              (key === "more" && pathname?.includes("/system-settings/more"));

            return (
              <div key={key} className="relative">
                <button
                  type="button"
                  onClick={() => setActiveDropdown(isOpen ? null : key)}
                  className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-normal transition-colors shrink-0 ${
                    isOpen
                      ? "text-[#1877F2] font-semibold"
                      : isCategoryActive
                        ? "text-[#1877F2] font-medium"
                        : "text-[#4A5568] hover:text-[#1A202C] hover:bg-slate-50"
                  }`}
                >
                  <span>{cat.label}</span>
                  <ChevronDown
                    className={`h-3 w-3 text-slate-400 transition-transform duration-150 ${
                      isOpen ? "rotate-180 text-[#1877F2]" : ""
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="absolute left-0 mt-1 w-52 rounded-md border border-slate-200 bg-white py-1 shadow-lg z-50 animate-in fade-in zoom-in-95 duration-100">
                    {cat.items.map((item) => (
                      <Link
                        key={item.label}
                        href={item.href}
                        onClick={() => setActiveDropdown(null)}
                        className="block px-3.5 py-1.5 text-xs text-slate-700 hover:bg-sky-50 hover:text-blue-600 transition-colors"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </AdminTopbar>

      {/* ── Level 2 Sub-Header Bar: Breadcrumb + Filters matching greytHR ── */}
      <div className="flex h-[42px] items-center justify-between px-4 sm:px-6 border-t border-slate-100 bg-white text-xs">
        {/* Left: Breadcrumbs matching greytHR Home > Company Settings */}
        <div className="flex items-center gap-1.5 text-xs text-slate-600 font-normal">
          <Link
            href="/admin"
            className="flex items-center gap-1 text-[#1877F2] hover:underline font-normal"
          >
            <span>Home</span>
          </Link>
          <span className="text-slate-400">&gt;</span>
          <span className="text-slate-700 font-normal">{currentPageTitle}</span>
        </div>

        {/* Right: Payroll Month + Employee Filter + Recent History */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Payroll Month Selector */}
          <div className="flex items-center border border-slate-200 rounded px-2.5 py-0.5 bg-white text-slate-700 hover:border-slate-300 transition-colors">
            <Calendar className="h-3.5 w-3.5 text-slate-400 mr-1.5 shrink-0" />
            <span className="text-slate-500 mr-1 text-xs">Payroll Month:</span>
            <select
              value={payrollMonth}
              onChange={(e) => setPayrollMonth(e.target.value)}
              aria-label="Payroll Month"
              className="bg-transparent font-medium text-slate-800 outline-none cursor-pointer text-xs pr-1 border-0"
            >
              <option value="Nov'26">Nov&apos;26</option>
              <option value="Oct'26">Oct&apos;26</option>
              <option value="Sep'26">Sep&apos;26</option>
            </select>
            <ChevronDown className="h-3 w-3 text-slate-400 pointer-events-none -ml-1" />
          </div>

          {/* Employee Filter */}
          <div className="flex items-center border border-slate-200 rounded px-2.5 py-0.5 bg-white text-slate-700 hover:border-slate-300 transition-colors">
            <Users className="h-3.5 w-3.5 text-slate-400 mr-1.5 shrink-0" />
            <select
              value={employeeFilter}
              onChange={(e) => setEmployeeFilter(e.target.value)}
              aria-label="Employee Filter"
              className="bg-transparent font-medium text-slate-800 outline-none cursor-pointer text-xs pr-1 border-0"
            >
              <option value="All">All</option>
              <option value="Active">Active</option>
              <option value="Resigned">Resigned</option>
            </select>
            <ChevronDown className="h-3 w-3 text-slate-400 pointer-events-none -ml-1" />
          </div>

          {/* Recent History Icon Button */}
          <button
            type="button"
            title="Recent Activity"
            aria-label="Recent Activity"
            className="flex h-7 w-7 items-center justify-center rounded text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <History className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
