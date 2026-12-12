"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import ExcelJS from "exceljs";
import { FileText } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ReportsHeader } from "../../reports-header";
import { REPORTS_REGISTRY } from "../../reports-registry";
import {
  CATEGORY_FIELD,
  type CategoryValue,
  type FieldValue,
  FieldRow,
  type ReportField,
  type ReportSpec,
  fallbackSpec,
  initialValue,
  isFilled,
} from "../report-form";
import specsJson from "../specs.json";

const SPECS = specsJson as unknown as Record<string, ReportSpec>;

type Row = Record<string, unknown>;
type Emp = Record<string, unknown> & { _id: string; status?: string };

const titleCase = (k: string) =>
  k
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/^./, (c) => c.toUpperCase());

const cell = (v: unknown) =>
  v === null || v === undefined || v === ""
    ? "-"
    : typeof v === "number"
      ? v.toLocaleString("en-IN")
      : String(v);

const empCode = (e: Emp) =>
  (e.employeeIdNumber as string | undefined) ?? e._id.slice(-6).toUpperCase();

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  toast.success(`Downloaded ${filename}`);
}

/** Minimal multi-page text PDF (same approach as the dedicated report pages). */
function buildPdf(lines: string[]): Blob {
  const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const perPage = 50;
  const pages: string[][] = [];
  for (let i = 0; i < lines.length; i += perPage) pages.push(lines.slice(i, i + perPage));
  if (pages.length === 0) pages.push([""]);
  const objects: string[] = [];
  const fontId = 3 + pages.length * 2;
  const kids = pages.map((_, i) => `${3 + i * 2} 0 R`).join(" ");
  objects.push("1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj");
  objects.push(`2 0 obj << /Type /Pages /Kids [${kids}] /Count ${pages.length} >> endobj`);
  pages.forEach((pl, i) => {
    const pageId = 3 + i * 2;
    const stream = `BT /F1 8 Tf 30 800 Td 14 TL ${pl.map((l, j) => `${j === 0 ? "" : "T* "}(${esc(l)}) Tj`).join(" ")} ET`;
    objects.push(
      `${pageId} 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 842 842] /Contents ${pageId + 1} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >> endobj`,
    );
    objects.push(`${pageId + 1} 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`);
  });
  objects.push(`${fontId} 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj`);
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += `${obj}\n`;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
  return new Blob([pdf], { type: "application/pdf" });
}

export default function ReportViewPage() {
  const { reportId } = useParams<{ reportId: string }>();
  const router = useRouter();
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;

  const report = useMemo(
    () => REPORTS_REGISTRY.flatMap((c) => c.reports).find((r) => r.id === reportId),
    [reportId],
  );
  const spec: ReportSpec = useMemo(
    () =>
      SPECS[reportId] ?? fallbackSpec(reportId, report?.name ?? titleCase(reportId), report?.category),
    [reportId, report],
  );

  const allFields = [...spec.fields, ...spec.options];
  const [values, setValues] = useState<Record<string, FieldValue>>(() =>
    Object.fromEntries(allFields.map((f) => [f.label, initialValue(f)])),
  );
  const [helpOpen, setHelpOpen] = useState(true);
  const [showOptions, setShowOptions] = useState(false);
  const [submitted, setSubmitted] = useState<Record<string, FieldValue> | null>(null);

  const requiredOk = spec.fields.every((f) => !f.required || isFilled(f, values[f.label]));

  const employees = useQuery(api.employees.list, workspaceId ? { workspaceId } : "skip") as
    | Emp[]
    | undefined;
  const categoryValues = (category: string) => {
    const key = CATEGORY_FIELD[category];
    if (!key || !employees) return [];
    return [...new Set(employees.map((e) => e[key]).filter((v): v is string => typeof v === "string" && v !== ""))].sort();
  };

  // Map the submitted form onto the real report query's arguments.
  const queryArgs = useMemo(() => {
    if (!submitted || !workspaceId) return null;
    const byKind = (pred: (f: ReportField) => boolean) => allFields.filter(pred).map((f) => submitted[f.label]);
    const month = byKind((f) => f.kind === "month").find((v) => typeof v === "string" && v) as string | undefined;
    const dates = allFields.filter((f) => f.kind === "date");
    const dateFor = (re: RegExp, idx: number) => {
      const f = dates.find((d) => re.test(d.label)) ?? dates[idx];
      const v = f ? submitted[f.label] : undefined;
      return typeof v === "string" && v ? v : undefined;
    };
    const fyField = allFields.find((f) => /financial year/i.test(f.label));
    const fy = fyField ? submitted[fyField.label] : undefined;
    const empIn = allFields.find((f) => f.kind === "employees");
    const cv = empIn ? (submitted[empIn.label] as CategoryValue) : undefined;
    return {
      workspaceId,
      reportId,
      periodMonth: month,
      fromDate: dateFor(/from|start/i, 0),
      toDate: dateFor(/to\b|end/i, 1),
      financialYear: typeof fy === "string" && fy ? fy : undefined,
      department: cv?.category === "Department" && cv.values.length === 1 ? cv.values[0] : undefined,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitted, workspaceId, reportId]);

  const rawRows = useQuery(api.reports.generateReportData, queryArgs ?? "skip") as Row[] | undefined;

  // Apply Employees In / Employee Type filters and Group By on the real rows.
  const output = useMemo(() => {
    if (!rawRows || !submitted) return undefined;
    const empByCode = new Map((employees ?? []).map((e) => [empCode(e), e]));
    let rows = rawRows;
    const typeField = allFields.find((f) => /employee type/i.test(f.label));
    const type = typeField ? String(submitted[typeField.label] ?? "") : "";
    const empIn = allFields.find((f) => f.kind === "employees");
    const cv = empIn ? (submitted[empIn.label] as CategoryValue) : undefined;
    const groupField = allFields.find((f) => f.kind === "groupBy");
    const gv = groupField ? (submitted[groupField.label] as CategoryValue) : undefined;
    const empOf = (r: Row) => empByCode.get(String(r.employeeCode ?? ""));

    if (/past/i.test(type) || /active/i.test(type)) {
      const want = /past/i.test(type) ? "inactive" : "active";
      rows = rows.filter((r) => {
        const e = empOf(r);
        return !e || e.status === want;
      });
    }
    if (cv?.values.length && CATEGORY_FIELD[cv.category]) {
      const key = CATEGORY_FIELD[cv.category] as string;
      rows = rows.filter((r) => {
        const e = empOf(r);
        return !e || cv.values.includes(String(e[key] ?? ""));
      });
    }
    // Convex returns keys alphabetically; lead with the identifying columns.
    const lead = ["slNo", "employeeCode", "employeeName", "beneficiaryName"];
    const keys = Object.keys(rows[0] ?? rawRows[0] ?? {});
    const columns = [...lead.filter((k) => keys.includes(k)), ...keys.filter((k) => !lead.includes(k))];
    const groupKey = gv?.category ? CATEGORY_FIELD[gv.category] : undefined;
    if (!groupKey) return { columns, groups: [{ name: "", rows }] };
    const groups = new Map<string, Row[]>();
    for (const r of rows) {
      const name = String(empOf(r)?.[groupKey] ?? "Not Assigned");
      if (gv?.values.length && !gv.values.includes(name)) continue;
      groups.set(name, [...(groups.get(name) ?? []), r]);
    }
    return {
      columns,
      groups: [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([name, rs]) => ({ name, rows: rs })),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawRows, employees, submitted]);

  const rowCount = output?.groups.reduce((n, g) => n + g.rows.length, 0) ?? 0;
  const groupLabel = (() => {
    const g = allFields.find((f) => f.kind === "groupBy");
    return g ? (submitted?.[g.label] as CategoryValue | undefined)?.category : undefined;
  })();

  const handleGenerate = () => {
    const missing = spec.fields.find((f) => f.required && !isFilled(f, values[f.label]));
    if (missing) return toast.error(missing.error ?? `Please Select ${missing.label} field`);
    setSubmitted({ ...values });
  };

  const handlePdf = () => {
    if (!output) return;
    const lines = [spec.name, `Created on: ${new Date().toLocaleString("en-IN")}`, ""];
    lines.push(output.columns.map(titleCase).join(" | "));
    for (const g of output.groups) {
      if (g.name) lines.push(`${groupLabel}: ${g.name}`);
      for (const r of g.rows) lines.push(output.columns.map((c) => cell(r[c])).join(" | "));
    }
    download(buildPdf(lines), `${spec.name}.pdf`);
  };

  const handleExcel = async () => {
    if (!output) return;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(spec.name.slice(0, 31).replace(/[\\/?*[\]:]/g, "-"));
    ws.addRow([spec.name]);
    ws.addRow(output.columns.map(titleCase));
    for (const g of output.groups) {
      if (g.name) ws.addRow([`${groupLabel}: ${g.name}`]);
      for (const r of g.rows) ws.addRow(output.columns.map((c) => (r[c] ?? "") as string | number));
    }
    const buf = await wb.xlsx.writeBuffer();
    download(
      new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
      `${spec.name}.xlsx`,
    );
  };

  const setField = (label: string) => (v: FieldValue) => setValues((prev) => ({ ...prev, [label]: v }));

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F5F6F8] text-xs text-slate-800">
      <ReportsHeader currentPageTitle="Reports Gallery" />
      <div className="w-full space-y-4 px-6 py-4 pb-16">
        {helpOpen ? (
          <div className="relative rounded border border-[#D6E4F0] bg-[#F0F7FC] px-4 py-3 text-slate-700">
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              className="absolute right-4 top-3 font-medium text-[#3B5BDB] hover:underline"
            >
              Hide Help
            </button>
            <p className="pr-20">
              This page helps you to create reports as per your requirements. Use the given form to customize your
              reports.
            </p>
          </div>
        ) : (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="font-medium text-[#3B5BDB] hover:underline"
            >
              Show Help
            </button>
          </div>
        )}

        <div className="rounded-sm border border-[#E4E7EC] bg-white">
          <div className="flex items-center gap-2 border-b border-[#E4E7EC] px-5 py-3">
            <FileText className="h-4 w-4 text-[#0F72A5]" />
            <h1 className="text-sm font-semibold text-slate-800">{spec.name}</h1>
          </div>

          <div className="px-5 py-3">
            {spec.fields.map((f) => (
              <FieldRow
                key={f.label}
                field={f}
                value={values[f.label] ?? initialValue(f)}
                onChange={setField(f.label)}
                categoryValues={categoryValues}
              />
            ))}
            {showOptions && spec.options.length > 0 && (
              <div className="mt-2 border-t border-dashed border-[#E4E7EC] pt-2">
                {spec.options.map((f) => (
                  <FieldRow
                    key={f.label}
                    field={f}
                    value={values[f.label] ?? initialValue(f)}
                    onChange={setField(f.label)}
                    categoryValues={categoryValues}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-2 border-t border-[#E4E7EC] bg-[#F5F6F8] py-3">
            <button
              type="button"
              disabled={!requiredOk}
              onClick={handleGenerate}
              className="rounded bg-[#3B5BDB] px-5 py-1.5 font-medium text-white hover:bg-[#3451c7] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Generate
            </button>
            <button
              type="button"
              onClick={() => setShowOptions((v) => !v)}
              className="rounded border border-[#CBD5E0] bg-white px-4 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              Options
            </button>
            <button
              type="button"
              onClick={() => router.push("/admin/reports")}
              className="rounded border border-[#CBD5E0] bg-white px-4 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </div>

        {submitted && (
          <div className="space-y-3 rounded-sm border border-[#E4E7EC] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-800">{spec.name}</h2>
              {output && rowCount > 0 && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handlePdf}
                    className="rounded border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50"
                  >
                    Download PDF (.pdf)
                  </button>
                  <button
                    type="button"
                    onClick={handleExcel}
                    className="rounded border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50"
                  >
                    Download Excel (.xlsx)
                  </button>
                </div>
              )}
            </div>
            {!output ? (
              <div className="py-6 text-center text-slate-500">Generating report...</div>
            ) : rowCount === 0 ? (
              <div className="py-6 text-center text-slate-500">No records to view</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-300">
                  <thead>
                    <tr className="bg-slate-100">
                      {output.columns.map((c) => (
                        <th key={c} className="whitespace-nowrap border border-slate-300 px-3 py-1.5 text-left">
                          {titleCase(c)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {output.groups.map((g) => [
                      g.name ? (
                        <tr key={`g-${g.name}`} className="bg-slate-50 font-semibold">
                          <td colSpan={output.columns.length} className="border border-slate-300 px-3 py-1.5">
                            {groupLabel}: {g.name}
                          </td>
                        </tr>
                      ) : null,
                      ...g.rows.map((r, i) => (
                        <tr key={`${g.name}-${String(r.employeeCode ?? "")}-${i}`}>
                          {output.columns.map((c) => (
                            <td
                              key={c}
                              className={`whitespace-nowrap border border-slate-300 px-3 py-1.5 ${typeof r[c] === "number" ? "text-right" : ""}`}
                            >
                              {cell(r[c])}
                            </td>
                          ))}
                        </tr>
                      )),
                    ])}
                  </tbody>
                </table>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-2 text-[11px] text-slate-500">
              <span>Created on: {new Date().toLocaleString("en-IN")}</span>
              <Link href="/admin/reports" className="text-[#3B5BDB] hover:underline">
                Back to Reports Gallery
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
