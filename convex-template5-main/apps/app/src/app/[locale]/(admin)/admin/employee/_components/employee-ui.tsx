"use client";

// Shared building blocks for the greytHR-parity Employee app screens.

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { ChevronDown } from "lucide-react";
import { type ReactNode, useState } from "react";
import { HelpStrip, HrPage } from "../../_hr-kit/hr-kit";
import {
  type Employee,
  EmployeeSearchCard,
} from "../../payroll/_components/payroll-parity-ui";
import { EmployeeHeader } from "../employee-header";

export function useWorkspaceId() {
  const { current, workspaces } = useWorkspace();
  return current ?? workspaces[0]?._id;
}

export function useEmployees() {
  const ws = useWorkspaceId();
  const employees = useQuery(
    api.employees.list,
    ws ? { workspaceId: ws } : "skip",
  );
  return { ws, employees };
}

/** Page frame: Employee header, breadcrumb and optional help strip. */
export function EmployeePage({
  title,
  help,
  children,
}: {
  title: string;
  help?: ReactNode;
  children: ReactNode;
}) {
  return (
    <HrPage header={<EmployeeHeader currentPageTitle={title} />}>
      {help && <HelpStrip>{help}</HelpStrip>}
      {children}
    </HrPage>
  );
}

/**
 * Employee search card + the selected employee's record.
 * Defaults to the first current employee, like greytHR's last-viewed employee.
 */
export function EmployeeRecordPage({
  title,
  help,
  children,
}: {
  title: string;
  help?: ReactNode;
  children: (e: Employee, ws: Id<"workspaces">) => ReactNode;
}) {
  const { ws, employees } = useEmployees();
  const [picked, setPicked] = useState<Employee | null>(null);
  const selected =
    picked ?? employees?.find((e) => e.status === "active") ?? null;
  return (
    <EmployeePage title={title} help={help}>
      <EmployeeSearchCard
        employees={employees}
        selected={selected}
        onSelect={setPicked}
      />
      {selected && ws && children(selected, ws)}
    </EmployeePage>
  );
}

/** White section card with a title and greytHR's "Add" link on the right. */
export function Section({
  title,
  action = "Add",
  children,
}: {
  title: string;
  action?: string | null;
  children?: ReactNode;
}) {
  return (
    <div className="rounded border border-[#E4E7EC] bg-white">
      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-[13px] text-[#394657]">{title}</span>
        {action && (
          <button
            type="button"
            className="text-xs text-[#3B5BDB] hover:underline"
          >
            {action}
          </button>
        )}
      </div>
      {children && (
        <div className="border-t border-[#EEF0F4] px-4 py-3">{children}</div>
      )}
    </div>
  );
}

/** Compact "Label: All" filter pill used across greytHR list screens. */
export function FilterPill({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value?: string;
  onChange?: (v: string) => void;
}) {
  return (
    <label className="relative flex items-center gap-1 rounded border border-[#CFD7E3] bg-white px-2 py-1 text-[11px] text-[#6B7A90]">
      {label}:
      <select
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        className="cursor-pointer appearance-none bg-transparent pr-3 font-medium text-[#394657] outline-none"
      >
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-1.5 h-3 w-3" />
    </label>
  );
}

/** Years.months of service since a "YYYY-MM-DD" date, e.g. "3.11". */
export function experience(from?: string): string {
  if (!from) return "";
  const d = new Date(from);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const months =
    (now.getFullYear() - d.getFullYear()) * 12 + now.getMonth() - d.getMonth();
  return months < 0 ? "" : `${Math.floor(months / 12)}.${months % 12}`;
}
