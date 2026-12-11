"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ChevronDown, Search, User } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { toast } from "sonner";
import { PayrollHeader } from "../payroll-header";

export type Employee = FunctionReturnType<typeof api.employees.list>[number];

/** Persisted rows of one parityRecords kind, with save/remove helpers (toasts on success/error). */
// biome-ignore lint/suspicious/noExplicitAny: record payloads are free-form JSON
export function useParityRecords<T = any>(kind: string) {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const rows = useQuery(api.parity.listRecords, ws ? { workspaceId: ws, kind } : "skip");
  const saveM = useMutation(api.parity.saveRecord);
  const delM = useMutation(api.parity.deleteRecord);
  const run = async (p: Promise<unknown>, msg: string) => {
    try {
      await p;
      toast.success(msg);
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
      return false;
    }
  };
  return {
    ws,
    rows: rows as
      | { _id: Id<"parityRecords">; employeeId?: Id<"employees">; data: T; updatedAt: number }[]
      | undefined,
    save: (data: T, opts: { id?: Id<"parityRecords">; employeeId?: string } = {}) =>
      run(
        saveM({
          workspaceId: ws,
          kind,
          data,
          id: opts.id,
          employeeId: opts.employeeId as Id<"employees"> | undefined,
        }),
        "Saved",
      ),
    remove: (id: Id<"parityRecords">) =>
      run(delM({ workspaceId: ws, id }), "Deleted"),
  };
}

/** Persisted JSON config value (falls back to `fallback`), with a save helper. */
export function useParityConfig<T>(key: string, fallback: T) {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const value = useQuery(api.parity.getConfig, ws ? { workspaceId: ws, key } : "skip");
  const setM = useMutation(api.parity.setConfig);
  return {
    loaded: value !== undefined,
    value: (value ?? fallback) as T,
    save: async (v: T, msg = "Saved") => {
      try {
        await setM({ workspaceId: ws, key, value: v });
        toast.success(msg);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Failed");
      }
    },
  };
}

/** Current payroll period as "YYYY-MM" (from new Date()). */
export function currentPeriod(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** "2026-12" -> "Dec 2026" */
export function periodLabel(period: string): string {
  const [y, m] = period.split("-").map(Number);
  return new Date(y ?? 0, (m ?? 1) - 1, 1).toLocaleString("en-US", {
    month: "short",
    year: "numeric",
  });
}

export function empNo(e?: Employee | null): string {
  return e?.employeeIdNumber ?? "";
}

export function empName(e?: Employee | null): string {
  return e ? `${e.firstName} ${e.lastName}`.trim() : "";
}

export function money(n: number | undefined): string {
  return (n ?? 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function fmtDate(d?: string | number): string {
  if (d === undefined || d === "") return "";
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return String(d);
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Page shell: payroll header + greytHR grey canvas. */
export function PayrollPage({
  tab,
  subTitle,
  children,
}: {
  tab: string;
  subTitle: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F5F6F8] text-[13px] text-[#394657]">
      <PayrollHeader currentTab={tab} currentSubTitle={subTitle} />
      <main className="w-full flex-1 space-y-4 p-4">{children}</main>
    </div>
  );
}

/** Blue help strip with "Hide Help" toggle. */
export function HelpStrip({
  children,
  explore,
}: {
  children: ReactNode;
  explore: string;
}) {
  const [open, setOpen] = useState(true);
  if (!open) {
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
  }
  return (
    <div className="relative rounded border border-[#D6E4F5] bg-[#EEF6FD] px-4 py-3 pr-24 text-xs leading-5 text-[#394657]">
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="absolute right-4 top-3 text-xs font-medium text-[#3B5BDB] hover:underline"
      >
        Hide Help
      </button>
      <p>{children}</p>
      <p className="mt-2">
        Explore the {explore} page with{" "}
        <span className="text-[#3B5BDB]">Help-Doc</span> and{" "}
        <span className="text-[#3B5BDB]">FAQs</span>.
      </p>
    </div>
  );
}

/** Compact greytHR filter: "Label: Value ▾". */
export function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="relative inline-flex items-center gap-1 rounded border border-[#CFD7E3] bg-white px-2 py-1 text-xs text-[#394657]">
      <span className="text-[#6B7A90]">{label}:</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="cursor-pointer appearance-none bg-transparent pr-4 font-medium outline-none"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-1.5 h-3 w-3 text-slate-400" />
    </label>
  );
}

export function employeeOptions(employees: Employee[] | undefined) {
  return [
    { value: "all", label: "All" },
    ...(employees ?? []).map((e) => ({
      value: e._id,
      label: `${empName(e)}${empNo(e) ? ` [${empNo(e)}]` : ""}`,
    })),
  ];
}

export function PrimaryButton({
  children,
  onClick,
  disabled,
  outline,
  title,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  outline?: boolean;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`rounded px-3 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
        outline
          ? "border border-[#3B5BDB] bg-white text-[#3B5BDB] hover:bg-[#EEF2FF]"
          : "bg-[#3B5BDB] text-white hover:bg-[#2F4AC0]"
      }`}
    >
      {children}
    </button>
  );
}

/** Data table with greytHR's light header row and "Total Items" footer. */
export function DataTable({
  columns,
  children,
  total,
  empty,
  selected,
  minHeight = 360,
}: {
  columns: string[];
  children?: ReactNode;
  total: number;
  empty?: ReactNode;
  selected?: number;
  minHeight?: number;
}) {
  return (
    <div className="rounded border border-[#E4E7EC] bg-white">
      <div className="overflow-x-auto" style={{ minHeight }}>
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="bg-[#E8ECF3] text-[#394657]">
              {columns.map((c) => (
                <th
                  key={c}
                  className="whitespace-nowrap border-r border-white px-3 py-2.5 font-medium"
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF0F4]">{children}</tbody>
        </table>
        {total === 0 && empty}
      </div>
      <div className="flex gap-4 border-t border-[#E4E7EC] px-3 py-2 text-[11px] text-[#6B7A90]">
        <span>Total Items: {total}</span>
        {selected !== undefined && <span>Selected Items: {selected}</span>}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center">
      <Illustration />
      <p className="mt-3 text-sm font-semibold text-[#394657]">{title}</p>
      {subtitle && <p className="mt-1 text-xs text-[#6B7A90]">{subtitle}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

function Illustration() {
  return (
    <svg width="120" height="90" viewBox="0 0 120 90" aria-hidden="true">
      <circle cx="60" cy="48" r="38" fill="#E8EEFB" />
      <circle cx="94" cy="24" r="10" fill="#3B5BDB" opacity="0.8" />
      <circle cx="100" cy="62" r="16" fill="#5C6BC0" opacity="0.85" />
      <rect x="40" y="28" width="34" height="42" rx="4" fill="#fff" stroke="#9AA9C7" />
      <rect x="46" y="36" width="22" height="3" rx="1.5" fill="#C9D3E6" />
      <rect x="46" y="44" width="16" height="3" rx="1.5" fill="#C9D3E6" />
      <rect x="46" y="52" width="20" height="3" rx="1.5" fill="#C9D3E6" />
    </svg>
  );
}

/**
 * greytHR "Start searching to see specific employee details here" card:
 * Employee Type select + "Search by Emp No/ Name" box + illustration.
 */
export function EmployeeSearchCard({
  employees,
  selected,
  onSelect,
}: {
  employees: Employee[] | undefined;
  selected: Employee | null;
  onSelect: (e: Employee | null) => void;
}) {
  const [type, setType] = useState<"active" | "inactive" | "all">("active");
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);

  const matches = useMemo(() => {
    const t = term.trim().toLowerCase();
    return (employees ?? [])
      .filter((e) => type === "all" || e.status === type)
      .filter(
        (e) =>
          !t ||
          empName(e).toLowerCase().includes(t) ||
          empNo(e).toLowerCase().includes(t),
      )
      .slice(0, 20);
  }, [employees, term, type]);

  return (
    <div className="flex items-center justify-between rounded border border-[#E4E7EC] bg-white px-5 py-4">
      <div>
        <p className="text-sm font-semibold text-[#1F2D3D]">
          {selected
            ? `${empName(selected)}${empNo(selected) ? ` [${empNo(selected)}]` : ""}`
            : "Start searching to see specific employee details here"}
        </p>
        <div className="mt-2 flex items-center gap-1 text-xs text-[#6B7A90]">
          Employee Type:
          <select
            value={type}
            onChange={(e) => setType(e.target.value as typeof type)}
            className="cursor-pointer bg-transparent font-medium text-[#394657] outline-none"
          >
            <option value="active">Current Employees</option>
            <option value="inactive">Resigned Employees</option>
            <option value="all">All Employees</option>
          </select>
        </div>
        <p className="mt-2 text-[11px] text-[#6B7A90]">Search Employee</p>
        <div className="relative mt-1 w-72">
          <div className="flex items-center gap-2 rounded-full border border-[#CFD7E3] bg-white py-1 pl-1 pr-3">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#C9D3E6]">
              <User className="h-3.5 w-3.5 text-white" />
            </span>
            <input
              value={term}
              onChange={(e) => {
                setTerm(e.target.value);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              onBlur={() => setTimeout(() => setOpen(false), 150)}
              placeholder="Search by Emp No/ Name"
              className="flex-1 bg-transparent text-xs outline-none placeholder:text-[#9AA5B5]"
            />
            <Search className="h-3.5 w-3.5 text-[#6B7A90]" />
          </div>
          {open && (
            <div className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded border border-[#E4E7EC] bg-white py-1 shadow-lg">
              {employees === undefined ? (
                <p className="px-3 py-2 text-xs text-[#6B7A90]">Loading...</p>
              ) : matches.length === 0 ? (
                <p className="px-3 py-2 text-xs text-[#6B7A90]">
                  No employees found
                </p>
              ) : (
                matches.map((e) => (
                  <button
                    key={e._id}
                    type="button"
                    onMouseDown={() => {
                      onSelect(e);
                      setTerm("");
                      setOpen(false);
                    }}
                    className="block w-full px-3 py-1.5 text-left text-xs hover:bg-[#EEF2FF]"
                  >
                    {empName(e)}
                    {empNo(e) && (
                      <span className="text-[#6B7A90]"> [{empNo(e)}]</span>
                    )}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>
      <div className="hidden pr-16 md:block">
        <Illustration />
      </div>
    </div>
  );
}

export type FormField = {
  key: string;
  label: string;
  type?: "text" | "number" | "date" | "month" | "employee";
  options?: string[];
  required?: boolean;
};

/** Inline add/edit form used by the record-list screens. Values are strings (numbers parsed by caller). */
export function InlineForm({
  fields,
  employees,
  initial = {},
  submitLabel = "Save",
  onSubmit,
  onCancel,
}: {
  fields: FormField[];
  employees?: Employee[];
  initial?: Record<string, string>;
  submitLabel?: string;
  onSubmit: (v: Record<string, string>) => unknown;
  onCancel: () => void;
}) {
  const [v, setV] = useState<Record<string, string>>(initial);
  const ok = fields.every((f) => !f.required || (v[f.key] ?? "").trim());
  const cls = "rounded border border-[#CFD7E3] px-2 py-1";
  return (
    <div className="flex flex-wrap items-end gap-2 rounded border border-[#E4E7EC] bg-white p-3 text-xs">
      {fields.map((f) => {
        const val = v[f.key] ?? "";
        const set = (x: string) => setV({ ...v, [f.key]: x });
        return (
          <label key={f.key} className="flex flex-col gap-1">
            {f.label}
            {f.type === "employee" || f.options ? (
              <select value={val} onChange={(e) => set(e.target.value)} className={cls}>
                <option value="">Select</option>
                {f.type === "employee"
                  ? (employees ?? []).map((e) => (
                      <option key={e._id} value={e._id}>
                        {empName(e)}
                        {empNo(e) ? ` [${empNo(e)}]` : ""}
                      </option>
                    ))
                  : f.options?.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
              </select>
            ) : (
              <input
                type={f.type ?? "text"}
                value={val}
                onChange={(e) => set(e.target.value)}
                className={cls}
              />
            )}
          </label>
        );
      })}
      <PrimaryButton disabled={!ok} onClick={() => onSubmit(v)}>
        {submitLabel}
      </PrimaryButton>
      <PrimaryButton outline onClick={onCancel}>
        Cancel
      </PrimaryButton>
    </div>
  );
}
