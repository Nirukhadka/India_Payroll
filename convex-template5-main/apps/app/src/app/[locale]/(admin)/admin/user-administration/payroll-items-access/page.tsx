"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import { EmptyRows, HelpStrip, btnOutline, btnPrimary, card, thRow } from "../../_hr-kit/hr-kit";
import { useParityConfig } from "../../payroll/_components/payroll-parity-ui";
import { useAdminUsers } from "../use-admin-users";

type Access = { view: boolean; edit: boolean; override: boolean };
type ByUser = Record<string, Record<string, Access>>;
const FLAGS = ["view", "edit", "override"] as const;
const DEFAULT: Access = { view: true, edit: true, override: true };

export default function PayrollItemsAccessPage() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const users = useAdminUsers();
  const salaries = useQuery(api.salaries.getCurrentSalaries, ws ? { workspaceId: ws } : "skip");
  const cfg = useParityConfig<ByUser>("user-administration.payroll-items-access", {});
  const [user, setUser] = useState("");
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState("All");
  const [copyTo, setCopyTo] = useState("");
  const [draft, setDraft] = useState<Record<string, Access> | null>(null);

  // Pay items in use: Basic + every allowance/deduction name on current salaries.
  const items = new Map<string, string>([["Basic", "Earnings"]]);
  for (const s of salaries ?? []) {
    for (const a of s.allowances) items.set(a.name, "Earnings");
    for (const d of s.deductions) items.set(d.name, "Deductions");
  }
  const shown = [...items].filter(
    ([n, c]) => (category === "All" || c === category) && n.toLowerCase().includes(term.trim().toLowerCase()),
  );
  const access = draft ?? cfg.value[user] ?? {};
  const get = (item: string) => access[item] ?? DEFAULT;

  return (
    <>
      <HelpStrip>
        <p>
          The <b>Payroll Items Access Control</b> page enables you to set up a display and access attributes for
          various Payroll items. Depending on your user&apos;s requirement, we may need to either hide a component or
          disable the Edit and/or the override features. These configurations can be done from here.
        </p>
      </HelpStrip>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Find Pay Item"
            className="w-40 rounded border border-[#CBD5E0] bg-white px-2 py-1 outline-none"
          />
          <label className="flex items-center gap-1 rounded border border-[#CBD5E0] bg-white px-2 py-1">
            Username:
            <select
              value={user}
              onChange={(e) => {
                setUser(e.target.value);
                setDraft(null);
              }}
              className="bg-transparent font-medium outline-none"
            >
              <option value="">Select</option>
              {(users ?? []).map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-1 rounded border border-[#CBD5E0] bg-white px-2 py-1">
            Item Category:
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="bg-transparent font-medium outline-none">
              <option>All</option>
              <option>Earnings</option>
              <option>Deductions</option>
            </select>
          </label>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!user || !draft}
            onClick={async () => {
              await cfg.save({ ...cfg.value, [user]: access });
              setDraft(null);
            }}
            className={btnPrimary}
          >
            Save
          </button>
          <select
            aria-label="Copy to user"
            value={copyTo}
            onChange={(e) => setCopyTo(e.target.value)}
            className="rounded border border-[#CBD5E0] bg-white px-2 py-1 text-xs"
          >
            <option value="">Copy to...</option>
            {(users ?? [])
              .filter((u) => u._id !== user)
              .map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name}
                </option>
              ))}
          </select>
          <button
            type="button"
            disabled={!user || !copyTo}
            onClick={async () => {
              await cfg.save({ ...cfg.value, [copyTo]: access }, "Copied");
              setCopyTo("");
            }}
            className={btnOutline}
          >
            Copy To Another User
          </button>
          <button type="button" onClick={() => setTerm("")} className={btnOutline}>
            Clear Shortlist
          </button>
        </div>
      </div>

      <div className={`${card} overflow-hidden`}>
        <table className="w-full text-xs">
          <thead>
            <tr className={thRow}>
              {["Pay Item", "View", "Edit", "Override"].map((h) => (
                <th key={h} className="px-3 py-2.5 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          {user && (
            <tbody>
              {shown.map(([item]) => (
                <tr key={item} className="border-t border-[#E4E7EC] text-center">
                  <td className="px-3 py-2 text-left">{item}</td>
                  {FLAGS.map((f) => (
                    <td key={f} className="px-3 py-2">
                      <input
                        type="checkbox"
                        aria-label={`${item} ${f}`}
                        checked={get(item)[f]}
                        onChange={(e) => setDraft({ ...access, [item]: { ...get(item), [f]: e.target.checked } })}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          )}
        </table>
        {(!user || shown.length === 0) && <EmptyRows subtitle={user ? undefined : "Select a user"} />}
      </div>
    </>
  );
}
