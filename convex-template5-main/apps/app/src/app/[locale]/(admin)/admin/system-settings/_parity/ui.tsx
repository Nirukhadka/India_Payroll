"use client";

import {
  type TaxRegime,
  calculateAnnualTds,
} from "@v1/backend/convex/statutoryTds";
import { ChevronRight } from "lucide-react";
import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { HelpStrip, btnOutline, btnPrimary } from "../../_hr-kit/hr-kit";

export { btnOutline, btnPrimary, card, EmptyRows } from "../../_hr-kit/hr-kit";

export const field =
  "h-8 rounded border border-[#CFD7E3] bg-white px-2 text-xs text-slate-800 outline-none focus:border-[#3B5BDB]";
export const th =
  "whitespace-nowrap border-r border-white bg-[#E8ECF3] px-3 py-2.5 text-left text-xs font-medium text-[#394657]";
export const td = "px-3 py-2 text-xs";

/** Breadcrumb + greytHR help strip + content, inside the System Settings layout. */
export function SettingsScreen({
  title,
  help,
  children,
}: {
  title: string;
  help: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-4 text-[13px] text-[#394657]">
      <div className="flex items-center gap-1 text-xs text-slate-500">
        <Link href="/admin" className="hover:text-[#3B5BDB]">
          Home
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span>System Settings</span>
        <ChevronRight className="h-3 w-3" />
        <span className="font-semibold text-slate-800">{title}</span>
      </div>
      <HelpStrip
        explore={
          <>
            Explore greytHR by <span className="text-sky-600">Help-Doc</span>,
            watching <span className="text-sky-600">How-to Videos</span> and{" "}
            <span className="text-sky-600">FAQ</span>.
          </>
        }
      >
        <p>{help}</p>
      </HelpStrip>
      {children}
    </div>
  );
}

/** Save button; inside a ConfigForm it submits the form. */
export function LocalSave({
  label = "Save",
  onSave,
}: { label?: string; onSave?: () => void }) {
  return (
    <button
      type={onSave ? "button" : "submit"}
      className={btnPrimary}
      onClick={onSave}
    >
      {label}
    </button>
  );
}

function useWs() {
  const { current, workspaces } = useWorkspace();
  return current ?? workspaces[0]?._id;
}

const isObj = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);

/** Workspace setting stored via parity.getConfig/setConfig (falls back to defaults). */
export function useConfig<T>(key: string, defaults: T) {
  const ws = useWs();
  const stored = useQuery(
    api.parity.getConfig,
    ws ? { workspaceId: ws, key } : "skip",
  );
  const setConfig = useMutation(api.parity.setConfig);
  const [draft, setDraft] = useState<T | null>(null);
  const loaded = (
    isObj(defaults) && isObj(stored)
      ? { ...defaults, ...stored }
      : stored ?? defaults
  ) as T;
  const value = draft ?? loaded;
  const save = async (v: T = value) => {
    await setConfig({ workspaceId: ws, key, value: v });
    setDraft(null);
    toast.success("Saved");
  };
  return { value, set: setDraft, save, loading: stored === undefined };
}

/** Rows stored via parity.listRecords/saveRecord/deleteRecord. */
export function useRecords<T>(kind: string) {
  const ws = useWs();
  const rows = useQuery(
    api.parity.listRecords,
    ws ? { workspaceId: ws, kind } : "skip",
  ) as { _id: Id<"parityRecords">; data: T }[] | undefined;
  const saveRecord = useMutation(api.parity.saveRecord);
  const deleteRecord = useMutation(api.parity.deleteRecord);
  return {
    rows,
    save: async (data: T, id?: Id<"parityRecords">) => {
      await saveRecord({ workspaceId: ws, id, kind, data });
      toast.success("Saved");
    },
    remove: async (id: Id<"parityRecords">) => {
      if (!window.confirm("Delete this record?")) return;
      await deleteRecord({ workspaceId: ws, id });
      toast.success("Deleted");
    },
  };
}

type FormEl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
const fieldKey = (e: FormEl, i: number) =>
  e.name || e.getAttribute("aria-label") || `f${i}`;

/**
 * Form of uncontrolled inputs saved as one config value: each input is keyed by
 * name, aria-label or position; a submit button (LocalSave/SaveButton) saves it.
 */
export function ConfigForm({
  configKey,
  className,
  children,
}: {
  configKey: string;
  className?: string;
  children: ReactNode;
}) {
  const { value, save } = useConfig<Record<string, unknown> | null>(
    configKey,
    null,
  );
  const ref = useRef<HTMLFormElement>(null);
  const fields = () =>
    Array.from(ref.current?.elements ?? []).filter(
      (e): e is FormEl => "value" in e && (e as FormEl).type !== "submit",
    ) as FormEl[];
  useEffect(() => {
    if (!value) return;
    fields().forEach((e, i) => {
      const v = value[fieldKey(e, i)];
      if (v === undefined) return;
      if (e instanceof HTMLInputElement && e.type === "checkbox")
        e.checked = Boolean(v);
      else if (e instanceof HTMLInputElement && e.type === "radio")
        e.checked = e.value === v;
      else e.value = String(v);
    });
  }, [value]);
  return (
    <form
      ref={ref}
      className={className}
      onSubmit={(ev) => {
        ev.preventDefault();
        const out: Record<string, unknown> = { ...value };
        fields().forEach((e, i) => {
          const k = fieldKey(e, i);
          if (e instanceof HTMLInputElement && e.type === "checkbox")
            out[k] = e.checked;
          else if (e instanceof HTMLInputElement && e.type === "radio") {
            if (e.checked) out[k] = e.value;
          } else out[k] = e.value;
        });
        void save(out);
      }}
    >
      {children}
    </form>
  );
}

export function Check({
  label,
  defaultChecked,
}: {
  label: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-xs">
      <input
        type="checkbox"
        defaultChecked={defaultChecked}
        className="h-3.5 w-3.5 accent-[#3B5BDB]"
      />
      {label}
    </label>
  );
}

/** Indian financial years (current first), e.g. 2026 for FY 2026-27. */
export function financialYears(d = new Date()): number[] {
  const fy = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return [fy, fy - 1, fy - 2];
}

export const inr = (n: number) => n.toLocaleString("en-IN");

const HUGE = 1_000_000_000;
const run = (
  taxRegime: TaxRegime,
  declarations?: Parameters<typeof calculateAnnualTds>[0]["declarations"],
) =>
  calculateAnnualTds({
    currentMonthlyGross: HUGE / 12,
    remainingPayrollMonths: 12,
    taxRegime,
    declarations,
  });

/** Tax slabs configured in the payroll TDS engine (statutoryTds.ts). */
export function taxSlabs(regime: TaxRegime) {
  const r = run(regime);
  let from = 0;
  const rows = r.slabBreakdown.map((s, i, all) => {
    const last = i === all.length - 1;
    const row = {
      min: from === 0 ? 0 : from + 1,
      max: last ? null : from + s.taxableAmountInSlab,
      rate: s.rate * 100,
    };
    from += s.taxableAmountInSlab;
    return row;
  });
  const cessRate = Math.round(
    (r.cess / (r.netTaxAfterRebate + r.surcharge)) * 100,
  );
  return { rows, standardDeduction: r.standardDeduction, cessRate };
}

/** Chapter VI-A / Sec 24 caps applied by the TDS engine (old regime). */
export function sectionLimits() {
  const base = run("old").totalExemptionsAndDeductions;
  const cap = (
    k: "section80C" | "section80D" | "section80CCD1B" | "homeLoanInterestSec24",
  ) => run("old", { [k]: HUGE }).totalExemptionsAndDeductions - base;
  return [
    { section: "80C", limit: cap("section80C") },
    { section: "80CCD1(B)", limit: cap("section80CCD1B") },
    { section: "80D", limit: cap("section80D") },
    { section: "24(b)", limit: cap("homeLoanInterestSec24") },
  ];
}

/** "Label: All ▾" filter used across greytHR list screens. */
export function InlineFilter({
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
    <label className="inline-flex items-center gap-1 rounded border border-[#CFD7E3] bg-white px-2 py-1 text-xs text-[#6B7A90]">
      {label}:
      <select
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        className="cursor-pointer bg-transparent font-medium text-[#394657] outline-none"
      >
        {["All", ...options].map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}

/** greytHR event/task list: filters + add form, teal header, stored rows and pager. */
export function TaskTable({
  kind,
  filters,
  addLabel,
  columns,
  empty,
}: {
  kind: string;
  filters: ReactNode;
  addLabel: string;
  columns: string[];
  empty: string;
}) {
  const { rows, save, remove } = useRecords<Record<string, string>>(kind);
  const [draft, setDraft] = useState<Record<string, string> | null>(null);
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">{filters}</div>
        <button
          type="button"
          className={btnPrimary}
          onClick={() => setDraft({})}
        >
          {addLabel}
        </button>
      </div>
      {draft && (
        <div className="flex flex-wrap items-end gap-2 rounded border border-[#E4E7EC] bg-white p-3">
          {columns.map((c) => (
            <input
              key={c}
              placeholder={c}
              aria-label={c}
              value={draft[c] ?? ""}
              onChange={(e) => setDraft({ ...draft, [c]: e.target.value })}
              className={`${field} w-40`}
            />
          ))}
          <button
            type="button"
            className={btnPrimary}
            disabled={!draft[columns[0] ?? ""]?.trim()}
            onClick={async () => {
              await save(draft);
              setDraft(null);
            }}
          >
            Save
          </button>
          <button
            type="button"
            className={btnOutline}
            onClick={() => setDraft(null)}
          >
            Cancel
          </button>
        </div>
      )}
      <div className="rounded border border-[#E4E7EC] bg-white">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-[#8EC8E0] text-xs text-[#1F2D3D]">
              {[...columns, ""].map((c) => (
                <th key={c} className="px-3 py-2 text-left font-medium">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF0F4]">
            {rows?.map((r) => (
              <tr key={r._id}>
                {columns.map((c) => (
                  <td key={c} className={td}>
                    {r.data[c]}
                  </td>
                ))}
                <td className={`${td} text-right`}>
                  <button
                    type="button"
                    className="text-red-600 hover:underline"
                    onClick={() => remove(r._id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {rows?.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length + 1}
                  className="px-3 py-2.5 text-xs"
                >
                  {empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex justify-end gap-1 text-[11px] text-[#9AA5B5]">
        {["First", "«", "»", "Last"].map((p) => (
          <span
            key={p}
            className="rounded border border-[#E4E7EC] bg-white px-2 py-0.5"
          >
            {p}
          </span>
        ))}
      </div>
    </>
  );
}

/** "+ Add" button with a name/description form; rows render as cards with Delete. */
export function AddedCards({
  kind,
  addLabel,
}: { kind: string; addLabel: string }) {
  const { rows, save, remove } = useRecords<{
    name: string;
    description: string;
  }>(kind);
  const [draft, setDraft] = useState<{
    name: string;
    description: string;
  } | null>(null);
  return (
    <>
      <div className="flex justify-end">
        <button
          type="button"
          className={btnOutline}
          onClick={() => setDraft({ name: "", description: "" })}
        >
          {addLabel}
        </button>
      </div>
      {draft && (
        <div className="flex flex-wrap items-end gap-2 rounded border border-[#E4E7EC] bg-white p-3">
          <input
            placeholder="Name"
            aria-label="Name"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            className={`${field} w-56`}
          />
          <input
            placeholder="Description"
            aria-label="Description"
            value={draft.description}
            onChange={(e) =>
              setDraft({ ...draft, description: e.target.value })
            }
            className={`${field} w-80`}
          />
          <button
            type="button"
            className={btnPrimary}
            disabled={!draft.name.trim()}
            onClick={async () => {
              await save(draft);
              setDraft(null);
            }}
          >
            Save
          </button>
          <button
            type="button"
            className={btnOutline}
            onClick={() => setDraft(null)}
          >
            Cancel
          </button>
        </div>
      )}
      {rows?.map((r) => (
        <div
          key={r._id}
          className="flex items-start justify-between rounded border border-[#E4E7EC] bg-white px-4 py-3"
        >
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#1F2D3D]">
              {r.data.name}
            </p>
            <p className="text-xs">{r.data.description}</p>
          </div>
          <button
            type="button"
            className="text-xs text-red-600 hover:underline"
            onClick={() => remove(r._id)}
          >
            Delete
          </button>
        </div>
      ))}
    </>
  );
}

/** Two greytHR sub-tabs (e.g. "Leave Types" / "Leave Types Gallery"). */
export function SubTabs({
  tabs,
  active,
  onChange,
}: {
  tabs: string[];
  active: string;
  onChange: (t: string) => void;
}) {
  return (
    <div className="flex gap-4 border-b border-[#E4E7EC] text-xs">
      {tabs.map((t) => (
        <button
          key={t}
          type="button"
          onClick={() => onChange(t)}
          className={`-mb-px border-b-2 px-1 pb-2 ${active === t ? "border-[#3B5BDB] font-semibold text-[#1F2D3D]" : "border-transparent text-[#6B7A90]"}`}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

export function Loading() {
  return <p className="py-10 text-center text-xs text-[#6B7A90]">Loading...</p>;
}

/** Help Desk ticket categories accepted by helpdesk.createTicket. */
export const HELPDESK_CATEGORIES = [
  "Payroll",
  "Leaves",
  "Attendance",
  "Benefits",
  "General",
];
