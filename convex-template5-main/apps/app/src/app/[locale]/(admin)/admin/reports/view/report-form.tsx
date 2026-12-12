"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export type FieldKind =
  | "groupBy"
  | "employees"
  | "select"
  | "multiselect"
  | "radio"
  | "checkbox"
  | "date"
  | "month"
  | "year"
  | "text"
  | "number";

export interface ReportField {
  label: string;
  required?: boolean;
  kind: FieldKind;
  options?: string[];
  default?: string | string[] | boolean;
  error?: string;
}

export interface ReportSpec {
  id: string;
  name: string;
  category?: string;
  fields: ReportField[];
  options: ReportField[];
  notes?: string;
}

export type CategoryValue = { category: string; values: string[] };
export type FieldValue = string | string[] | boolean | CategoryValue;

/** greytHR "Category Type" dropdown (used when a spec does not list its own). */
export const CATEGORY_TYPES = [
  "Department",
  "Designation",
  "Location",
  "Division",
  "Cost Center",
  "Grade",
];

/** Category type -> employee record field holding its values. */
export const CATEGORY_FIELD: Record<string, string> = {
  Department: "department",
  Designation: "designation",
  Location: "location",
  Division: "division",
  "Cost Center": "costCenter",
  Grade: "grade",
};

/** Minimal greytHR form for reports whose spec has not been captured yet. */
export function fallbackSpec(id: string, name: string, category?: string): ReportSpec {
  return {
    id,
    name,
    category,
    fields: [
      { label: "Group By", required: true, kind: "groupBy", options: CATEGORY_TYPES },
      { label: "Employees In", required: true, kind: "employees", options: CATEGORY_TYPES },
      {
        label: "Employee Type",
        kind: "radio",
        options: ["Active Employees", "Past Employees", "Both"],
        default: "Active Employees",
      },
    ],
    options: [
      {
        label: "Report Output Type",
        kind: "select",
        options: ["PDF", "Excel (.xls)", "HTML"],
        default: "PDF",
      },
    ],
  };
}

export function initialValue(field: ReportField): FieldValue {
  switch (field.kind) {
    case "groupBy":
    case "employees":
      return { category: "", values: [] };
    case "multiselect":
      return Array.isArray(field.default) ? field.default : [];
    case "checkbox":
      if (field.options?.length) return Array.isArray(field.default) ? field.default : [];
      return field.default === true || field.default === "true";
    default:
      return typeof field.default === "string" ? field.default : "";
  }
}

export function isFilled(field: ReportField, value: FieldValue | undefined): boolean {
  if (value === undefined) return false;
  if (typeof value === "boolean") return true;
  if (typeof value === "string") return value.trim() !== "";
  if (Array.isArray(value)) return value.length > 0;
  return value.category !== "";
}

export const errorText = (field: ReportField) =>
  field.error ?? `Please Select ${field.label} field`;

const inputCls =
  "rounded border border-[#CBD5E0] bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-[#3B5BDB]";

function MultiPicker({
  placeholder,
  choices,
  selected,
  onChange,
}: {
  placeholder: string;
  choices: string[];
  selected: string[];
  onChange: (v: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  return (
    <div className="relative w-64" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`${inputCls} flex w-full items-center justify-between text-left`}
      >
        <span className={`truncate ${selected.length ? "" : "text-slate-400"}`}>
          {selected.length ? selected.join(", ") : placeholder}
        </span>
        <ChevronDown className="h-3 w-3 shrink-0 text-slate-400" />
      </button>
      {open && (
        <div className="absolute left-0 z-30 mt-1 max-h-56 w-full overflow-auto rounded border border-[#CBD5E0] bg-white py-1 shadow-lg">
          {choices.length === 0 ? (
            <div className="px-3 py-1.5 text-slate-400">No values</div>
          ) : (
            choices.map((c) => (
              <label key={c} className="flex cursor-pointer items-center gap-2 px-3 py-1 hover:bg-sky-50">
                <input
                  type="checkbox"
                  checked={selected.includes(c)}
                  onChange={() =>
                    onChange(selected.includes(c) ? selected.filter((x) => x !== c) : [...selected, c])
                  }
                />
                {c}
              </label>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function yearChoices(): string[] {
  const y = new Date().getFullYear();
  return Array.from({ length: 6 }, (_, i) => String(y - i));
}

export function FieldControl({
  field,
  value,
  onChange,
  categoryValues,
}: {
  field: ReportField;
  value: FieldValue;
  onChange: (v: FieldValue) => void;
  /** distinct employee values per category type, for "click to select values" */
  categoryValues: (category: string) => string[];
}) {
  const opts = field.options ?? [];
  switch (field.kind) {
    case "groupBy":
    case "employees": {
      const cv = value as CategoryValue;
      return (
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={`${field.label} Category Type`}
            value={cv.category}
            onChange={(e) => onChange({ category: e.target.value, values: [] })}
            className={`${inputCls} w-48`}
          >
            <option value="">Category Type</option>
            {(opts.length ? opts : CATEGORY_TYPES).map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          <MultiPicker
            placeholder="click to select values"
            choices={cv.category ? categoryValues(cv.category) : []}
            selected={cv.values}
            onChange={(values) => onChange({ ...cv, values })}
          />
        </div>
      );
    }
    case "select":
      return (
        <select
          aria-label={field.label}
          value={value as string}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputCls} w-64`}
        >
          {!field.default && <option value="">Select</option>}
          {opts.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      );
    case "multiselect":
      return (
        <MultiPicker
          placeholder="click to select values"
          choices={opts}
          selected={value as string[]}
          onChange={onChange}
        />
      );
    case "radio":
      return (
        <div className="flex flex-wrap gap-4">
          {opts.map((o) => (
            <label key={o} className="flex items-center gap-1.5">
              <input type="radio" checked={value === o} onChange={() => onChange(o)} />
              {o}
            </label>
          ))}
        </div>
      );
    case "checkbox":
      if (!opts.length) {
        return (
          <input
            type="checkbox"
            aria-label={field.label}
            checked={value === true}
            onChange={(e) => onChange(e.target.checked)}
          />
        );
      }
      return (
        <div className="flex flex-wrap gap-4">
          {opts.map((o) => {
            const sel = value as string[];
            return (
              <label key={o} className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={sel.includes(o)}
                  onChange={() => onChange(sel.includes(o) ? sel.filter((x) => x !== o) : [...sel, o])}
                />
                {o}
              </label>
            );
          })}
        </div>
      );
    case "year":
      return (
        <select
          aria-label={field.label}
          value={value as string}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputCls} w-40`}
        >
          <option value="">Select</option>
          {(opts.length ? opts : yearChoices()).map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      );
    default:
      return (
        <input
          aria-label={field.label}
          type={field.kind === "date" ? "date" : field.kind === "month" ? "month" : field.kind === "number" ? "number" : "text"}
          value={value as string}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputCls} w-64`}
        />
      );
  }
}

/** One greytHR form row: label on the left (red when required), control + error on the right. */
export function FieldRow({
  field,
  value,
  onChange,
  categoryValues,
}: {
  field: ReportField;
  value: FieldValue;
  onChange: (v: FieldValue) => void;
  categoryValues: (category: string) => string[];
}) {
  const missing = field.required && !isFilled(field, value);
  return (
    <div className="flex items-start gap-4 py-2">
      <div className={`w-48 shrink-0 pt-1.5 ${field.required ? "text-rose-600" : "text-slate-600"}`}>
        {field.label}
      </div>
      <div className="min-w-0 flex-1">
        <FieldControl field={field} value={value} onChange={onChange} categoryValues={categoryValues} />
        {missing && <p className="mt-1 text-[11px] text-rose-500">{errorText(field)}</p>}
      </div>
    </div>
  );
}
