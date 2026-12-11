"use client";

// Shared bits for the greytHR-style System Settings screens.

import type { ReactNode } from "react";

export const inputCls =
  "h-8 w-56 rounded border border-[#CBD5E0] bg-white px-2 text-xs outline-none focus:border-[#3B5BDB]";

/** Table with greytHR's light header row and a "No records to view" empty state. */
export function SimpleTable({
  columns,
  rows,
  children,
  empty = "No records to view",
  footer,
}: {
  columns: string[];
  rows: number;
  children?: ReactNode;
  empty?: string;
  footer?: ReactNode;
}) {
  return (
    <div className="rounded border border-[#E4E7EC] bg-white">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="bg-[#E9EDF5] text-slate-700">
            {columns.map((c) => (
              <th
                key={c}
                className="border-r border-white px-3 py-2.5 font-medium"
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EEF0F4]">{children}</tbody>
      </table>
      {rows === 0 && (
        <div className="py-16 text-center text-xs text-slate-500">{empty}</div>
      )}
      {footer && (
        <div className="border-t border-[#E4E7EC] px-3 py-2 text-[11px] text-slate-500">
          {footer}
        </div>
      )}
    </div>
  );
}

/** Label-left form row. */
export function FieldRow({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-4 text-xs">
      <span className="w-56 shrink-0 text-slate-600">
        {label}
        {required && <span className="text-red-500">*</span>}
        {" :"}
      </span>
      {children}
    </div>
  );
}

/** Logo upload block used by Service Provider and Multi Company Info. */
export function LogoUpload({
  file,
  onFile,
}: {
  file: File | null;
  onFile: (f: File | null) => void;
}) {
  return (
    <div className="flex items-start gap-4">
      <div className="flex h-[60px] w-[220px] items-center justify-center overflow-hidden rounded border border-[#E4E7EC] bg-slate-100">
        {file && (
          <img
            src={URL.createObjectURL(file)}
            alt="Logo preview"
            className="max-h-full"
          />
        )}
      </div>
      <div className="space-y-1 text-[11px] text-slate-500">
        <label className="inline-block cursor-pointer rounded border border-slate-400 bg-white px-2 py-1 text-xs text-slate-700">
          Upload Logo
          <input
            type="file"
            accept="image/gif,image/jpeg,image/png"
            className="hidden"
            onChange={(e) => onFile(e.target.files?.[0] ?? null)}
          />
        </label>
        <p>Logo dimensions to be 220 x 45 pixels (max 2MB)</p>
        <p>GIF, JPG and PNG file formats are supported.</p>
      </div>
    </div>
  );
}

/** Save button; inside a ConfigForm (from _parity/ui) it submits the form. */
export function SaveButton({
  label = "Save",
  onSave,
}: { label?: string; onSave?: () => void }) {
  return (
    <button
      type={onSave ? "button" : "submit"}
      onClick={onSave}
      className="rounded bg-[#3B5BDB] px-4 py-1.5 text-xs text-white hover:bg-[#2F4AC0]"
    >
      {label}
    </button>
  );
}
