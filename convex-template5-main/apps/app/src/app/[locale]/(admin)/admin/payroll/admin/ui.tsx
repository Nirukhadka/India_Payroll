"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { ChevronDown } from "lucide-react";
import { type ReactNode, useState } from "react";
import { PayrollHeader } from "../payroll-header";

/** Shared greytHR-style building blocks for Payroll > Admin and Payroll > Setup screens. */

export function useWs() {
  const { current, workspaces } = useWorkspace();
  return current ?? workspaces[0]?._id;
}

export function useEmployees() {
  const ws = useWs();
  const list = useQuery(api.employees.list, ws ? { workspaceId: ws } : "skip");
  return { ws, employees: list };
}

/** Current Indian financial year, e.g. "2026-27". */
export function currentFy(d = new Date()) {
  const start = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

export function fyOptions(d = new Date()) {
  const start = Number(currentFy(d).slice(0, 4));
  return [start, start - 1, start - 2].map(
    (y) => `${y}-${String((y + 1) % 100).padStart(2, "0")}`,
  );
}

/** Payroll period for the current month, e.g. "2026-12". */
export function currentPeriod(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function fmtDate(v?: string | number) {
  if (v === undefined || v === "") return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function empName(e: { firstName: string; lastName: string }) {
  return `${e.firstName} ${e.lastName}`.trim();
}

export function PayrollPage({
  tab,
  title,
  children,
}: {
  tab: "admin" | "setup";
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F5F6F8] text-[13px] text-[#394657]">
      <PayrollHeader currentTab={tab} currentSubTitle={title} />
      <main className="flex-1 w-full space-y-4 p-4">{children}</main>
    </div>
  );
}

export function HelpStrip({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(true);
  if (!open)
    return (
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="text-xs font-medium text-[#3B5BDB] hover:underline"
        >
          Show Help
        </button>
      </div>
    );
  return (
    <div className="relative space-y-1.5 rounded border border-[#D6E9F8] bg-[#F1F8FE] px-4 py-3 pr-20 text-xs leading-relaxed text-[#394657]">
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="absolute right-4 top-3 text-xs font-medium text-[#3B5BDB] hover:underline"
      >
        Hide Help
      </button>
      {children}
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

/** greytHR "Label: Value ▾" filter dropdown. */
export function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="relative inline-flex items-center gap-1 rounded border border-[#CBD5E0] bg-white py-1 pl-2 pr-6 text-xs text-[#394657]">
      <span className="text-[#5A6A7C]">{label}:</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="cursor-pointer appearance-none bg-transparent font-medium outline-none"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-1.5 h-3 w-3 text-slate-400" />
    </label>
  );
}

export function Btn({
  children,
  primary,
  disabled,
  onClick,
  title,
}: {
  children: ReactNode;
  primary?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`rounded px-3 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
        primary
          ? "bg-[#3B5BDB] text-white hover:bg-[#3149B8]"
          : "border border-[#3B5BDB] bg-white text-[#3B5BDB] hover:bg-[#F1F4FF]"
      }`}
    >
      {children}
    </button>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded border border-[#E4E7EC] bg-white ${className}`}>
      {children}
    </div>
  );
}

/** Simple grey-header data table with greytHR's "No records to view" empty state. */
export function DataTable({
  cols,
  rows,
  loading,
  footer,
}: {
  cols: ReactNode[];
  rows: ReactNode[][];
  loading?: boolean;
  footer?: ReactNode;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="max-h-[60vh] overflow-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-[#EEF1F6] text-[#5A6A7C]">
            <tr>
              {cols.map((c, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: static column list
                <th key={i} className="whitespace-nowrap px-3 py-2 text-left font-medium">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: row order is stable for render
              <tr key={i} className="border-t border-[#EEF1F6] hover:bg-[#F8FAFC]">
                {r.map((c, j) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: static column list
                  <td key={j} className="whitespace-nowrap px-3 py-2">
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {(loading || rows.length === 0) && (
          <div className="py-16 text-center text-xs text-[#8A94A6]">
            {loading ? "Loading..." : "No records to view"}
          </div>
        )}
      </div>
      <div className="flex items-center justify-between border-t border-[#EEF1F6] px-3 py-2 text-xs text-[#5A6A7C]">
        <span>Total Items: {rows.length}</span>
        {footer}
      </div>
    </Card>
  );
}

export const NO_BACKEND = "Not available yet: no backend support for this action";
