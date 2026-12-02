"use client";

import {
  Calendar,
  ChevronDown,
  ChevronRight,
  Clock,
  ExternalLink,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AdminTopbar, MORE_CATEGORIES } from "../admin-topbar";

export interface EmployeeHeaderProps {
  currentCategory?: "main" | "information" | "admin" | "setup" | "overview";
  currentPageTitle?: string;
}

export function EmployeeHeader({
  currentCategory = "overview",
  currentPageTitle = "Overview",
}: EmployeeHeaderProps) {
  const [payrollMonth, setPayrollMonth] = useState("Nov'26");
  const [employeeFilter, setEmployeeFilter] = useState("All");
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside or pressing Escape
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

  return (
    <>
      {/* ── Single-Row Primary Navigation (greytHR Employee Header Parity) ── */}
      <AdminTopbar activeView="welcome" currentModule="employee" activeCategory={currentCategory}>
        <div
          className="hidden md:flex items-center gap-1 text-xs relative ml-1"
          ref={menuRef}
        >
              <Link
                href="/admin/employee/main/overview"
                className={`rounded-full px-3 py-1 font-semibold transition ${
                  currentCategory === "overview"
                    ? "bg-[#E6FFFA] text-[#0D9488] border border-[#38B2AC]"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Employee
              </Link>

              {(["main", "information", "admin", "setup"] as const).map((cat) => {
                const categoryDef = MORE_CATEGORIES[cat];
                if (!categoryDef) return null;
                const isActive = currentCategory === cat;
                const isOpen = activeDropdown === cat;
                return (
                  <div
                    key={cat}
                    className="relative"
                    onMouseEnter={() => setActiveDropdown(cat)}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveDropdown((prev) => (prev === cat ? null : cat))}
                      className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs transition ${
                        isOpen || isActive
                          ? "font-semibold text-[#0D9488] bg-[#E6FFFA]"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      {categoryDef.label}
                      <ChevronDown
                        className={`h-3 w-3 transition-transform duration-150 ${
                          isOpen ? "rotate-180 text-[#0D9488]" : "text-slate-400"
                        }`}
                      />
                    </button>

                    {/* Popover Submenu */}
                    {isOpen && (
                      <div
                        className="absolute left-0 top-full mt-1.5 z-50 w-56 rounded-md border border-[#E2E8F0] bg-white py-1.5 shadow-[0_4px_12px_rgba(0,0,0,0.1)] max-h-[380px] overflow-y-auto animate-in fade-in-50 zoom-in-95 duration-100"
                        onMouseEnter={() => setActiveDropdown(cat)}
                        onMouseLeave={() => setActiveDropdown(null)}
                      >
                        <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1 mb-1">
                          {categoryDef.label}
                        </div>
                        {categoryDef.items.map((sub) => (
                          <Link
                            key={sub.label}
                            href={sub.href}
                            onClick={() => setActiveDropdown(null)}
                            className="flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-[#F0FDF4] hover:text-[#0D9488] transition group"
                          >
                            <div className="w-1 h-1 rounded-full bg-[#00A389] shrink-0 group-hover:scale-125 transition-transform" />
                            <span className="truncate group-hover:translate-x-0.5 transition-transform">
                              {sub.label}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

      </AdminTopbar>
    </>
  );
}