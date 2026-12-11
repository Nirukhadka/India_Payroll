"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import { ConfirmDialog, btnOutline, card, thRow } from "../_hr-kit/hr-kit";
import { empName, empNo } from "../payroll/_components/payroll-parity-ui";

export function useWorkspaceEmployees() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  return useQuery(api.employees.list, ws ? { workspaceId: ws } : "skip");
}

/** Backroom action button: asks for confirmation, then does nothing (UI only). */
export function UiOnlyAction({ label, disabled }: { label: string; disabled?: boolean }) {
  const [state, setState] = useState<"idle" | "confirm" | "done">("idle");
  return (
    <>
      <button type="button" disabled={disabled} onClick={() => setState("confirm")} className={btnOutline}>
        {label}
      </button>
      {state === "done" && <span className="text-[11px] text-slate-500">No changes were made.</span>}
      {state === "confirm" && (
        <ConfirmDialog
          title={label}
          message={`${label} is not available in IndiaPay yet. Nothing will be changed.`}
          confirmLabel="OK"
          onConfirm={() => setState("done")}
          onCancel={() => setState("idle")}
        />
      )}
    </>
  );
}

/** "# / Employee No / Name" checkbox table used by the IT utilities. */
export function EmployeeCheckTable({
  status,
  selected,
  onToggle,
}: {
  status: "active" | "inactive" | "all";
  selected: Set<string>;
  onToggle: (id: string) => void;
}) {
  const employees = useWorkspaceEmployees();
  const rows = (employees ?? []).filter((e) => status === "all" || e.status === status);
  return (
    <div className={`${card} max-h-[520px] overflow-auto`}>
      <table className="w-full text-xs">
        <thead className="sticky top-0">
          <tr className={thRow}>
            <th className="w-10 px-3 py-2.5" />
            <th className="w-12 px-3 py-2.5 text-left font-medium">#</th>
            <th className="px-3 py-2.5 font-medium">Employee No</th>
            <th className="px-3 py-2.5 font-medium">Name</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e, i) => (
            <tr key={e._id} className="border-t border-[#E4E7EC]">
              <td className="px-3 py-1.5">
                <input
                  type="checkbox"
                  aria-label={`Select ${empName(e)}`}
                  checked={selected.has(e._id)}
                  onChange={() => onToggle(e._id)}
                />
              </td>
              <td className="px-3 py-1.5">{i + 1}.</td>
              <td className="px-3 py-1.5 text-center">{empNo(e)}</td>
              <td className="px-3 py-1.5 text-center">{empName(e)}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={4} className="py-16 text-center text-slate-500">
                {employees === undefined ? "Loading..." : "No Rows To Show"}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function useToggleSet() {
  const [set, setSet] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setSet((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  return [set, toggle] as const;
}
