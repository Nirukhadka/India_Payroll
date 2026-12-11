"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import ExcelJS from "exceljs";
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { EmployeeHeader } from "../../employee-header";

const IMPORTER_TYPES = [
  "Add Employee Importer",
  "Basic Employee Information",
  "Employee Bank Details",
  "Employee PF/ESI Details",
] as const;

const IMPORTER_SCHEMAS: Record<
  string,
  Array<{ field: string; key: string; required: boolean; sample: string }>
> = {
  "Add Employee Importer": [
    { field: "Employee Number", key: "employeeId", required: true, sample: "EMP-501" },
    { field: "First Name", key: "firstName", required: true, sample: "Aarav" },
    { field: "Last Name", key: "lastName", required: true, sample: "Sharma" },
    { field: "Email", key: "email", required: false, sample: "aarav@company.com" },
    { field: "Department", key: "department", required: false, sample: "Engineering" },
    { field: "Designation", key: "designation", required: false, sample: "Software Engineer" },
    { field: "Phone", key: "phone", required: false, sample: "9876543210" },
  ],
  "Basic Employee Information": [
    { field: "Employee Number", key: "employeeId", required: true, sample: "EMP-501" },
    { field: "First Name", key: "firstName", required: false, sample: "Aarav" },
    { field: "Last Name", key: "lastName", required: false, sample: "Sharma" },
    { field: "Email", key: "email", required: false, sample: "aarav@company.com" },
    { field: "Department", key: "department", required: false, sample: "Engineering" },
    { field: "Designation", key: "designation", required: false, sample: "Senior Engineer" },
  ],
  "Employee Bank Details": [
    { field: "Employee Number", key: "employeeId", required: true, sample: "EMP-501" },
    { field: "Bank Account Number", key: "bankAccountNumber", required: true, sample: "123456789012" },
    { field: "IFSC Code", key: "ifscCode", required: true, sample: "HDFC0001234" },
    { field: "Bank Name", key: "bankName", required: false, sample: "HDFC Bank" },
    { field: "Account Holder Name", key: "bankAccountHolderName", required: false, sample: "Aarav Sharma" },
  ],
  "Employee PF/ESI Details": [
    { field: "Employee Number", key: "employeeId", required: true, sample: "EMP-501" },
    { field: "UAN", key: "uan", required: false, sample: "100123456789" },
    { field: "PF Number", key: "pfNumber", required: false, sample: "MH/BAN/12345/678" },
    { field: "ESIC Number", key: "esicNumber", required: false, sample: "31001234560000101" },
  ],
};

export default function ExcelImportPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const jobs = useQuery(
    api.excelImports.listImportJobs,
    workspaceId ? { workspaceId } : "skip",
  );
  const commitImport = useMutation(api.excelImports.commitExcelImport);
  const deleteJob = useMutation(api.excelImports.deleteImportJob);

  const [historyFilter, setHistoryFilter] = useState("All");
  const [logModalJob, setLogModalJob] = useState<any | null>(null);

  // Wizard state
  const [showWizard, setShowWizard] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [importerType, setImporterType] = useState<string>(
    "Add Employee Importer",
  );
  const [showFieldInfo, setShowFieldInfo] = useState(false);
  const [fileName, setFileName] = useState("");
  const [fileHash, setFileHash] = useState("");
  const [parsedRows, setParsedRows] = useState<any[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [committing, setCommitting] = useState(false);
  const [importResult, setImportResult] = useState<any | null>(null);

  const handleDownloadTemplate = async () => {
    const schema = IMPORTER_SCHEMAS[importerType] ?? [];
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Template");
    ws.addRow(schema.map((s) => s.field));
    ws.addRow(schema.map((s) => s.sample));
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${importerType.replace(/\s+/g, "_")}_Template.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = async (file: File) => {
    setParseError(null);
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!["xlsx", "xls"].includes(ext)) {
      setParseError("Only XLS and XLSX files are accepted.");
      return;
    }

    try {
      const buffer = await file.arrayBuffer();
      const hashBuf = await crypto.subtle.digest("SHA-256", buffer);
      const hashHex = Array.from(new Uint8Array(hashBuf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");

      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(buffer);
      const ws = wb.worksheets[0];
      if (!ws || ws.rowCount < 2) {
        setParseError("Spreadsheet must contain a header row and at least one data row.");
        return;
      }

      const headerRow = ws.getRow(1);
      const headers: string[] = [];
      headerRow.eachCell((cell, colNumber) => {
        headers[colNumber] = String(cell.value ?? "").trim();
      });

      const schema = IMPORTER_SCHEMAS[importerType] ?? [];
      const colToKey = new Map<number, string>();
      headers.forEach((h, idx) => {
        const match = schema.find(
          (s) =>
            s.field.toLowerCase() === h.toLowerCase() ||
            s.key.toLowerCase() === h.toLowerCase(),
        );
        if (match) colToKey.set(idx, match.key);
      });

      const rows: any[] = [];
      for (let r = 2; r <= ws.rowCount; r++) {
        const row = ws.getRow(r);
        const obj: any = { rowNumber: r, employeeId: "" };
        let hasValue = false;
        colToKey.forEach((key, colIdx) => {
          const val = String(row.getCell(colIdx).value ?? "").trim();
          if (val) hasValue = true;
          obj[key] = val;
        });
        if (hasValue) rows.push(obj);
      }

      if (rows.length === 0) {
        setParseError("No data rows found in spreadsheet.");
        return;
      }

      setFileName(file.name);
      setFileHash(hashHex);
      setParsedRows(rows);
      setStep(2);
    } catch (err: any) {
      setParseError(err?.message ?? "Failed to parse Excel file.");
    }
  };

  const handleCommit = async () => {
    if (!workspaceId || parsedRows.length === 0) return;
    setCommitting(true);
    setParseError(null);
    try {
      const res = await commitImport({
        workspaceId,
        importerType,
        fileName,
        fileHash,
        rows: parsedRows,
      });
      setImportResult(res);
      setStep(3);
      toast.success(`Import ${res.status}: ${res.successRows}/${res.totalRows} rows succeeded.`);
    } catch (err: any) {
      setParseError(err?.message ?? "Import failed.");
      toast.error(err?.message ?? "Import failed.");
    } finally {
      setCommitting(false);
    }
  };

  const handleDownloadErrorReport = (job: any) => {
    if (!job.errorRowsJson) return;
    const errors = JSON.parse(job.errorRowsJson) as Array<{
      rowNumber: number;
      employeeId: string;
      error: string;
    }>;
    const csv = [
      "Row Number,Employee Number,Error",
      ...errors.map(
        (e) => `${e.rowNumber},"${e.employeeId}","${e.error.replace(/"/g, '""')}"`,
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${job.fileName}_errors.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredJobs = (jobs ?? []).filter(
    (j: any) => historyFilter === "All" || j.importerType === historyFilter,
  );

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <EmployeeHeader currentCategory="admin" currentPageTitle="Excel Import" />

      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        {!showWizard ? (
          <>
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-600">
                  Importer Type:
                </label>
                <select
                  value={historyFilter}
                  onChange={(e) => setHistoryFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
                >
                  <option value="All">All</option>
                  {IMPORTER_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowWizard(true);
                  setStep(1);
                  setParsedRows([]);
                  setParseError(null);
                  setImportResult(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#3E5ECA] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#324EB0]"
              >
                <Upload className="h-3.5 w-3.5" /> Import From Excel
              </button>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">File</th>
                    <th className="px-4 py-2.5 font-semibold">Type</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                    <th className="px-4 py-2.5 font-semibold">Import Log</th>
                    <th className="px-4 py-2.5 font-semibold text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {jobs === undefined ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center">
                        <Loader2 className="h-5 w-5 animate-spin text-blue-600 mx-auto" />
                      </td>
                    </tr>
                  ) : filteredJobs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="p-8 text-center text-slate-400"
                      >
                        No Excel import history found. Click Import From Excel
                        to start.
                      </td>
                    </tr>
                  ) : (
                    filteredJobs.map((job: any) => (
                      <tr key={job._id} className="hover:bg-slate-50/50">
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-800">
                            {job.fileName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Imported on{" "}
                            {new Date(job.createdAt).toLocaleString()} by{" "}
                            {job.uploadedByName} ({job.successRows}/
                            {job.totalRows} rows)
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {job.importerType}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                              job.status === "COMPLETED"
                                ? "bg-emerald-50 text-emerald-700"
                                : job.status === "PARTIAL"
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-red-50 text-red-700"
                            }`}
                          >
                            {job.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => setLogModalJob(job)}
                            className="text-[#3E5ECA] hover:underline font-medium mr-3"
                          >
                            View
                          </button>
                          {job.errorRowsJson && (
                            <button
                              type="button"
                              onClick={() => handleDownloadErrorReport(job)}
                              className="text-red-600 hover:underline font-medium"
                            >
                              Error CSV
                            </button>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              workspaceId &&
                              deleteJob({ workspaceId, jobId: job._id })
                            }
                            className="text-slate-400 hover:text-red-600 p-1"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <FileSpreadsheet className="h-5 w-5 text-[#3E5ECA]" />
                <h3 className="text-sm font-semibold text-slate-800">
                  Excel Importer — Step {step} of 3
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowWizard(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>

            {parseError && (
              <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                {parseError}
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Importer Type
                  </label>
                  <select
                    value={importerType}
                    onChange={(e) => setImporterType(e.target.value)}
                    className="w-full max-w-md rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white"
                  >
                    {IMPORTER_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-[#3E5ECA] hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5" /> Download a sample file.
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFieldInfo(!showFieldInfo)}
                    className="text-xs font-medium text-slate-600 hover:underline"
                  >
                    {showFieldInfo ? "Hide Field Info" : "Show Field Info"}
                  </button>
                </div>

                {showFieldInfo && (
                  <table className="w-full text-left text-xs border border-slate-200 rounded-lg overflow-hidden">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2">Field</th>
                        <th className="px-3 py-2">Sample Data</th>
                        <th className="px-3 py-2">Required</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(IMPORTER_SCHEMAS[importerType] ?? []).map((f) => (
                        <tr key={f.key}>
                          <td className="px-3 py-1.5 font-medium">{f.field}</td>
                          <td className="px-3 py-1.5 text-slate-500">
                            {f.sample}
                          </td>
                          <td className="px-3 py-1.5">
                            {f.required ? "Yes" : "No"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Upload File (XLS, XLSX)
                  </label>
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(f);
                    }}
                    className="text-xs text-slate-600"
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="text-xs text-slate-600">
                  Previewing <strong>{parsedRows.length}</strong> parsed rows
                  from <strong>{fileName}</strong> ({importerType}):
                </div>
                <div className="max-h-64 overflow-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2">Row</th>
                        <th className="px-3 py-2">Employee Number</th>
                        <th className="px-3 py-2">Name / Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parsedRows.slice(0, 20).map((r) => (
                        <tr key={r.rowNumber}>
                          <td className="px-3 py-1.5">{r.rowNumber}</td>
                          <td className="px-3 py-1.5 font-medium">
                            {r.employeeId || "(missing)"}
                          </td>
                          <td className="px-3 py-1.5 text-slate-600">
                            {[r.firstName, r.lastName, r.bankAccountNumber, r.uan]
                              .filter(Boolean)
                              .join(" · ") || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={committing}
                    onClick={handleCommit}
                    className="rounded-lg bg-[#3E5ECA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#324EB0] disabled:opacity-50"
                  >
                    {committing ? "Importing..." : "Confirm & Import"}
                  </button>
                </div>
              </div>
            )}

            {step === 3 && importResult && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-emerald-700 text-sm font-semibold">
                  <CheckCircle2 className="h-5 w-5" /> Import{" "}
                  {importResult.status}
                </div>
                <div className="text-xs text-slate-600 space-y-1">
                  <div>Total Rows: {importResult.totalRows}</div>
                  <div>Successful Rows: {importResult.successRows}</div>
                  <div>Failed Rows: {importResult.failedRows}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowWizard(false)}
                  className="rounded-lg bg-[#3E5ECA] px-4 py-1.5 text-xs font-semibold text-white"
                >
                  Back to Upload History
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {logModalJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Import Log — {logModalJob.fileName}
              </h3>
              <button
                type="button"
                onClick={() => setLogModalJob(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <pre className="rounded-md bg-slate-50 border border-slate-200 p-3 text-xs font-mono text-slate-700 whitespace-pre-wrap max-h-64 overflow-y-auto">
                {logModalJob.importLog}
              </pre>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setLogModalJob(null)}
                  className="rounded-lg bg-[#3E5ECA] px-4 py-1.5 text-xs font-semibold text-white"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
