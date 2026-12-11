"use client";

import { Calendar, ChevronDown, History, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AdminTopbar } from "../admin-topbar";

export interface PayrollHeaderProps {
  currentTab?: string; // "overview" | "info" | "inputs" | "process" | "verify" | "payout" | "publishedinfo" | "admin" | "setup"
  currentSubTitle?: string;
  // Optional controlled filters (used by the payroll overview page)
  selectedMonth?: string;
  onMonthChange?: (monthValue: string) => void;
  monthOptions?: Array<{ label: string; value: string }>;
  selectedDepartment?: string;
  onDepartmentChange?: (dept: string) => void;
  onRecentActivityClick?: () => void;
}

/** "Dec'26" style labels: current month first, then the previous 11. */
function payrollMonthOptions(): string[] {
  const now = new Date();
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    return `${d.toLocaleString("en-US", { month: "short" })}'${String(d.getFullYear()).slice(-2)}`;
  });
}

export function PayrollHeader({
  currentTab = "overview",
  currentSubTitle,
  selectedMonth,
  onMonthChange,
  monthOptions: monthOptionsProp,
  selectedDepartment,
  onDepartmentChange,
  onRecentActivityClick,
}: PayrollHeaderProps) {
  const monthOptions =
    monthOptionsProp ??
    payrollMonthOptions().map((m) => ({ label: m, value: m }));
  const [internalMonth, setInternalMonth] = useState(
    monthOptions[0]?.value ?? "",
  );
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

  // greytHR Payroll top-menu (labels match greytHR exactly)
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
          href: "/admin/payroll/information/analytics",
        },
      ],
    },
    inputs: {
      label: "Payroll Inputs",
      items: [
        { title: "Salary", href: "/admin/payroll/inputs" },
        { title: "Loan", href: "/admin/payroll/loans" },
        {
          title: "Salary Revisions",
          href: "/admin/payroll/salary-revisions",
        },
        { title: "Income Tax", href: "/admin/payroll/inputs/income-tax" },
        { title: "Reimbursement", href: "/admin/payroll/reimbursements" },
        { title: "Employee LOP Days", href: "/admin/payroll/lop-days" },
        {
          title: "Stop Salary Processing",
          href: "/admin/payroll/stop-salary",
        },
        { title: "Arrears", href: "/admin/payroll/arrears" },
        { title: "Release Salary", href: "/admin/payroll/release-salary" },
        { title: "Final Settlement", href: "/admin/payroll/final-settlement" },
        { title: "Resettlement", href: "/admin/payroll/inputs/resettlement" },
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
          href: "/admin/payroll/verify/quick-statement",
        },
        {
          title: "Payroll Statement",
          href: "/admin/payroll/verify/payroll-statement",
        },
        { title: "Payroll Differences", href: "/admin/payroll/differences" },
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
          href: "/admin/payroll/payout/cheque-cash",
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
        { title: "Payslip", href: "/admin/payroll/published-info" },
        {
          title: "CTC Payslip",
          href: "/admin/payroll/published-info/ctc-payslip",
        },
        {
          title: "Reimbursement Payslip",
          href: "/admin/payroll/published-info/reimb-payslip",
        },
        {
          title: "YTD Summary",
          href: "/admin/payroll/published-info/ytd-summary",
        },
        {
          title: "PF YTD Statement",
          href: "/admin/payroll/published-info/pf-ytd",
        },
        {
          title: "Reimbursement Statement",
          href: "/admin/payroll/published-info/reimb-statement",
        },
        {
          title: "Loan Statement",
          href: "/admin/payroll/published-info/loan-statement",
        },
        {
          title: "IT Statement",
          href: "/admin/payroll/published-info/it-statement",
        },
        {
          title: "IT Declaration",
          href: "/admin/payroll/published-info/it-declaration",
        },
        {
          title: "FBP Declaration",
          href: "/admin/payroll/published-info/fbp-declaration",
        },
      ],
    },
    admin: {
      label: "Admin",
      items: [
        { title: "Form16", href: "/admin/payroll/admin/form16" },
        { title: "Form 138 (Form 24Q)", href: "/admin/payroll/admin/form24q" },
        {
          title: "Employee IT Declaration",
          href: "/admin/payroll/admin/it-declaration",
        },
        { title: "PAN Status", href: "/admin/payroll/admin/pan-status" },
        {
          title: "Revision Planner",
          href: "/admin/payroll/admin/revision-planner",
        },
        { title: "Remittances", href: "/admin/payroll/admin/remittances" },
        {
          title: "Payroll Release",
          href: "/admin/payroll/admin/payroll-release",
        },
        { title: "POI Overview", href: "/admin/payroll/admin/poi-overview" },
        { title: "PF KYC Mapping", href: "/admin/payroll/admin/pf-kyc" },
      ],
    },
    setup: {
      label: "Setup",
      items: [
        {
          title: "Pay Item Group",
          href: "/admin/payroll/setup/pay-item-group",
        },
        {
          title: "Payroll Repository",
          href: "/admin/payroll/setup/repository",
        },
        { title: "Sort Order", href: "/admin/payroll/setup/sort-order" },
        {
          title: "Payslip Gallery",
          href: "/admin/payroll/setup/payslip-gallery",
        },
      ],
    },
  };

  return (
    <div className="w-full bg-white shadow-2xs sticky top-0 z-40 select-none">
      {/* ── Level 1 Header: Single Horizontal Header matching greytHR ── */}
      <AdminTopbar>
        <div
          className="flex items-center gap-0.5 sm:gap-1 shrink-0"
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
                    onMouseLeave={() => setActiveDropdown(null)}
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
      <div className="flex h-11 items-center justify-between px-4 sm:px-6 bg-white border-b border-[#E2E8F0]">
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
              {monthOptions.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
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
            </select>
            <ChevronDown className="h-3 w-3 text-slate-400 pointer-events-none" />
          </div>

          {/* History / Recent Clock */}
          <button
            type="button"
            title="Recent Activity"
            aria-label="Recent Activity"
            onClick={() => onRecentActivityClick?.()}
            className="flex h-7 w-7 items-center justify-center rounded border border-[#CBD5E0] bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition active:scale-95 shadow-2xs"
          >
            <History className="h-3.5 w-3.5 text-slate-600" />
          </button>
        </div>
      </div>
    </div>
  );
}
