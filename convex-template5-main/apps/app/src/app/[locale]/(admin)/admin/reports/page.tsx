"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Download,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Files,
  Filter,
  HelpCircle,
  Inbox,
  Loader2,
  Printer,
  Search,
  Settings,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ReportsHeader } from "./reports-header";
import {
  type ReportCategoryDefinition,
  type ReportItemDefinition,
  REPORTS_REGISTRY,
} from "./reports-registry";
import {
  REPORT_PARAMETER_SCHEMAS,
  type ReportParameterSchema,
} from "./report-parameter-schemas";

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Delhi",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Karnataka",
  "Kerala",
  "Maharashtra",
  "Rajasthan",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "West Bengal",
];

export default function ReportsGalleryPage() {
  const { current, workspaces } = useWorkspace();
  const effectiveWorkspaceId = current ?? workspaces[0]?._id;

  const [activeTab, setActiveTab] = useState<"all" | "favorites">("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStates, setSelectedStates] = useState<string[]>([
    "Karnataka",
  ]);
  const [draftStates, setDraftStates] = useState<string[]>([]);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(true);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  // Selected report execution modal
  const [selectedReport, setSelectedReport] =
    useState<ReportItemDefinition | null>(null);
  const [reportPeriodMonth, setReportPeriodMonth] = useState(() =>
    new Date().toISOString().slice(0, 7),
  );
  const [reportDepartment, setReportDepartment] = useState("All");
  const [exportFormat, setExportFormat] = useState<"PDF" | "XLSX" | "CSV">(
    "XLSX",
  );
  const [isExporting, setIsExporting] = useState(false);

  // Dynamic parameters dictionary for selected report
  const [dynamicParamValues, setDynamicParamValues] = useState<
    Record<string, string>
  >({});

  // Help collapse state persistence
  useEffect(() => {
    const saved = localStorage.getItem("indiapay_reports_gallery_help_open");
    if (saved !== null) {
      setIsHelpOpen(saved === "true");
    }
    const states = localStorage.getItem("indiapay_reports_states");
    if (states) setSelectedStates(JSON.parse(states) as string[]);
  }, []);

  const handleToggleHelp = () => {
    setIsHelpOpen((prev) => {
      const next = !prev;
      localStorage.setItem("indiapay_reports_gallery_help_open", String(next));
      return next;
    });
  };

  // Convex Queries and Mutations (Exact functions in reports.ts)
  const favorites = useQuery(
    api.reports.listUserFavorites,
    effectiveWorkspaceId ? { workspaceId: effectiveWorkspaceId } : "skip",
  );
  const toggleFavoriteMutation = useMutation(api.reports.toggleFavorite);
  const recordExecutionMutation = useMutation(
    api.reports.recordReportExecution,
  );

  // Set of favorited report IDs for fast lookup
  const favoriteIds = new Set<string>(favorites || []);

  const handleToggleFavorite = async (
    e: React.MouseEvent,
    reportId: string,
  ) => {
    e.stopPropagation();
    if (!effectiveWorkspaceId) return;

    try {
      const res = await toggleFavoriteMutation({
        workspaceId: effectiveWorkspaceId,
        reportId,
      });
      setActionSuccessMsg(
        res.isFavorite
          ? "Report added to your Favorites!"
          : "Report removed from your Favorites.",
      );
      setTimeout(() => setActionSuccessMsg(null), 3000);
    } catch (err: unknown) {
      console.error("Failed to toggle report favorite:", err);
    }
  };

  // Fetch real report preview data when report modal is opened
  const reportPreviewData = useQuery(
    api.reports.generateReportData,
    effectiveWorkspaceId && selectedReport
      ? {
          workspaceId: effectiveWorkspaceId,
          reportId: selectedReport.id,
          periodMonth: dynamicParamValues.payrollMonth || reportPeriodMonth,
          department: reportDepartment,
          statutoryState: selectedStates[0] ?? "All",
          fromDate: dynamicParamValues.fromDate,
          toDate: dynamicParamValues.toDate,
          financialYear: dynamicParamValues.financialYear,
        }
      : "skip",
  );

  // Reset dynamic parameter values when selected report changes
  useEffect(() => {
    if (selectedReport) {
      const schema = REPORT_PARAMETER_SCHEMAS[selectedReport.id];
      if (schema) {
        const initialVals: Record<string, string> = {};
        for (const f of schema.fields) {
          initialVals[f.name] = f.defaultValue || "";
        }
        setDynamicParamValues(initialVals);
      } else {
        setDynamicParamValues({});
      }
    }
  }, [selectedReport]);

  const handleParamChange = (fieldName: string, value: string) => {
    setDynamicParamValues((prev) => ({
      ...prev,
      [fieldName]: value,
    }));
  };

  const handleSaveOptions = () => {
    if (selectedReport) {
      localStorage.setItem(
        `indiapay_report_options_${selectedReport.id}`,
        JSON.stringify(dynamicParamValues),
      );
      setActionSuccessMsg("Report parameter options saved as default!");
      setTimeout(() => setActionSuccessMsg(null), 3000);
    }
  };

  const handleResetOptions = () => {
    if (selectedReport) {
      localStorage.removeItem(`indiapay_report_options_${selectedReport.id}`);
      const schema = REPORT_PARAMETER_SCHEMAS[selectedReport.id];
      if (schema) {
        const initialVals: Record<string, string> = {};
        for (const f of schema.fields) {
          initialVals[f.name] = f.defaultValue || "";
        }
        setDynamicParamValues(initialVals);
      }
      setActionSuccessMsg("Report parameter options reset to default.");
      setTimeout(() => setActionSuccessMsg(null), 3000);
    }
  };

  // Filter Categories & Reports (state-specific categories follow the
  // "Organize reports as per company location" selection, like greytHR)
  const STATE_SPECIFIC = ["Karnataka", "Tamil Nadu", "Maharashtra"];
  const filteredCategories: ReportCategoryDefinition[] = REPORTS_REGISTRY.map(
    (cat) => {
      let repList = cat.reports;

      const catState = STATE_SPECIFIC.find((s) => cat.category.includes(s));
      if (catState && !selectedStates.includes(catState)) {
        repList = [];
      }

      if (activeTab === "favorites") {
        repList = repList.filter((r) => favoriteIds.has(r.id));
      }

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        repList = repList.filter(
          (r) =>
            r.name.toLowerCase().includes(q) ||
            cat.category.toLowerCase().includes(q),
        );
      }

      return { ...cat, reports: repList };
    },
  ).filter((cat) => cat.reports.length > 0);

  // greytHR masonry: each card goes into the currently shortest of 3 columns
  const columns = ["left", "middle", "right"].map((id) => ({
    id,
    cats: [] as ReportCategoryDefinition[],
    height: 0,
  }));
  for (const cat of filteredCategories) {
    const col = columns.reduce((a, b) => (b.height < a.height ? b : a));
    col.cats.push(cat);
    col.height += 3 + cat.reports.length;
  }

  // Export handler generating actual CSV / XLSX data
  const handleExecuteExport = async () => {
    if (!selectedReport || !reportPreviewData || reportPreviewData.length === 0)
      return;
    setIsExporting(true);

    try {
      const rows = reportPreviewData as Record<string, string | number>[];
      const headers = Object.keys(rows[0] || {});

      if (exportFormat === "CSV" || exportFormat === "XLSX") {
        const csvRows = [
          headers.join(","),
          ...rows.map((row) =>
            headers
              .map((h) => {
                const val = String(row[h] ?? "");
                return `"${val.replace(/"/g, '""')}"`;
              })
              .join(","),
          ),
        ];

        const csvContent = csvRows.join("\n");
        const mimeType =
          exportFormat === "CSV"
            ? "text/csv;charset=utf-8;"
            : "application/vnd.ms-excel";
        const extension = exportFormat === "CSV" ? "csv" : "xls";
        const blob = new Blob([csvContent], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute(
          "download",
          `${selectedReport.id}_${reportPeriodMonth}.${extension}`,
        );
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else if (exportFormat === "PDF") {
        window.print();
      }

      // Record run execution persistently in Convex
      if (effectiveWorkspaceId) {
        await recordExecutionMutation({
          workspaceId: effectiveWorkspaceId,
          reportId: selectedReport.id,
          reportName: selectedReport.name,
          category: selectedReport.category,
          parameters: JSON.stringify({
            periodMonth: reportPeriodMonth,
            department: reportDepartment,
            ...dynamicParamValues,
          }),
          format: exportFormat,
          rowCount: rows.length,
          fileSizeKb: Math.max(
            1,
            Math.round(JSON.stringify(rows).length / 1024),
          ),
        });
      }

      setActionSuccessMsg(
        `Export completed! ${rows.length} rows written to ${exportFormat}.`,
      );
      setTimeout(() => setActionSuccessMsg(null), 4000);
    } catch (err: unknown) {
      console.error("Export generation error:", err);
      setActionSuccessMsg("Export failed. Please check network logs.");
      setTimeout(() => setActionSuccessMsg(null), 4000);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F5F6F8] text-slate-800">
      {/* Top Header matching greytHR */}
      <ReportsHeader
        currentPageTitle="Reports Gallery"
        onHelpToggle={handleToggleHelp}
        isHelpOpen={isHelpOpen}
      />

      <div className="w-full px-6 py-4 space-y-4 pb-16">
        {isHelpOpen ? (
          <div className="relative rounded border border-[#D6E4F0] bg-[#F0F7FC] px-4 py-3 text-xs text-slate-700">
            <button
              type="button"
              onClick={handleToggleHelp}
              className="absolute right-4 top-3 text-xs font-medium text-[#3B5BDB] hover:underline"
            >
              Hide Help
            </button>
            <div className="space-y-1.5 pr-20 leading-relaxed">
              <p>
                The <span className="font-semibold">Reports Gallery</span> page
                helps you to view and generate reports under various categories.
                You can download the reports in PDF, XLS, or Doc formats. All
                the reports are completely customizable.
              </p>
              <p>
                The page also lets you mark the report as a favorite you
                frequently generate. The{" "}
                <span className="font-semibold">Favorites</span> option saves
                you time by giving you access to your favorite reports
                separately.
              </p>
              <p>
                Explore the Reports Gallery page with{" "}
                <span className="text-sky-600">Help-Doc</span> and{" "}
                <span className="text-sky-600">FAQs</span>.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleToggleHelp}
              className="text-xs font-medium text-[#3B5BDB] hover:underline"
            >
              Show Help
            </button>
          </div>
        )}

        {actionSuccessMsg && (
          <div className="flex items-center gap-2 rounded border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{actionSuccessMsg}</span>
          </div>
        )}

        {/* Toolbar: search (left) | All Reports / Favorites (centre) | state chip + gear (right) */}
        <div className="grid grid-cols-1 items-center gap-3 pt-2 md:grid-cols-3">
          <input
            type="text"
            placeholder="search"
            aria-label="Search reports"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded border border-[#CBD5E0] bg-white px-2.5 py-1.5 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-[#3B5BDB] md:w-56"
          />

          {/* greytHR highlights the option you can switch to */}
          <div className="flex justify-center">
            {(
              [
                ["all", "All Reports"],
                ["favorites", "Favorites"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`flex items-center gap-1 border px-3 py-1.5 text-xs first:rounded-l last:rounded-r ${
                  activeTab === key
                    ? "border-[#CBD5E0] bg-white text-slate-600"
                    : "border-[#3B5BDB] bg-[#3B5BDB] text-white"
                }`}
              >
                {key === "favorites" && (
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                )}
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setDraftStates(selectedStates);
                setIsLocationModalOpen(true);
              }}
              className="flex w-40 items-center justify-between rounded border border-[#CBD5E0] bg-white px-2.5 py-1.5 text-xs text-slate-700"
              title={selectedStates.join(", ")}
            >
              <span className="truncate">
                {selectedStates.length ? `${selectedStates[0]} ...` : "Select"}
              </span>
              <Settings className="h-3.5 w-3.5 text-slate-400" />
            </button>
          </div>
        </div>

        {filteredCategories.length === 0 ? (
          <div className="rounded border border-[#E4E7EC] bg-white p-12 text-center">
            <Inbox className="mx-auto mb-2 h-8 w-8 text-slate-300" />
            <p className="text-xs text-slate-500">
              {activeTab === "favorites"
                ? "No favorite reports. Click the star next to a report to add it to Favorites."
                : "No records to view"}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
            {columns.map((col) => (
              <div key={col.id} className="flex flex-col gap-5">
                {col.cats.map((catGroup) => (
                  <div
                    key={catGroup.category}
                    className="overflow-hidden rounded-sm border border-[#B9D4E6] bg-white"
                  >
                    <div className="flex items-center gap-2 bg-[#0F72A5] px-3 py-2 text-white">
                      <Files className="h-4 w-4 shrink-0" />
                      <h3 className="truncate text-[13px] font-semibold">
                        {catGroup.category}
                      </h3>
                    </div>
                    <ul className="py-1.5">
                      {catGroup.reports.map((report) => {
                        const isFav = favoriteIds.has(report.id);
                        return (
                          <li key={report.id} className="px-3 py-1 text-[13px]">
                            <button
                              type="button"
                              onClick={() => setSelectedReport(report)}
                              className="text-left text-slate-800 hover:text-[#0F72A5] hover:underline"
                            >
                              {report.name}
                            </button>
                            <button
                              type="button"
                              onClick={(e) =>
                                handleToggleFavorite(e, report.id)
                              }
                              className="ml-1 inline-flex align-[-2px] text-slate-400 hover:text-amber-500"
                              title={
                                isFav ? "Remove Favorite" : "Add to Favorites"
                              }
                              aria-label={
                                isFav
                                  ? `Remove ${report.name} from Favorites`
                                  : `Add ${report.name} to Favorites`
                              }
                            >
                              <Star
                                className={`h-3.5 w-3.5 ${isFav ? "fill-amber-400 text-amber-400" : ""}`}
                              />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {/* Organize reports as per company location */}
        {isLocationModalOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 pt-32">
            <div className="w-full max-w-md rounded bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-[#E4E7EC] px-4 py-3">
                <h3 className="text-base font-semibold text-slate-700">
                  Organize reports as per company location
                </h3>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setIsLocationModalOpen(false)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-4 px-4 py-4 text-xs text-slate-600">
                <p>
                  Choose location(s) based on where your organization is
                  established. As per the location(s) you choose, the relevant
                  statutory reports are sorted out and displayed.
                </p>
                <div className="flex items-start gap-3">
                  <span className="w-14 pt-1.5 text-right">States</span>
                  <div className="flex flex-1 flex-wrap gap-1.5 rounded border border-[#CBD5E0] p-1.5">
                    {INDIAN_STATES.map((st) => {
                      const on = draftStates.includes(st);
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            setDraftStates((prev) =>
                              on ? prev.filter((x) => x !== st) : [...prev, st],
                            )
                          }
                          className={`rounded border px-1.5 py-0.5 ${
                            on
                              ? "border-slate-400 bg-slate-100 text-slate-800"
                              : "border-transparent text-slate-400 hover:text-slate-700"
                          }`}
                        >
                          {on && "× "}
                          {st}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="flex justify-center border-t border-[#E4E7EC] bg-[#F5F6F8] py-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStates(draftStates);
                    localStorage.setItem(
                      "indiapay_reports_states",
                      JSON.stringify(draftStates),
                    );
                    setIsLocationModalOpen(false);
                  }}
                  className="rounded bg-[#3B5BDB] px-5 py-1.5 text-xs font-medium text-white hover:bg-[#3451c7]"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Report Execution & Preview Modal */}
        {selectedReport && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-2xs">
            <div className="w-full max-w-4xl rounded-xl bg-white shadow-2xl border border-slate-200 flex flex-col max-h-[90vh] overflow-hidden">
              {/* Modal Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-[#F8FAFC]">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="font-bold text-slate-900 text-base">
                      {selectedReport.name}
                    </h3>
                    <span className="text-xs text-sky-700 font-semibold bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                      {selectedReport.category}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedReport.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedReport(null)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Report-Specific Parameter Form */}
              <div className="px-6 py-4 border-b border-slate-200 bg-white space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                    Report Parameters & Filters
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSaveOptions}
                      className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 underline cursor-pointer"
                    >
                      Save Options
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={handleResetOptions}
                      className="text-[11px] font-semibold text-slate-500 hover:text-slate-700 underline cursor-pointer"
                    >
                      Reset Options
                    </button>
                  </div>
                </div>

                {/* Dynamic Fields Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {REPORT_PARAMETER_SCHEMAS[selectedReport.id]?.fields.map(
                    (field) => (
                      <div key={field.name} className="flex flex-col gap-1">
                        <label className="text-slate-600 font-semibold text-[11px]">
                          {field.label}
                          {field.required && (
                            <span className="text-rose-500 ml-0.5">*</span>
                          )}
                        </label>
                        {field.type === "select" ? (
                          <select
                            value={
                              dynamicParamValues[field.name] ||
                              field.defaultValue ||
                              ""
                            }
                            onChange={(e) =>
                              handleParamChange(field.name, e.target.value)
                            }
                            className="rounded border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 outline-none focus:border-sky-500"
                          >
                            {field.options?.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type={field.type === "date" ? "date" : "text"}
                            value={
                              dynamicParamValues[field.name] ??
                              field.defaultValue ??
                              ""
                            }
                            onChange={(e) =>
                              handleParamChange(field.name, e.target.value)
                            }
                            className="rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-sky-500"
                          />
                        )}
                      </div>
                    ),
                  )}

                  {/* Fallback standard fields if no schema */}
                  {!REPORT_PARAMETER_SCHEMAS[selectedReport.id] && (
                    <>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-600 font-semibold text-[11px]">
                          Payroll Period Month
                        </label>
                        <input
                          type="month"
                          value={reportPeriodMonth}
                          onChange={(e) => setReportPeriodMonth(e.target.value)}
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-sky-500"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-600 font-semibold text-[11px]">
                          Department
                        </label>
                        <select
                          value={reportDepartment}
                          onChange={(e) => setReportDepartment(e.target.value)}
                          className="rounded border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 outline-none focus:border-sky-500"
                        >
                          <option value="All">All Departments</option>
                          <option value="Engineering">Engineering</option>
                          <option value="Operations">Operations</option>
                          <option value="Sales">Sales</option>
                          <option value="Human Resources">
                            Human Resources
                          </option>
                        </select>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Format selection and export action */}
              <div className="px-6 py-3 border-b border-slate-200 bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-700">
                    Export Format:
                  </span>
                  {(["XLSX", "CSV", "PDF"] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setExportFormat(fmt)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold border transition-all ${
                        exportFormat === fmt
                          ? "bg-sky-600 text-white border-sky-600 shadow-2xs"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleExecuteExport}
                  disabled={
                    isExporting ||
                    !reportPreviewData ||
                    (reportPreviewData as unknown[]).length === 0
                  }
                  className="inline-flex items-center gap-1.5 rounded bg-sky-600 px-4 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-sky-700 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {isExporting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  <span>Export {exportFormat}</span>
                </button>
              </div>

              {/* Live Preview Table */}
              <div className="flex-1 overflow-auto p-6">
                {!reportPreviewData ? (
                  <div className="flex h-48 items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-sky-600" />
                    <span className="ml-2 text-xs text-slate-500 font-medium">
                      Loading IndiaPay records...
                    </span>
                  </div>
                ) : (reportPreviewData as unknown[]).length === 0 ? (
                  <div className="flex h-48 flex-col items-center justify-center text-center">
                    <Inbox className="h-8 w-8 text-slate-300 mb-1" />
                    <p className="text-xs text-slate-500">
                      No records found for the selected period (
                      {reportPeriodMonth}).
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded border border-slate-200">
                    <table className="w-full text-left text-xs text-slate-600 border-collapse">
                      <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200">
                        <tr>
                          {Object.keys(
                            (
                              reportPreviewData as Record<string, unknown>[]
                            )[0] || {},
                          ).map((header) => (
                            <th
                              key={header}
                              className="px-3.5 py-2.5 whitespace-nowrap"
                            >
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {(reportPreviewData as Record<string, unknown>[]).map(
                          (row: Record<string, unknown>) => (
                            <tr
                              key={Object.values(row).map(String).join("|")}
                              className="hover:bg-slate-50/80 transition-colors"
                            >
                              {Object.entries(row).map(
                                ([col, val]: [string, unknown]) => (
                                  <td
                                    key={col}
                                    className="px-3.5 py-2 whitespace-nowrap font-medium text-slate-800"
                                  >
                                    {String(val ?? "—")}
                                  </td>
                                ),
                              )}
                            </tr>
                          ),
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
