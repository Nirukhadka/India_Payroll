"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Doc, Id } from "@v1/backend/convex/_generated/dataModel";
import { useQueries, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { Search, X } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { PayrollHeader } from "../payroll-header";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Current payroll period as "YYYY-MM". */
export function currentPeriod(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** "2026-12" -> "Dec 2026" (sep "-" gives "Dec - 2026"). */
export function periodLabel(p: string, sep = " "): string {
  const [y, m] = p.split("-");
  return `${MONTHS[Number(m) - 1] ?? ""}${sep}${y}`;
}

/** Last 12 periods, newest first. */
export function recentPeriods(): string[] {
  const now = new Date();
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
}

/** Indian financial year start for today (Apr-Mar). */
export function currentFyStart(): number {
  const d = new Date();
  return d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
}

/** 12 periods starting at the given month of the FY start year. */
export function fyPeriods(fyStart: number, firstMonth = 4): string[] {
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(fyStart, firstMonth - 1 + i, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
}

export function inr(n: number | undefined, symbol = false): string {
  const s = (n ?? 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return symbol ? `₹${s}` : s;
}

export function useWs(): Id<"workspaces"> | undefined {
  const { current, workspaces } = useWorkspace();
  return current ?? workspaces[0]?._id;
}

export type Employee = Doc<"employees">;

export const empCode = (e: Employee) =>
  e.employeeIdNumber ?? e._id.slice(-6).toUpperCase();

export const empName = (e: Employee) => `${e.firstName} ${e.lastName}`;

export function useEmployees(ws: Id<"workspaces"> | undefined) {
  return useQuery(api.employees.list, ws ? { workspaceId: ws } : "skip");
}

const FINAL = new Set(["processed", "finalized", "locked"]);

export type RunItem = FunctionReturnType<
  typeof api.payroll.getRunDetails
>["items"][number];

/**
 * Payroll items of one employee from finalized runs, keyed by period ("YYYY-MM").
 * Uses the existing admin queries listRuns + getRunDetails (regular runs only).
 */
export function useEmployeeItems(
  ws: Id<"workspaces"> | undefined,
  employeeId: Id<"employees"> | undefined,
  periods: string[],
) {
  const runs = useQuery(api.payroll.listRuns, ws ? { workspaceId: ws } : "skip");
  const wanted = useMemo(
    () =>
      (runs ?? []).filter(
        (r) =>
          FINAL.has(r.status) &&
          (r.runType ?? "regular") === "regular" &&
          periods.includes(r.periodMonth),
      ),
    [runs, periods],
  );
  const requests = useMemo(() => {
    const out: Record<
      string,
      {
        query: typeof api.payroll.getRunDetails;
        args: { workspaceId: Id<"workspaces">; payrollRunId: Id<"payrollRuns"> };
      }
    > = {};
    if (ws && employeeId)
      for (const r of wanted)
        out[r.periodMonth] = {
          query: api.payroll.getRunDetails,
          args: { workspaceId: ws, payrollRunId: r._id },
        };
    return out;
  }, [ws, employeeId, wanted]);
  const results = useQueries(requests);
  const loading =
    runs === undefined ||
    Object.keys(requests).some((k) => results[k] === undefined);
  const byPeriod: Record<string, RunItem> = {};
  for (const [period, res] of Object.entries(results)) {
    if (!res || res instanceof Error) continue;
    const item = (res as { items: RunItem[] }).items.find(
      (i) => i.employeeId === employeeId,
    );
    if (item) byPeriod[period] = item;
  }
  return { loading, byPeriod, runs };
}

/** Finalized regular run for a period, if any. */
export function useFinalRun(ws: Id<"workspaces"> | undefined, period: string) {
  const runs = useQuery(api.payroll.listRuns, ws ? { workspaceId: ws } : "skip");
  if (runs === undefined) return undefined;
  return (
    runs.find(
      (r) =>
        r.periodMonth === period &&
        FINAL.has(r.status) &&
        (r.runType ?? "regular") === "regular",
    ) ?? null
  );
}

export function PayrollScreen({
  tab,
  title,
  help,
  children,
}: {
  tab: "payout" | "publishedinfo";
  title: string;
  help?: ReactNode;
  children: ReactNode;
}) {
  const [helpOpen, setHelpOpen] = useState(true);
  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F5F6F8] text-[#394657] text-[13px] antialiased">
      <PayrollHeader currentTab={tab} currentSubTitle={title} />
      <main className="flex-1 w-full p-4 space-y-4">
        {help && helpOpen && (
          <div className="relative rounded border border-[#D6EAF5] bg-[#EEF8FD] px-4 py-3 text-[12px] leading-relaxed text-[#5A6A7C]">
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              className="absolute right-4 top-3 text-xs font-semibold text-[#3B5BDB] hover:underline"
            >
              Hide Help
            </button>
            <div className="pr-20 space-y-2">{help}</div>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}

export function HelpLinks({ page }: { page: string }) {
  return (
    <p>
      Explore the {page} page with{" "}
      <span className="text-[#3B5BDB]">Help-Doc</span> and{" "}
      <span className="text-[#3B5BDB]">FAQs</span>.
    </p>
  );
}

/** greytHR light-blue information bar. */
export function InfoBar({
  children,
  wide,
}: {
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className={`rounded-sm bg-[#DCEEFB] px-3 py-2 text-[12px] text-[#3B6FA0] ${wide ? "w-full" : "w-full lg:w-[82%]"}`}
    >
      {children}
    </div>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#B8C2D0] text-[11px] font-semibold text-white">
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

/** Search illustration used on greytHR "Start searching" cards. */
export function SearchIllustration() {
  return (
    <svg
      viewBox="0 0 160 110"
      className="h-[110px] w-[160px]"
      aria-hidden="true"
    >
      <circle cx="122" cy="62" r="26" fill="#5B6CD9" />
      <circle cx="62" cy="40" r="26" fill="#F7EEE7" />
      <circle cx="62" cy="40" r="26" fill="none" stroke="#F2B8A0" strokeDasharray="3 4" />
      <path d="M40 105c0-22 10-38 26-38s24 16 24 38z" fill="#F8C55A" />
      <circle cx="64" cy="52" r="11" fill="#F3C3A6" />
      <path d="M52 50c0-12 22-16 24-2-6-4-16-4-24 2z" fill="#E66A4E" />
      <rect x="76" y="58" width="22" height="8" rx="4" fill="#7AA6E8" />
      <circle cx="100" cy="62" r="7" fill="none" stroke="#394657" strokeWidth="3" />
    </svg>
  );
}

/**
 * greytHR employee picker: "Start searching to see specific employee details here"
 * card with Employee Type + Search Employee. Selected employee shows as a chip.
 */
export function EmployeePicker({
  employees,
  value,
  onChange,
  right,
}: {
  employees: Employee[] | undefined;
  value: Employee | null;
  onChange: (e: Employee | null) => void;
  right?: ReactNode;
}) {
  const [type, setType] = useState<"active" | "inactive">("active");
  const [term, setTerm] = useState("");
  const matches = useMemo(() => {
    const t = term.trim().toLowerCase();
    if (!t) return [];
    return (employees ?? [])
      .filter((e) => e.status === type)
      .filter(
        (e) =>
          empName(e).toLowerCase().includes(t) ||
          empCode(e).toLowerCase().includes(t),
      )
      .slice(0, 8);
  }, [employees, term, type]);

  if (value) {
    return (
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Avatar name={empName(value)} />
          <div className="leading-tight">
            <div className="text-[12px] font-semibold text-[#394657]">
              {empName(value)}
            </div>
            <div className="text-[11px] text-[#8A96A8]">#{empCode(value)}</div>
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            title="Change employee"
            aria-label="Change employee"
            className="ml-2 rounded p-0.5 text-[#8A96A8] hover:bg-slate-200 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        {right}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between rounded border border-[#E4E7EC] bg-white px-4 py-3">
      <div className="space-y-2">
        <div className="text-[13px] font-semibold text-[#394657]">
          Start searching to see specific employee details here
        </div>
        <div className="flex items-center gap-2 text-[12px] text-[#5A6A7C]">
          <span>Employee Type:</span>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as "active" | "inactive")}
            className="bg-transparent font-medium text-[#394657] outline-none"
          >
            <option value="active">Current Employees</option>
            <option value="inactive">Former Employees</option>
          </select>
        </div>
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-[#8A96A8]" />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search by Emp No/ Name"
            className="w-full rounded border border-[#CBD5E0] py-1.5 pl-8 pr-2 text-[12px] outline-none focus:border-[#3B5BDB]"
          />
          {matches.length > 0 && (
            <ul className="absolute left-0 right-0 top-full z-20 mt-1 max-h-64 overflow-auto rounded border border-[#E4E7EC] bg-white shadow-lg">
              {matches.map((e) => (
                <li key={e._id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(e);
                      setTerm("");
                    }}
                    className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#EEF2FF]"
                  >
                    <Avatar name={empName(e)} />
                    <span className="leading-tight">
                      <span className="block text-[12px] font-medium">
                        {empName(e)}
                      </span>
                      <span className="block text-[11px] text-[#8A96A8]">
                        #{empCode(e)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {term.trim() && employees && matches.length === 0 && (
            <div className="absolute left-0 right-0 top-full z-20 mt-1 rounded border border-[#E4E7EC] bg-white px-3 py-2 text-[12px] text-[#8A96A8] shadow-lg">
              No employees found
            </div>
          )}
        </div>
      </div>
      <SearchIllustration />
    </div>
  );
}

/** Per-employee Published Info screen shell: picker on top, content once chosen. */
export function EmployeeScreen({
  title,
  help,
  right,
  children,
}: {
  title: string;
  help: ReactNode;
  right?: ReactNode;
  children: (emp: Employee, ws: Id<"workspaces">) => ReactNode;
}) {
  const ws = useWs();
  const employees = useEmployees(ws);
  const [emp, setEmp] = useState<Employee | null>(null);
  return (
    <PayrollScreen tab="publishedinfo" title={title} help={help}>
      <EmployeePicker
        employees={employees}
        value={emp}
        onChange={setEmp}
        right={right}
      />
      {emp && ws && children(emp, ws)}
    </PayrollScreen>
  );
}

/** Small greytHR-style select. */
export function MiniSelect({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  label?: string;
}) {
  return (
    <label className="flex items-center gap-1 rounded border border-[#CBD5E0] bg-white px-2 py-1 text-[12px]">
      {label && <span className="text-[#5A6A7C]">{label}</span>}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-transparent font-medium text-[#394657] outline-none"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function fyOptions() {
  const start = currentFyStart();
  return [start, start - 1, start - 2].map((y) => ({
    value: String(y),
    label: `${y} - ${y + 1}`,
  }));
}
