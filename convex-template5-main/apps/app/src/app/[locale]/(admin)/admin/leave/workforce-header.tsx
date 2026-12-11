"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ContextControls } from "../_hr-kit/hr-kit";
import { AdminTopbar } from "../admin-topbar";

export interface WorkforceHeaderProps {
  currentCategory?: "overview" | "leave" | "admin-tools";
  currentPageTitle?: string;
}

export function WorkforceHeader({
  currentCategory = "overview",
  currentPageTitle = "Leave Overview",
}: WorkforceHeaderProps) {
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
          {currentPageTitle && (
            <>
              <span>&gt;</span>
              <span className="font-medium text-slate-700">
                {currentPageTitle}
              </span>
            </>
          )}
        </div>

        <ContextControls />
      </div>
    </div>
  );
}
