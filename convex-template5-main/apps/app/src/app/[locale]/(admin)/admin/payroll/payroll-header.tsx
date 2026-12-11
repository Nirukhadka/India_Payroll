"use client";

import { Calendar, ChevronDown, Clock, History, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AdminTopbar } from "../admin-topbar";

export interface PayrollHeaderProps {
  currentTab?: string; // "overview" | "info" | "inputs" | "process" | "verify" | "payout" | "publishedinfo" | "admin" | "setup"
  currentSubTitle?: string;
  selectedMonth?: string;
  onMonthChange?: (monthValue: string) => void;
  monthOptions?: Array<{ label: string; value: string }>;
  selectedDepartment?: string;
  onDepartmentChange?: (dept: string) => void;
  onRecentActivityClick?: () => void;
}

export function PayrollHeader({
  currentTab = "overview",
  currentSubTitle,
  selectedMonth,
  onMonthChange,
  monthOptions,
  selectedDepartment,
  onDepartmentChange,
  onRecentActivityClick,
}: PayrollHeaderProps) {
  const [internalMonth, setInternalMonth] = useState("Nov'26");
  const [internalFilter, setInternalFilter] = useState("All");
  const payrollMonth = selectedMonth ?? internalMonth;
  const employeeFilter = selectedDepartment ?? internalFilter;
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

  // Exact 8 Categories extracted directly from greytHR shadow DOM
  const navCategories: Record<
    string,
    { label: string; items: { title: string; href: string }[] }
  > = {
    info: {
      label: "Information",
      items: [
        {
          title: "Salary Revision History",
          href: "/admin/payroll/information",
        },
        {
          title: "Salary Revision Analytics",
          href: "/admin/payroll/information",
        },
      ],
    },
    inputs: {
      label: "Payroll Inputs",
      items: [
        { title: "Salary & Variable Inputs", href: "/admin/payroll/inputs" },
        { title: "Loan", href: "/admin/payroll/loans" },
        { title: "Salary Revisions", href: "/admin/payroll/salary-revisions" },
        { title: "Income Tax", href: "/admin/payroll/income-tax" },
        { title: "Reimbursement", href: "/admin/payroll/reimbursements" },
        { title: "Employee LOP Days", href: "/admin/payroll/lop-days" },
        { title: "Stop Salary Processing", href: "/admin/payroll/stop-salary" },
        { title: "Arrears", href: "/admin/payroll/arrears" },
        { title: "Release Salary", href: "/admin/payroll/release-salary" },
        { title: "Final Settlement", href: "/admin/payroll/final-settlement" },
      ],
    },
    process: {
      label: "Process",
      items: [{ title: "Payroll Process", href: "/admin/payroll/process" }],
    },
    verify: {
      label: "Verify",
      items: [
        {
          title: "Quick Salary Statement",
          href: "/admin/payroll/quick-statement",
        },
        {
          title: "Payroll Statement",
          href: "/admin/payroll/statements",
        },
        {
          title: "Payroll Differences",
          href: "/admin/payroll/differences",
        },
      ],
    },
    payout: {
      label: "Payout",
      items: [
        { title: "Accounts JV", href: "/admin/payroll/payout/accounts-jv" },
        { title: "Bank Transfer", href: "/admin/payroll/payout/bank-transfer" },
        { title: "PayNow Bank Transfer", href: "/admin/payroll/payout/paynow" },
        {
          title: "Cheque / Cash Statement",
          href: "/admin/payroll/payout/cash-statement",
        },
        { title: "Payslips", href: "/admin/payroll/payout/payslips" },
        {
          title: "Hold Salary Payout",
          href: "/admin/payroll/payout/hold-salary",
        },
      ],
    },
    publishedinfo: {
      label: "Published Info",
      items: [
        {
          title: "Employee Payslip Release",
          href: "/admin/payroll/published-info",
        },
        {
          title: "Payroll Governance & Audit",
          href: "/admin/payroll/governance",
        },
      ],
    },
    admin: {
      label: "Admin",
      items: [
        { title: "Form16", href: "/admin/payroll/admin/form16" },
        { title: "Form 138 (Form 24Q)", href: "/admin/payroll" },
        { title: "Employee IT Declaration", href: "/admin/payroll" },
        { title: "PAN Status", href: "/admin/payroll" },
        { title: "Revision Planner", href: "/admin/payroll" },
        { title: "Remittances", href: "/admin/payroll" },
        { title: "Payroll Release", href: "/admin/payroll" },
        { title: "POI Overview", href: "/admin/payroll" },
        { title: "PF KYC Mapping", href: "/admin/payroll" },
      ],
    },
    setup: {
      label: "Setup",
      items: [
        { title: "Pay Item Group", href: "/admin/payroll" },
        { title: "Payroll Repository", href: "/admin/payroll" },
        { title: "Sort Order", href: "/admin/payroll" },
        { title: "Payslip Gallery", href: "/admin/payroll" },
      ],
    },
  };

  return (
    <div className="w-full bg-white shadow-2xs sticky top-0 z-40 select-none">
      {/* ── Level 1 Header: Single Horizontal Header matching greytHR ── */}
      <AdminTopbar>
        <div
          className="flex flex-wrap items-center gap-0.5 sm:gap-1 min-w-0 flex-1"
          ref={menuRef}
        >
          {/* Payroll Highlighted Module Pill */}
          <Link
            href="/admin/payroll"
            className="flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FFE4E6] text-[#E11D48] hover:bg-[#FECDD3] transition-colors shrink-0"
          >
            <span>Payroll</span>
          </Link>

          {/* 8 greytHR Dropdown Menus */}
          {Object.entries(navCategories).map(([key, cat]) => {
            const isOpen = activeDropdown === key;
            return (
              <div key={key} className="relative">
                <button
                  type="button"
                  onClick={() => setActiveDropdown(isOpen ? null : key)}
                  className={`flex items-center gap-0.5 px-1.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                    isOpen
                      ? "bg-slate-100 text-slate-900 font-semibold"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <span>{cat.label}</span>
                  <ChevronDown className="h-3 w-3 opacity-60 shrink-0" />
                </button>

                {isOpen && (
                  <div
                    className="absolute left-0 mt-1.5 w-56 rounded-md border border-[#E2E8F0] bg-white py-1.5 shadow-lg z-50 text-xs animate-in fade-in-50 zoom-in-95 duration-100"
                  >
                    <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1 mb-1">
                      {cat.label}
                    </div>
                    {cat.items.map((sub) => (
                      <Link
                        key={sub.title}
                        href={sub.href}
                        onClick={() => setActiveDropdown(null)}
                        className="block px-3 py-1.5 text-xs text-slate-700 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                      >
                        {sub.title}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </AdminTopbar>

      {/* ── Level 2 Context Bar matching greytHR ── */}
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2 py-1.5 px-4 sm:px-6 bg-white border-b border-[#E2E8F0]">
        {/* Left: Breadcrumb */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-normal">
          <Link
            href="/admin"
            className="hover:text-slate-800 transition-colors"
          >
            Home
          </Link>
          <span>&gt;</span>
          <span className="font-medium text-slate-700">Payroll</span>
          {currentSubTitle && (
            <>
              <span>&gt;</span>
              <span className="font-semibold text-slate-900">
                {currentSubTitle}
              </span>
            </>
          )}
        </div>

        {/* Right: Payroll Month + Employee Filter + History Clock */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Payroll Month Picker */}
          <div className="flex items-center gap-1.5 rounded border border-[#CBD5E0] bg-white px-2.5 py-1 text-xs shadow-2xs hover:border-slate-400 transition-colors">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <span className="text-slate-500 font-normal">Payroll Month:</span>
            <select
              value={payrollMonth}
              onChange={(e) => {
                setInternalMonth(e.target.value);
                onMonthChange?.(e.target.value);
              }}
              aria-label="Payroll Month"
              className="bg-transparent font-medium text-slate-800 outline-none cursor-pointer"
            >
              {(monthOptions ?? [
                { label: "Nov'26", value: "Nov'26" },
                { label: "Oct'26", value: "Oct'26" },
                { label: "Sep'26", value: "Sep'26" },
              ]).map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="h-3 w-3 text-slate-400 pointer-events-none" />
          </div>

          {/* Employee Filter */}
          <div className="flex items-center gap-1.5 rounded border border-[#CBD5E0] bg-white px-2.5 py-1 text-xs shadow-2xs hover:border-slate-400 transition-colors">
            <Users className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={employeeFilter}
              onChange={(e) => {
                setInternalFilter(e.target.value);
                onDepartmentChange?.(e.target.value);
              }}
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
            onClick={() => onRecentActivityClick?.()}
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
