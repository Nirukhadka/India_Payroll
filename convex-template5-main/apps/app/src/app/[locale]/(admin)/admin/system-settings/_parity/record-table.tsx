"use client";

import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useState } from "react";
import {
  Loading,
  btnOutline,
  btnPrimary,
  card,
  field,
  td,
  th,
  useRecords,
} from "./ui";

export type Col = { key: string; label: string; options?: string[] };
type Row = Record<string, string>;

/** Stored list with an inline add/edit row and per-row Edit/Delete. */
export function RecordTable({
  kind,
  cols,
  filter,
}: {
  kind: string;
  cols: Col[];
  filter?: (r: Row) => boolean;
}) {
  const { rows, save, remove } = useRecords<Row>(kind);
  const blank = () =>
    Object.fromEntries(cols.map((c) => [c.key, c.options?.[0] ?? ""]));
  const [draft, setDraft] = useState<Row>(blank);
  const [editId, setEditId] = useState<Id<"parityRecords">>();
  if (!rows) return <Loading />;
  const shown = filter ? rows.filter((r) => filter(r.data)) : rows;
  const submit = async () => {
    if (!draft[cols[0]!.key]?.trim()) return;
    await save(draft, editId);
    setDraft(blank());
    setEditId(undefined);
  };
  return (
    <div className={card}>
      <table className="w-full border-collapse">
        <thead>
          <tr>
            {cols.map((c) => (
              <th key={c.key} className={th}>
                {c.label}
              </th>
            ))}
            <th className={`${th} w-32`} />
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EEF0F4]">
          {shown.map((r) => (
            <tr key={r._id}>
              {cols.map((c) => (
                <td key={c.key} className={td}>
                  {r.data[c.key]}
                </td>
              ))}
              <td className={`${td} space-x-3 text-sky-600`}>
                <button
                  type="button"
                  onClick={() => {
                    setDraft({ ...blank(), ...r.data });
                    setEditId(r._id);
                  }}
                >
                  Edit
                </button>
                <button type="button" onClick={() => void remove(r._id)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
          <tr className="bg-[#F8FAFC]">
            {cols.map((c) => (
              <td key={c.key} className={td}>
                {c.options ? (
                  <select
                    aria-label={c.label}
                    value={draft[c.key]}
                    onChange={(e) =>
                      setDraft({ ...draft, [c.key]: e.target.value })
                    }
                    className={`${field} w-full`}
                  >
                    {c.options.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    aria-label={c.label}
                    value={draft[c.key] ?? ""}
                    onChange={(e) =>
                      setDraft({ ...draft, [c.key]: e.target.value })
                    }
                    className={`${field} w-full`}
                  />
                )}
              </td>
            ))}
            <td className={`${td} space-x-2 whitespace-nowrap`}>
              <button type="button" className={btnPrimary} onClick={submit}>
                {editId ? "Update" : "Add"}
              </button>
              {editId && (
                <button
                  type="button"
                  className={btnOutline}
                  onClick={() => {
                    setDraft(blank());
                    setEditId(undefined);
                  }}
                >
                  Cancel
                </button>
              )}
            </td>
          </tr>
        </tbody>
      </table>
      <div className="border-t border-[#E4E7EC] px-3 py-2 text-[11px] text-slate-500">
        Total Items: {shown.length}
      </div>
    </div>
  );
}
