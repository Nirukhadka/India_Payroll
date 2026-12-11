"use client";

import { setupBfcacheLogoutProtection } from "@/lib/logout";
import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import {
  Banknote,
  Briefcase,
  CalendarClock,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  FileText,
  GitFork,
  HelpCircle,
  Home,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
  Users,
  Wallet,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

export function Sidebar() {
  const pathname = usePathname();
  const user = useQuery(api.users.getUser);
  const { workspaces, current } = useWorkspace();
  const [open, setOpen] = useState(false);
  // null = follow the active route; "" = all collapsed; otherwise the open section's href
  const [openSection, setOpenSection] = useState<string | null>(null);

  useEffect(() => {
    return setupBfcacheLogoutProtection();
  }, []);

  // Re-sync the accordion to the active section on navigation
  useEffect(() => {
    setOpenSection(null);
  }, [pathname]);

  const currentRole = workspaces.find((w) => w._id === current)?.role;
  const isHR = currentRole === "owner" || currentRole === "admin";
  const myProfile = useQuery(
    api.employees.getMyProfile,
    current ? { workspaceId: current } : "skip",
  );

  const NAV = useMemo(() => {
    if (isHR) {
      return [
        { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
        {
          href: "/employees",
          label: "Employees",
          icon: Users,
          subItems: [
            { href: "/employees", label: "Directory & Profiles" },
            { href: "/employees?action=add", label: "Onboard Employee" },
            { href: "/people", label: "Organization Tree" },
          ],
        },
        {
          href: "/payroll",
          label: "Payroll",
          icon: Banknote,
          subItems: [
            { href: "/payroll", label: "Payroll Processing" },
            { href: "/salaries", label: "Salary Structures" },
            { href: "/salary", label: "Payslip Viewer" },
          ],
        },
        {
          href: "/attendance",
          label: "Attendance & Leaves",
          icon: CalendarClock,
          subItems: [
            { href: "/attendance", label: "Attendance Muster" },
            { href: "/attendance?tab=leaves", label: "Leave Approvals" },
            { href: "/leave/holiday-calendar", label: "Holiday Calendar" },
          ],
        },
        {
          href: "/compliance",
          label: "Statutory & Tax",
          icon: ShieldCheck,
          subItems: [
            { href: "/compliance", label: "PF / ESI / PT / LWF" },
            { href: "/compliance#tax-regime", label: "Form 138 TDS" },
          ],
        },
        {
          href: "/reports",
          label: "Reports Gallery",
          icon: FileText,
          subItems: [
            { href: "/reports", label: "Statutory & Bank MIS" },
            { href: "/documents", label: "Document Repository" },
          ],
        },
        { href: "/engage", label: "Engage", icon: Sparkles },
        { href: "/settings", label: "Settings", icon: Settings },
      ];
    }
    return [
      { href: "/employee", label: "Home", icon: Home },
      { href: "/engage", label: "Engage", icon: Sparkles },
      {
        href: "/worklife/kudos",
        label: "My Worklife",
        icon: LayoutGrid,
        subItems: [
          { href: "/worklife/kudos", label: "Kudos" },
          { href: "/worklife/feedback", label: "Feedback" },
        ],
      },
      {
        href: "/todo",
        label: "To do",
        icon: ClipboardCheck,
        subItems: [{ href: "/todo", label: "Review" }],
      },
      {
        href: "/salary",
        label: "Salary",
        icon: Wallet,
        subItems: [
          { href: "/salary", label: "Payslips" },
          { href: "/salary/ytd-reports", label: "YTD Reports" },
          { href: "/salary/it-statement", label: "IT Statement" },
          { href: "/salary/it-declaration", label: "IT Declaration" },
          { href: "/salary/loans-and-advances", label: "Loans and Advances" },
          { href: "/salary/reimbursement", label: "Reimbursement" },
          { href: "/salary/proof-of-investment", label: "Proof Of Investment" },
          { href: "/salary/salary-revision", label: "Salary Revision" },
        ],
      },
      {
        href: "/leave/apply",
        label: "Leave",
        icon: CalendarDays,
        subItems: [
          { href: "/leave/apply", label: "Leave Apply" },
          { href: "/leave/balances", label: "Leave Balances" },
          { href: "/leave/calendar", label: "Leave Calendar" },
          { href: "/leave/holiday-calendar", label: "Holiday Calendar" },
        ],
      },
      { href: "/documents", label: "Document Center", icon: FileText },
      { href: "/people", label: "People", icon: Users },
      { href: "/helpdesk", label: "Helpdesk", icon: HelpCircle },
      { href: "/delegates", label: "Workflow Delegates", icon: GitFork },
    ];
  }, [isHR]);

  const Body = (
    <div className="flex h-full w-[200px] flex-col bg-white dark:bg-card">
      <div className="flex items-center px-4 pt-3 pb-2">
        <Link href="/employee" className="flex items-center">
          <img
            src="/victor-chasex-logo.jpg"
            alt="Company logo"
            className="h-[34px] w-auto object-contain"
            style={{ aspectRatio: "661 / 211" }}
          />
        </Link>
      </div>

      {/* Profile & View My Info */}
      <div className="px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white dark:bg-zinc-800">
            <User className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-slate-800 dark:text-zinc-200">
              Hi {myProfile?.firstName || user?.name || "Nirmala"}
            </p>
            <Link
              href="/my-portal"
              onClick={() => setOpen(false)}
              className="text-[11px] font-medium text-blue-600 hover:underline dark:text-blue-400 block"
            >
              View My Info
            </Link>
          </div>
        </div>

        {/* Small settings icon as seen in screenshot */}
        <Link
          href="/settings"
          title="Profile Settings"
          className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-300 transition"
        >
          <Settings className="h-4 w-4" />
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto py-1">
        {NAV.map((item) => {
          const hasSub = "subItems" in item && Array.isArray(item.subItems);
          const Icon = item.icon;

          if (hasSub) {
            const isParentActive =
              (item.href === "/worklife/kudos" &&
                pathname.includes("/worklife")) ||
              (item.href === "/todo" && pathname.includes("/todo")) ||
              (item.href === "/salary" && pathname.includes("/salary")) ||
              (item.href.startsWith("/leave") && pathname.includes("/leave")) ||
              pathname.startsWith(item.href);
            // greytHR accordion: one section open at a time; defaults to the active section
            const isExpanded =
              openSection === null ? isParentActive : openSection === item.href;
            return (
              <div key={item.href}>
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => setOpenSection(isExpanded ? "" : item.href)}
                  className={`relative flex w-full items-center justify-between px-4 py-2 text-[13px] transition select-none ${
                    isParentActive
                      ? "text-[#1C2A3A] font-medium"
                      : "text-[#4A5A6A] hover:bg-slate-50"
                  }`}
                >
                  {isParentActive && (
                    <span className="absolute left-0 top-1 bottom-1 w-[3px] rounded-r bg-[#3B5BDB]" />
                  )}
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="h-4 w-4 shrink-0 text-[#6B7A8C]" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="h-3.5 w-3.5 text-[#8A97A6]" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-[#8A97A6]" />
                  )}
                </button>

                {isExpanded && (
                  <div className="pb-1 pl-11">
                    {item.subItems?.map((sub) => {
                      const isSubActive =
                        sub.href === "/worklife/kudos"
                          ? pathname.includes("/worklife/kudos") ||
                            pathname === "/worklife" ||
                            pathname.endsWith("/worklife")
                          : sub.href === "/worklife/feedback"
                            ? pathname.includes("/worklife/feedback")
                            : sub.href === "/todo"
                              ? pathname === "/todo" ||
                                pathname.startsWith("/todo")
                              : sub.href === "/salary"
                                ? pathname === "/salary" ||
                                  pathname === "/salary/payslip"
                                : sub.href === "/leave/apply"
                                  ? pathname === "/leave" ||
                                    pathname === "/leave/apply"
                                  : pathname === sub.href;
                      return (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          onClick={() => setOpen(false)}
                          className={`block py-1.5 text-[12px] transition ${
                            isSubActive
                              ? "text-[#3B5BDB] font-medium"
                              : "text-[#5A6A7C] hover:text-[#1C2A3A]"
                          }`}
                        >
                          {sub.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => {
                setOpenSection("");
                setOpen(false);
              }}
              className={`relative flex items-center gap-3 px-4 py-2 text-[13px] transition ${
                active
                  ? "text-[#1C2A3A] font-medium"
                  : "text-[#4A5A6A] hover:bg-slate-50"
              }`}
            >
              {active && (
                <span className="absolute left-0 top-1 bottom-1 w-[3px] rounded-r bg-[#3B5BDB]" />
              )}
              <Icon className="h-4 w-4 shrink-0 text-[#6B7A8C]" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );

  // In greytHR Admin Shell, there is NO permanent left sidebar for HR/Admin users
  if (isHR) {
    return null;
  }

  return (
    <>
      <div className="flex h-14 items-center gap-3 border-b border-border bg-card px-4 md:hidden">
        <button
          type="button"
          aria-label="Open menu"
          onClick={() => setOpen(true)}
        >
          <Menu className="h-5 w-5" />
        </button>
        <Link href="/" className="flex items-center">
          <img
            src="/victor-chasex-logo.jpg"
            alt="VICTOR CHASEX"
            className="h-7 max-h-7 w-auto object-contain rounded"
            style={{ aspectRatio: "661 / 211" }}
          />
        </Link>
      </div>

      <aside className="sticky top-0 hidden h-screen shrink-0 md:block">
        {Body}
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 cursor-default bg-black/50"
            onClick={() => setOpen(false)}
          />
          <div className="absolute left-0 top-0 h-full shadow-xl">
            <button
              type="button"
              aria-label="Close menu"
              className="absolute -right-9 top-3 text-white"
              onClick={() => setOpen(false)}
            >
              <X className="h-6 w-6" />
            </button>
            {Body}
          </div>
        </div>
      )}
    </>
  );
}
