"use client";

// Small shared building blocks for the greytHR-style HR screens
// (Leave, Workflow, User Administration, Sys Admin Backroom).

import { Calendar, ChevronDown, RefreshCw, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { AdminTopbar } from "../admin-topbar";

/** "Dec'26" style labels: current month first, then the previous 11. */
export function payrollMonthOptions(): string[] {
  const now = new Date();
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    return `${d.toLocaleString("en-US", { month: "short" })}'${String(d.getFullYear()).slice(-2)}`;
  });
}

/** Payroll month select + employee filter + refresh, as on every greytHR sub-header. */
export function ContextControls() {
  const months = payrollMonthOptions();
  const [month, setMonth] = useState(months[0] ?? "");
  return (
    <div className="flex items-center gap-2.5">
      <label className="flex items-center gap-1.5 rounded border border-[#CBD5E0] bg-white px-2.5 py-1 text-xs">
        <Calendar className="h-3.5 w-3.5 text-slate-400" />
        <span className="text-slate-500">Payroll Month:</span>
        <select
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          aria-label="Payroll Month"
          className="bg-transparent font-medium text-slate-800 outline-none cursor-pointer"
        >
          {months.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-1.5 rounded border border-[#CBD5E0] bg-white px-2.5 py-1 text-xs">
        <Users className="h-3.5 w-3.5 text-slate-400" />
        <select
          aria-label="Employee Filter"
          className="bg-transparent font-medium text-slate-800 outline-none cursor-pointer w-24"
        >
          <option>All</option>
        </select>
      </label>
      <button
        type="button"
        title="Refresh"
        aria-label="Refresh"
        onClick={() => window.location.reload()}
        className="flex h-7 w-7 items-center justify-center rounded text-slate-500 hover:bg-slate-100"
      >
        <RefreshCw className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export interface MenuGroup {
  label: string;
  items: { label: string; href: string }[];
}

/** Single-row app header: app name + dropdown menus, then breadcrumb bar. */
export function ModuleHeader({
  appName,
  menus,
  crumb,
}: {
  appName: string;
  menus: MenuGroup[];
  crumb: string;
}) {
  const pathname = usePathname() ?? "";
  const [open, setOpen] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, []);

  return (
    <div className="w-full bg-white sticky top-0 z-40">
      <AdminTopbar>
        <div className="flex items-center gap-1" ref={ref}>
          <span className="px-2 py-1 text-xs text-slate-800 border-r border-slate-200 mr-1">
            {appName}
          </span>
          {menus.map((menu) => {
            const active = menu.items.some((i) => pathname.endsWith(i.href));
            const isOpen = open === menu.label;
            return (
              <div key={menu.label} className="relative">
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : menu.label)}
                  className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs transition-colors ${
                    active || isOpen
                      ? "text-[#3B5BDB] bg-[#EEF2FF]"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span>{menu.label}</span>
                  <ChevronDown className="h-3 w-3 opacity-60" />
                </button>
                {isOpen && (
                  <div className="absolute left-0 mt-1.5 min-w-52 rounded-md border border-[#E4E7EC] bg-white p-1 shadow-lg z-50">
                    {menu.items.map((item) => {
                      const current = pathname.endsWith(item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setOpen(null)}
                          className={`flex items-center gap-2 rounded px-3 py-2 text-xs whitespace-nowrap ${
                            current
                              ? "bg-slate-100 text-slate-900"
                              : "text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <span
                            className={`h-3 w-0.5 rounded ${current ? "bg-slate-600" : "bg-slate-300"}`}
                          />
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </AdminTopbar>
      <div className="flex h-11 items-center justify-between px-4 sm:px-6 bg-[#F5F6F8] border-b border-[#E4E7EC]">
        <div className="flex items-center gap-1.5 text-[13px]">
          <Link href="/admin" className="text-slate-400 hover:text-slate-700">
            Home
          </Link>
          <span className="text-slate-400">&gt;</span>
          {crumb.startsWith("Employee > ") ? (
            <>
              <Link
                href="/admin/employee/main/overview"
                className="text-slate-400 hover:text-slate-700"
              >
                Employee
              </Link>
              <span className="text-slate-400">&gt;</span>
              <span className="text-slate-800">
                {crumb.slice("Employee > ".length)}
              </span>
            </>
          ) : crumb === "Employee" ? (
            <Link
              href="/admin/employee/main/overview"
              className="text-slate-800 hover:text-slate-900"
            >
              Employee
            </Link>
          ) : (
            <span className="text-slate-800">{crumb}</span>
          )}
        </div>
        <ContextControls />
      </div>
    </div>
  );
}

/** Light-blue help strip with "Hide Help" link. */
export function HelpStrip({
  children,
  explore,
}: {
  children: ReactNode;
  /** Replaces the default "Explore greytHR by watching..." line. */
  explore?: ReactNode;
}) {
  const [shown, setShown] = useState(true);
  if (!shown) {
    return (
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShown(true)}
          className="text-xs text-[#3B5BDB] hover:underline"
        >
          Show Help
        </button>
      </div>
    );
  }
  return (
    <div className="flex items-start justify-between gap-4 rounded border border-[#D6ECFA] bg-[#F0F9FF] px-4 py-3 text-xs leading-5 text-slate-700">
      <div className="space-y-1">
        {children}
        <p>
          {explore ?? (
            <>
              Explore greytHR by watching{" "}
              <span className="text-sky-600">How-to Videos</span>,{" "}
              <span className="text-sky-600">Help-Doc</span>, and{" "}
              <span className="text-sky-600">FAQ</span>.
            </>
          )}
        </p>
      </div>
      <button
        type="button"
        onClick={() => setShown(false)}
        className="shrink-0 text-xs text-[#3B5BDB] hover:underline"
      >
        Hide Help
      </button>
    </div>
  );
}

/** Page frame: header + padded content on the greytHR grey background. */
export function HrPage({
  header,
  children,
}: {
  header: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F5F6F8] text-slate-800">
      {header}
      <div className="space-y-4 px-4 sm:px-6 py-4 pb-16">{children}</div>
    </div>
  );
}

/** "Nothing to show" style empty state used inside tables/cards. */
export function EmptyRows({
  title = "No Rows To Show",
  subtitle,
}: {
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 py-16 text-center">
      <span className="rounded border border-[#E4E7EC] bg-white px-2 py-1 text-xs text-slate-700 shadow-2xs">
        {title}
      </span>
      {subtitle && <span className="text-xs text-slate-500">{subtitle}</span>}
    </div>
  );
}

/** Confirmation dialog used by UI-only actions. */
export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  title: string;
  message: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="w-full max-w-md rounded border border-[#E4E7EC] bg-white shadow-xl">
        <div className="border-b border-[#E4E7EC] px-5 py-3 text-sm font-semibold text-slate-900">
          {title}
        </div>
        <div className="px-5 py-4 text-xs leading-5 text-slate-700">{message}</div>
        <div className="flex justify-end gap-2 border-t border-[#E4E7EC] px-5 py-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded border border-[#3B5BDB] px-3 py-1.5 text-xs text-[#3B5BDB] hover:bg-[#EEF2FF]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded bg-[#3B5BDB] px-3 py-1.5 text-xs text-white hover:bg-[#2F4AC0]"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export const btnPrimary =
  "rounded bg-[#3B5BDB] px-3 py-1.5 text-xs text-white hover:bg-[#2F4AC0] disabled:opacity-50";
export const btnOutline =
  "rounded border border-[#3B5BDB] bg-white px-3 py-1.5 text-xs text-[#3B5BDB] hover:bg-[#EEF2FF] disabled:opacity-50";
export const card = "rounded border border-[#E4E7EC] bg-white";
export const thRow = "bg-[#E9EDF5] text-slate-700 text-xs";
