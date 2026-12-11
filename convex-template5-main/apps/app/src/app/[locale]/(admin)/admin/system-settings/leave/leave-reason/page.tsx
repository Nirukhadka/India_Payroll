"use client";

import { useState } from "react";
import { SCHEME, useLeaveTypes } from "../../_parity/leave";
import {
  EmptyRows,
  InlineFilter,
  SettingsScreen,
  btnOutline,
  btnPrimary,
  card,
  field,
  td,
  th,
  useRecords,
} from "../../_parity/ui";

type Reason = { type: string; scheme: string; reason: string };

export default function LeaveReasonPage() {
  const types = useLeaveTypes() ?? [];
  const {
    rows = [],
    save,
    remove,
  } = useRecords<Reason>("settings.leave.leave-reason");
  const [draft, setDraft] = useState<Reason | null>(null);
  const [typeF, setTypeF] = useState("All");
  const shown = rows.filter((r) => typeF === "All" || r.data.type === typeF);
  return (
    <SettingsScreen
      title="Leave Reason"
      help={
        <>
          The <b>Leave Reason</b> page allows you to configure various reasons
          in the application. You can add the leave reason for multiple leave
          types and leave schemes. Click <b>+ Add Leave Reason</b> to add a new
          leave reason.
        </>
      }
    >
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <InlineFilter label="Leave Scheme" options={[SCHEME]} />
          <InlineFilter
            label="Leave Type"
            options={types.map((t) => t.name)}
            value={typeF}
            onChange={setTypeF}
          />
        </div>
        <button
          type="button"
          className={btnOutline}
          onClick={() =>
            setDraft({ type: types[0]?.name ?? "", scheme: SCHEME, reason: "" })
          }
        >
          + Add Leave Reason
        </button>
      </div>
      {draft && (
        <div className={`${card} flex flex-wrap items-end gap-3 p-4 text-xs`}>
          <select
            value={draft.type}
            onChange={(e) => setDraft({ ...draft, type: e.target.value })}
            className={field}
          >
            {types.map((t) => (
              <option key={t.key}>{t.name}</option>
            ))}
          </select>
          <input
            value={draft.reason}
            onChange={(e) => setDraft({ ...draft, reason: e.target.value })}
            placeholder="Reason"
            className={`${field} w-72`}
          />
          <button
            type="button"
            className={btnPrimary}
            disabled={!draft.reason.trim()}
            onClick={async () => {
              await save(draft);
              setDraft(null);
            }}
          >
            Add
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
      <div className={card}>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {["#", "Leave Type", "Leave Scheme", "Reason", ""].map((c) => (
                <th key={c} className={th}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF0F4]">
            {shown.map((r, i) => (
              <tr key={r._id}>
                <td className={td}>{i + 1}</td>
                <td className={td}>{r.data.type}</td>
                <td className={td}>{r.data.scheme}</td>
                <td className={td}>{r.data.reason}</td>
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
          </tbody>
        </table>
        {shown.length === 0 && <EmptyRows title="No Rows To Show" />}
        <div className="border-t border-[#E4E7EC] px-3 py-2 text-[11px] text-[#6B7A90]">
          Total Items: {shown.length}
        </div>
      </div>
    </SettingsScreen>
  );
}
