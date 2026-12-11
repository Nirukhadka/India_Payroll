"use client";

import { useState } from "react";
import { useRecords } from "../_parity/ui";
import { SimpleTable, inputCls } from "../_ui";

export type Field = {
  key: string;
  label: string;
  options?: string[];
  type?: "number" | "date";
};
export type Row = Record<string, string>;

/** Stored rows of one kind with an inline add row and delete per row. */
export function RecordsTable({
  kind,
  fields,
  fixed = {},
  filter = () => true,
  sort,
  footer,
}: {
  kind: string;
  fields: Field[];
  fixed?: Row;
  filter?: (r: Row) => boolean;
  sort?: (a: Row, b: Row) => number;
  footer?: (count: number) => string;
}) {
  const { rows, save, remove } = useRecords<Row>(kind);
  const [draft, setDraft] = useState<Row>({});
  const shown = (rows ?? []).filter((r) => filter(r.data));
  if (sort) shown.sort((a, b) => sort(a.data, b.data));
  const add = async () => {
    if (!fields.some((f) => draft[f.key])) return;
    await save({ ...draft, ...fixed });
    setDraft({});
  };
  return (
    <SimpleTable
      columns={[...fields.map((f) => f.label), "Actions"]}
      rows={shown.length + 1}
      footer={footer?.(shown.length)}
    >
      {shown.map((r) => (
        <tr key={r._id}>
          {fields.map((f) => (
            <td key={f.key} className="px-3 py-2">
              {r.data[f.key]}
            </td>
          ))}
          <td className="px-3 py-2">
            <button
              type="button"
              onClick={() => remove(r._id)}
              className="text-red-600 hover:underline"
            >
              Delete
            </button>
          </td>
        </tr>
      ))}
      <tr>
        {fields.map((f) => (
          <td key={f.key} className="px-3 py-2">
            {f.options ? (
              <select
                aria-label={f.label}
                value={draft[f.key] ?? ""}
                onChange={(e) =>
                  setDraft({ ...draft, [f.key]: e.target.value })
                }
                className={`${inputCls} w-full`}
              >
                <option value="">Select</option>
                {f.options.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ) : (
              <input
                aria-label={f.label}
                type={f.type ?? "text"}
                value={draft[f.key] ?? ""}
                onChange={(e) =>
                  setDraft({ ...draft, [f.key]: e.target.value })
                }
                className={`${inputCls} w-full`}
              />
            )}
          </td>
        ))}
        <td className="px-3 py-2">
          <button
            type="button"
            onClick={add}
            className="rounded bg-[#3B5BDB] px-3 py-1 text-xs text-white hover:bg-[#2F4AC0]"
          >
            Add
          </button>
        </td>
      </tr>
    </SimpleTable>
  );
}
