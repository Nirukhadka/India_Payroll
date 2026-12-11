"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import { ConfirmDialog, HelpStrip, HrPage, btnOutline, btnPrimary, card, thRow } from "../../_hr-kit/hr-kit";
import {
  InlineForm,
  downloadCsv,
  fmtDate,
  useParityConfig,
  useParityRecords,
} from "../../payroll/_components/payroll-parity-ui";
import { WorkforceHeader } from "../workforce-header";

const dayName = (d: string) =>
  new Date(`${d}T00:00:00`).toLocaleDateString("en-US", { weekday: "long" });

export default function HolidayListPage() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const all = useQuery(api.leaves.getHolidays, ws ? { workspaceId: ws, year } : "skip");
  // Added holidays live in parityRecords; removed built-in/master holidays are remembered by key.
  const added = useParityRecords<{ name: string; date: string; restricted: string }>("leave.holiday-list");
  const removed = useParityConfig<string[]>("leave.holiday-list.removed", []);
  const [adding, setAdding] = useState(false);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState(false);
  const rows = [
    ...(all ?? []).map((h) => ({ key: `${h.date}|${h.name}`, name: h.name, date: h.date, type: h.type, id: undefined })),
    ...(added.rows ?? []).map((r) => ({
      key: r._id as string,
      name: r.data.name,
      date: r.data.date,
      type: r.data.restricted === "Yes" ? "restricted" : "gazetted",
      id: r._id,
    })),
  ]
    .filter((h) => h.date.startsWith(`${year}-`) && !removed.value.includes(h.key))
    .sort((a, b) => a.date.localeCompare(b.date));
  const toggle = (k: string) =>
    setSel((s) => {
      const n = new Set(s);
      if (!n.delete(k)) n.add(k);
      return n;
    });
  const deleteSelected = async () => {
    const picked = rows.filter((h) => sel.has(h.key));
    for (const h of picked) if (h.id) await added.remove(h.id);
    const builtIn = picked.filter((h) => !h.id).map((h) => h.key);
    if (builtIn.length) await removed.save([...removed.value, ...builtIn], "Deleted");
    setSel(new Set());
    setConfirm(false);
  };
  const restricted = rows.filter((h) => h.type === "restricted").length;

  const exportExcel = () =>
    downloadCsv(`Holiday_List_${year}.csv`, [
      ["#", "Occasion", "Date", "Day", "Restricted Holiday"],
      ...rows.map((h, i) => [i + 1, h.name, fmtDate(h.date), dayName(h.date), h.type === "restricted" ? "Yes" : "No"]),
    ]);

  return (
    <HrPage header={<WorkforceHeader currentCategory="admin-tools" currentPageTitle="Holiday List" />}>
      <HelpStrip
        explore={
          <>
            Explore the Holiday List page with <span className="text-sky-600">Help-Doc</span>,{" "}
            <span className="text-sky-600">How-to Videos</span> and <span className="text-sky-600">FAQs</span>.
          </>
        }
      >
        <p>
          The <b>Holiday List</b> page displays all the holidays declared for the year. You can also manage the
          Holiday calendar here. You may define the same holidays across the organization or have a different list
          across various employee categories (Location, Factory, and so on).
        </p>
      </HelpStrip>

      <div className="flex justify-end">
        <select
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          aria-label="Holiday Year"
          className="rounded border border-[#CBD5E0] bg-white px-2 py-1 text-xs"
        >
          {[thisYear + 1, thisYear, thisYear - 1].map((y) => (
            <option key={y} value={y}>
              Jan {y} - Dec {y}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-8 text-xs text-slate-700">
        <span>{rows.length - restricted} General Holidays</span>
        <span>{restricted} Restricted Holidays</span>
        <button type="button" onClick={() => setAdding(true)} className="text-[#3B5BDB] hover:underline">
          Add Holiday
        </button>
      </div>

      {adding && (
        <InlineForm
          fields={[
            { key: "name", label: "Occasion", required: true },
            { key: "date", label: "Date", type: "date", required: true },
            { key: "restricted", label: "Restricted Holiday", options: ["No", "Yes"] },
          ]}
          initial={{ restricted: "No" }}
          onCancel={() => setAdding(false)}
          onSubmit={async (v) => {
            if (await added.save({ name: v.name ?? "", date: v.date ?? "", restricted: v.restricted ?? "No" }))
              setAdding(false);
          }}
        />
      )}

      <div className="flex justify-end">
        <button type="button" onClick={exportExcel} disabled={rows.length === 0} className={btnOutline}>
          Excel Export
        </button>
      </div>

      <div className={`${card} overflow-hidden`}>
        <table className="w-full text-xs">
          <thead>
            <tr className={thRow}>
              <th className="w-8 px-3 py-2.5" />
              <th className="w-10 px-3 py-2.5 font-medium">#</th>
              <th className="px-3 py-2.5 text-left font-medium">Occasion</th>
              <th className="px-3 py-2.5 font-medium">Date</th>
              <th className="px-3 py-2.5 font-medium">Day</th>
              <th className="px-3 py-2.5 font-medium">Restricted Holiday</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((h, i) => (
              <tr key={h.key} className="border-t border-[#E4E7EC] text-center">
                <td className="px-3 py-2">
                  <input type="checkbox" aria-label={`Select ${h.name}`} checked={sel.has(h.key)} onChange={() => toggle(h.key)} />
                </td>
                <td className="px-3 py-2">{i + 1}</td>
                <td className="px-3 py-2 text-left">{h.name}</td>
                <td className="px-3 py-2">{fmtDate(h.date)}</td>
                <td className="px-3 py-2">{dayName(h.date)}</td>
                <td className="px-3 py-2">
                  <input type="checkbox" checked={h.type === "restricted"} readOnly aria-label="Restricted Holiday" />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="py-16 text-center text-slate-500">
                  {all === undefined ? "Loading..." : "No Rows To Show"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="text-[11px] italic text-slate-500">
        Note: Cut or Copy, paste data to columns from spread sheet. Drag the mouse pointer on the column header and
        click the filter icon to filter data.
      </p>
      <div className="flex justify-center gap-2">
        <button type="button" onClick={() => setAdding(true)} className={btnPrimary}>
          Add
        </button>
        <button type="button" disabled={sel.size === 0} onClick={() => setConfirm(true)} className={btnOutline}>
          Delete
        </button>
      </div>
      {confirm && (
        <ConfirmDialog
          title="Delete Holidays"
          message={`Delete ${sel.size} selected holiday(s)?`}
          confirmLabel="Delete"
          onConfirm={deleteSelected}
          onCancel={() => setConfirm(false)}
        />
      )}
    </HrPage>
  );
}
