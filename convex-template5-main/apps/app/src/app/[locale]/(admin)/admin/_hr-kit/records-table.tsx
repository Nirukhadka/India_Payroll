"use client";

import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useAction, useMutation, useQuery } from "convex/react";
import { type ReactNode, useState } from "react";
import {
  DataTable,
  type FormField,
  InlineForm,
  empName,
  useParityRecords,
} from "../payroll/_components/payroll-parity-ui";
import { ConfirmDialog, btnOutline } from "./hr-kit";

type Row = Record<string, string>;

/**
 * Add/Edit/Delete table over one parityRecords kind (optionally scoped to one employee).
 * `title` renders it as a greytHR section card with an "Add" link instead of a button.
 */
export function RecordsTable({
  kind,
  fields,
  employeeId,
  title,
  addLabel = "Add",
  minHeight = 80,
  extra,
}: {
  kind: string;
  fields: FormField[];
  employeeId?: string;
  title?: string;
  addLabel?: string;
  minHeight?: number;
  extra?: (r: Row) => ReactNode;
}) {
  const { ws, rows, save, remove } = useParityRecords<Row>(kind);
  const needsEmp = fields.some((f) => f.type === "employee");
  const employees = useQuery(api.employees.list, ws && needsEmp ? { workspaceId: ws } : "skip");
  const show = (f: FormField, v?: string) =>
    f.type === "employee" ? empName(employees?.find((e) => e._id === v)) : v;
  const mine = (rows ?? []).filter((r) => !employeeId || r.employeeId === employeeId);
  const [editing, setEditing] = useState<"new" | Id<"parityRecords"> | null>(null);
  const [deleting, setDeleting] = useState<Id<"parityRecords"> | null>(null);
  const current = mine.find((r) => r._id === editing);

  const add = (
    <button
      type="button"
      onClick={() => setEditing("new")}
      className={title ? "text-xs text-[#3B5BDB] hover:underline" : btnOutline}
    >
      {addLabel}
    </button>
  );
  const body = (
    <>
      {editing && (
        <InlineForm
          key={editing}
          fields={fields}
          employees={employees}
          initial={current?.data}
          onCancel={() => setEditing(null)}
          onSubmit={async (v) => {
            if (await save(v, { id: current?._id, employeeId })) setEditing(null);
          }}
        />
      )}
      {(mine.length > 0 || !title) && (
        <DataTable columns={[...fields.map((f) => f.label), ""]} total={mine.length} minHeight={minHeight}>
          {mine.map((r) => (
            <tr key={r._id}>
              {fields.map((f) => (
                <td key={f.key} className="px-3 py-2">
                  {show(f, r.data[f.key])}
                </td>
              ))}
              <td className="space-x-2 whitespace-nowrap px-3 py-2 text-right">
                {extra?.(r.data)}
                <button type="button" className="text-[#3B5BDB] hover:underline" onClick={() => setEditing(r._id)}>
                  Edit
                </button>
                <button type="button" className="text-red-600 hover:underline" onClick={() => setDeleting(r._id)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </DataTable>
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete"
          message="Are you sure you want to delete this record?"
          confirmLabel="Delete"
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            remove(deleting);
            setDeleting(null);
          }}
        />
      )}
    </>
  );

  if (!title)
    return (
      <div className="space-y-2">
        <div className="flex justify-end">{add}</div>
        {body}
      </div>
    );
  return (
    <div className="rounded border border-[#E4E7EC] bg-white">
      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-[13px] text-[#394657]">{title}</span>
        {add}
      </div>
      {(editing || mine.length > 0) && <div className="space-y-2 border-t border-[#EEF0F4] p-3">{body}</div>}
    </div>
  );
}

/** Upload one file through Convex storage (files.ts) and return its files id. */
export function useUploadFile() {
  const genUrl = useMutation(api.files.generateUploadUrl);
  const saveFile = useAction(api.files.saveValidatedFile);
  return async (ws: Id<"workspaces">, file: File, policy = false) => {
    const url = await genUrl({ workspaceId: ws });
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": file.type }, body: file });
    const { storageId } = (await res.json()) as { storageId: Id<"_storage"> };
    return saveFile({
      workspaceId: ws,
      storageId,
      name: file.name,
      size: file.size,
      contentType: file.type,
      isWorkspacePolicy: policy,
    });
  };
}

/** Accepted upload types (mirrors files.ts ALLOWED_CONTENT_TYPES). */
export const UPLOAD_ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.xlsx,.docx";
