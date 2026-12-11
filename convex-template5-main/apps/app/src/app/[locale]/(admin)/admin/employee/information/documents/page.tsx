"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useConvex, useMutation, useQuery } from "convex/react";
import {
  Download,
  FileText,
  Loader2,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { EmployeeHeader } from "../../employee-header";

const CATEGORIES = [
  "Accounts & Statutory",
  "Address",
  "BackgroundVerification",
  "Course Details",
  "Insurance Detail",
  "Joining kit",
  "Previous Employment",
  "Qualification",
  "Registration Detail",
  "Vaccination Certificate",
] as const;

const TABS = [
  { id: "documents", label: "Documents" },
  { id: "payslip", label: "Payslip" },
  { id: "form16", label: "Form 16" },
  { id: "company-policies", label: "Company Policies" },
  { id: "forms", label: "Forms" },
] as const;

const ALLOWED_EXTS = new Set([
  "pdf",
  "xls",
  "xlsx",
  "doc",
  "docx",
  "txt",
  "ppt",
  "pptx",
  "gif",
  "jpg",
  "jpeg",
  "png",
]);

export default function EmployeeDocumentsPage() {
  const convex = useConvex();
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );

  const [empTypeFilter, setEmpTypeFilter] = useState<
    "all" | "active" | "inactive"
  >("all");
  const [empSearch, setEmpSearch] = useState("");
  const [selectedEmpId, setSelectedEmpId] = useState<string>("");

  const filteredEmployees = useMemo(() => {
    const list = employees ?? [];
    return list.filter((e: any) => {
      if (empTypeFilter === "active" && e.status === "inactive") return false;
      if (empTypeFilter === "inactive" && e.status !== "inactive") return false;
      if (!empSearch.trim()) return true;
      const q = empSearch.toLowerCase();
      return (
        `${e.firstName} ${e.lastName}`.toLowerCase().includes(q) ||
        (e.employeeId ?? "").toLowerCase().includes(q)
      );
    });
  }, [employees, empTypeFilter, empSearch]);

  const effectiveEmpId = (selectedEmpId ||
    filteredEmployees[0]?._id) as Id<"employees"> | undefined;
  const selectedEmployee = (employees ?? []).find(
    (e: any) => e._id === effectiveEmpId,
  );

  const documents = useQuery(
    api.employeeDocuments.listEmployeeDocuments,
    workspaceId && effectiveEmpId
      ? { workspaceId, employeeId: effectiveEmpId }
      : "skip",
  );

  const generateUploadUrl = useMutation(
    api.employeeDocuments.generateDocumentUploadUrl,
  );
  const saveDocument = useMutation(api.employeeDocuments.saveEmployeeDocument);
  const deleteDocument = useMutation(
    api.employeeDocuments.deleteEmployeeDocument,
  );

  const [activeTab, setActiveTab] =
    useState<(typeof TABS)[number]["id"]>("documents");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [publishFilter, setPublishFilter] = useState<
    "all" | "published" | "unpublished"
  >("all");

  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [docName, setDocName] = useState("");
  const [docCategory, setDocCategory] = useState("");
  const [docDescription, setDocDescription] = useState("");
  const [publishedToPortal, setPublishedToPortal] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  if (employees === undefined) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
      </div>
    );
  }

  const visibleDocs = (documents ?? []).filter((d: any) => {
    if (categoryFilter !== "All" && d.category !== categoryFilter) return false;
    if (publishFilter === "published" && !d.publishedToPortal) return false;
    if (publishFilter === "unpublished" && d.publishedToPortal) return false;
    return true;
  });

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId || !effectiveEmpId) return;
    setUploadError(null);

    if (!docName.trim() || !docCategory.trim() || !selectedFile) {
      setUploadError("Document Name, Category, and File are required.");
      return;
    }

    const ext = selectedFile.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ALLOWED_EXTS.has(ext)) {
      setUploadError(
        `Unsupported file extension .${ext}. Allowed: PDF, XLS, XLSX, DOC, DOCX, TXT, PPT, PPTX, GIF, JPG, PNG.`,
      );
      return;
    }
    if (selectedFile.size <= 0 || selectedFile.size > 10 * 1024 * 1024) {
      setUploadError("File size must be between 1 byte and 10 MB.");
      return;
    }

    setUploading(true);
    try {
      const uploadUrl = await generateUploadUrl({ workspaceId });
      const res = await fetch(uploadUrl, {
        method: "POST",
        headers: {
          "Content-Type": selectedFile.type || "application/octet-stream",
        },
        body: selectedFile,
      });
      if (!res.ok) {
        throw new Error("Failed to upload file to storage.");
      }
      const { storageId } = (await res.json()) as {
        storageId: Id<"_storage">;
      };

      await saveDocument({
        workspaceId,
        employeeId: effectiveEmpId,
        documentName: docName.trim(),
        category: docCategory.trim(),
        description: docDescription.trim() || undefined,
        fileName: selectedFile.name,
        storageId,
        fileSize: selectedFile.size,
        mimeType: selectedFile.type || "application/octet-stream",
        publishedToPortal,
      });

      toast.success("Document uploaded successfully.");
      setShowUpload(false);
      setDocName("");
      setDocCategory("");
      setDocDescription("");
      setPublishedToPortal(false);
      setSelectedFile(null);
    } catch (err: any) {
      setUploadError(err?.message ?? "Failed to upload document.");
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (documentId: Id<"employeeDocuments">) => {
    if (!workspaceId) return;
    try {
      const result = await convex.query(
        api.employeeDocuments.getDocumentDownloadUrl,
        { workspaceId, documentId },
      );
      if (!result?.url) {
        toast.error("Download URL unavailable.");
        return;
      }
      window.open(result.url, "_blank", "noopener,noreferrer");
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to download document.");
    }
  };

  const handleDelete = async (documentId: Id<"employeeDocuments">) => {
    if (!workspaceId) return;
    try {
      await deleteDocument({ workspaceId, documentId });
      toast.success("Document deleted.");
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to delete document.");
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <EmployeeHeader
        currentCategory="information"
        currentPageTitle="Employee Documents"
      />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        {/* Employee Selector Banner */}
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600">
              Employee Type:
            </label>
            <select
              value={empTypeFilter}
              onChange={(e) => setEmpTypeFilter(e.target.value as any)}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white"
            >
              <option value="all">All</option>
              <option value="active">Current Employees</option>
              <option value="inactive">Resigned Employees</option>
            </select>
          </div>
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2" />
            <input
              type="text"
              value={empSearch}
              onChange={(e) => setEmpSearch(e.target.value)}
              placeholder="Search by Emp No / Name"
              className="w-full rounded-lg border border-slate-200 pl-8 pr-3 py-1.5 text-xs"
            />
          </div>
          <select
            value={effectiveEmpId ?? ""}
            onChange={(e) => setSelectedEmpId(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white min-w-[220px]"
          >
            {filteredEmployees.map((emp: any) => (
              <option key={emp._id} value={emp._id}>
                {emp.firstName} {emp.lastName} ({emp.employeeId})
              </option>
            ))}
          </select>
        </div>

        {/* Tabs */}
        <div className="border-b border-slate-200 flex gap-6 px-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`pb-2.5 text-xs font-semibold border-b-2 transition ${
                activeTab === t.id
                  ? "border-[#3E5ECA] text-[#3E5ECA]"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === "documents" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-medium text-slate-600">
                    Category:
                  </label>
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white"
                  >
                    <option value="All">All</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-medium text-slate-600">
                    Filter:
                  </label>
                  <select
                    value={publishFilter}
                    onChange={(e) => setPublishFilter(e.target.value as any)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white"
                  >
                    <option value="all">All</option>
                    <option value="published">Published</option>
                    <option value="unpublished">Unpublished</option>
                  </select>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setUploadError(null);
                  setShowUpload(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#3E5ECA] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#324EB0]"
              >
                <Plus className="h-3.5 w-3.5" /> Add Documents
              </button>
            </div>

            {documents === undefined ? (
              <div className="p-8 flex justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
              </div>
            ) : visibleDocs.length === 0 ? (
              <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-800">
                There are no documents available!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {visibleDocs.map((doc: any) => (
                  <div
                    key={doc._id}
                    className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="rounded-md bg-blue-50 p-2 text-[#3E5ECA]">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="space-y-1">
                        <div className="text-sm font-semibold text-slate-900">
                          {doc.documentName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {doc.fileName} · {(doc.fileSize / 1024).toFixed(1)} KB
                        </div>
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                            {doc.category}
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                              doc.publishedToPortal
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {doc.publishedToPortal ? "Published" : "Private"}
                          </span>
                        </div>
                        {doc.description && (
                          <div className="text-[11px] text-slate-500">
                            {doc.description}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDownload(doc._id)}
                        className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#3E5ECA]"
                        title="Download"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(doc._id)}
                        className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-800">
            There are no {TABS.find((t) => t.id === activeTab)?.label} documents
            available!
          </div>
        )}
      </div>

      {showUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-lg bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-800">
                Add Documents
              </h3>
              <button
                type="button"
                onClick={() => setShowUpload(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleUploadSubmit} className="p-5 space-y-3.5">
              <div className="rounded-md bg-blue-50 border border-blue-100 px-3 py-2 text-[11px] text-blue-800">
                Employee:{" "}
                <strong>
                  {selectedEmployee?.firstName} {selectedEmployee?.lastName} [
                  {(selectedEmployee as any)?.employeeNumber ?? (selectedEmployee as any)?.employeeId}]
                </strong>
                . Uploads are private unless published to the Employee Portal.
              </div>
              {uploadError && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {uploadError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Document Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Category <span className="text-red-500">*</span>
                </label>
                <select
                  value={docCategory}
                  onChange={(e) => setDocCategory(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
                  required
                >
                  <option value="">Select a category</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Description
                </label>
                <textarea
                  value={docDescription}
                  onChange={(e) => setDocDescription(e.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  File <span className="text-red-500">*</span>
                </label>
                <input
                  type="file"
                  onChange={(e) =>
                    setSelectedFile(e.target.files?.[0] ?? null)
                  }
                  className="w-full text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
                  required
                />
                <p className="mt-1 text-[11px] text-slate-400">
                  Note: Only PDF, XLS, XLSX, DOC, DOCX, TXT, PPT, PPTX, GIF,
                  JPG, PNG files are accepted (max 10 MB).
                </p>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={publishedToPortal}
                  onChange={(e) => setPublishedToPortal(e.target.checked)}
                />
                Publish to Employee Portal
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUpload(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#3E5ECA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#324EB0] disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? "Uploading..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
