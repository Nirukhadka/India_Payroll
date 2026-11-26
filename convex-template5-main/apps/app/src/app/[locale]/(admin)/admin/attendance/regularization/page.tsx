"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { type Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Filter,
  Info,
  Loader2,
  Search,
  User,
  X,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import { AttendanceHeader } from "../attendance-header";

export default function AttendanceRegularizationPage() {
  const { current, workspaces } = useWorkspace();
  const effectiveWorkspaceId = current ?? workspaces[0]?._id;

  // Active Tab
  const [activeTab, setActiveTab] = useState<"pending" | "completed">("pending");
  const [searchTerm, setSearchTerm] = useState("");

  // Review drawer state
  const [selectedRequest, setSelectedRequest] = useState<any | null>(null);
  const [reviewRemarks, setReviewRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Queries
  const liveRegularizations = useQuery(
    api.attendance.listRegularizationsAdmin,
    effectiveWorkspaceId
      ? {
          workspaceId: effectiveWorkspaceId,
          status: activeTab === "pending" ? "pending" : undefined,
        }
      : "skip",
  );

  const reviewMutation = useMutation(api.attendance.reviewRegularization);

  // Filter regularizations based on tab and search
  const filteredList = useMemo(() => {
    if (!liveRegularizations) return [];
    return liveRegularizations.filter((req) => {
      if (activeTab === "completed" && req.status === "pending") return false;

      const matchSearch =
        !searchTerm ||
        req.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.employeeCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.reason.toLowerCase().includes(searchTerm.toLowerCase());

      return matchSearch;
    });
  }, [liveRegularizations, activeTab, searchTerm]);

  // Counts
  const counts = useMemo(() => {
    if (!liveRegularizations) return { pending: 0, completed: 0 };
    const pending = liveRegularizations.filter((r) => r.status === "pending").length;
    const completed = liveRegularizations.filter((r) => r.status !== "pending").length;
    return { pending, completed };
  }, [liveRegularizations]);

  const handleOpenReview = (req: any) => {
    setSelectedRequest(req);
    setReviewRemarks("");
    setActionSuccess(null);
  };

  const handleAction = async (status: "approved" | "rejected") => {
    if (!selectedRequest || !effectiveWorkspaceId) return;

    if (!reviewRemarks.trim()) {
      alert("Please provide reviewer remarks before finalizing.");
      return;
    }

    setIsSubmitting(true);
    setActionSuccess(null);

    try {
      await reviewMutation({
        workspaceId: effectiveWorkspaceId as Id<"workspaces">,
        requestId: selectedRequest._id as Id<"attendanceRegularizations">,
        status,
        reviewRemarks: reviewRemarks.trim(),
      });

      setActionSuccess(`Request ${status === "approved" ? "Approved" : "Rejected"} successfully.`);
      setTimeout(() => {
        setSelectedRequest(null);
        setActionSuccess(null);
      }, 1200);
    } catch (err: any) {
      alert(`Action failed: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans">
      <AttendanceHeader currentTab="regularization" currentPageTitle="Regularization Approvals" />

      <main className="flex-1 p-3 sm:p-6 max-w-7xl w-full mx-auto space-y-5">
        {/* Title Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-sky-50 text-sky-700 rounded-md">
                <Clock className="w-5 h-5" />
              </span>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                Attendance Regularization Approvals
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Review, approve, or reject employee punch regularization and on-duty time adjustment requests.
            </p>
          </div>

          {/* Segmented View Tabs */}
          <div className="flex items-center self-start sm:self-auto bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button
              onClick={() => setActiveTab("pending")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 ${
                activeTab === "pending"
                  ? "bg-white text-sky-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>Pending Requests</span>
              {counts.pending > 0 && (
                <span className="px-1.5 py-0.2 bg-amber-100 text-amber-800 rounded-full text-[10px] font-bold">
                  {counts.pending}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("completed")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                activeTab === "completed"
                  ? "bg-white text-sky-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>Completed Requests</span>
            </button>
          </div>
        </div>

        {/* Filter / Search Bar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search employee, ID, reason..."
              className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </div>
          <div className="text-xs text-slate-500">
            Showing {filteredList.length} {activeTab} requests
          </div>
        </div>

        {/* Regularization Requests Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-xs">
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3">Requested Check-In</th>
                  <th className="py-3 px-3">Requested Check-Out</th>
                  <th className="py-3 px-3">Reason</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {liveRegularizations === undefined ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                        <span>Loading regularization requests...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                        <span className="font-semibold text-slate-700">
                          No {activeTab} regularization requests!
                        </span>
                        <span className="text-xs text-slate-400">
                          {activeTab === "pending"
                            ? "All employee punch regularizations have been addressed."
                            : "No processed requests recorded yet."}
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredList.map((req) => (
                    <tr key={req._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        <div>{req.employeeName}</div>
                        <div className="text-[11px] text-slate-400 font-normal">
                          {req.employeeCode} • {req.department}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">{req.date}</td>
                      <td className="py-3 px-3">
                        <span className="capitalize font-medium text-slate-800">
                          {req.requestedStatus?.replace("_", " ") || "Present"}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-800">
                        {req.checkInTime || "--:--"}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-800">
                        {req.checkOutTime || "--:--"}
                      </td>
                      <td className="py-3 px-3 text-slate-600 text-xs max-w-xs truncate" title={req.reason}>
                        {req.reason}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                            req.status === "approved"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : req.status === "rejected"
                              ? "bg-rose-50 text-rose-700 border border-rose-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}
                        >
                          {req.status?.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => handleOpenReview(req)}
                          className="px-3 py-1 text-xs font-semibold rounded bg-sky-50 text-sky-700 hover:bg-sky-100 transition-colors"
                        >
                          {req.status === "pending" ? "Review" : "View Details"}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Review Slide-over Drawer / Modal */}
        {selectedRequest && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-sky-50 text-sky-700 rounded-md">
                    <Clock className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Review Regularization</h3>
                    <p className="text-xs text-slate-500">Date of Incident: {selectedRequest.date}</p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedRequest(null)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Request Details */}
              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Employee:</span>
                  <span className="font-semibold text-slate-800">
                    {selectedRequest.employeeName} ({selectedRequest.employeeCode})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Department / Role:</span>
                  <span className="font-medium text-slate-700">
                    {selectedRequest.department} • {selectedRequest.designation}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Requested Status:</span>
                  <span className="font-semibold text-sky-800 capitalize">
                    {selectedRequest.requestedStatus?.replace("_", " ")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Requested Punches:</span>
                  <span className="font-semibold text-slate-900">
                    In: {selectedRequest.checkInTime || "N/A"} | Out: {selectedRequest.checkOutTime || "N/A"}
                  </span>
                </div>
                <div className="pt-1 border-t border-slate-200/60">
                  <span className="text-slate-500 block mb-0.5">Employee Reason:</span>
                  <p className="text-slate-800 italic bg-white p-2 rounded border border-slate-200/60">
                    "{selectedRequest.reason}"
                  </p>
                </div>
              </div>

              {/* Remarks Form */}
              {selectedRequest.status === "pending" ? (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Reviewer Remarks <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    value={reviewRemarks}
                    onChange={(e) => setReviewRemarks(e.target.value)}
                    placeholder="Enter approval justification or rejection reasons..."
                    rows={3}
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>
              ) : (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                  <div className="font-semibold text-slate-700">Decision Audit:</div>
                  <div className="text-slate-600">
                    Status: <span className="font-bold uppercase">{selectedRequest.status}</span>
                  </div>
                  {selectedRequest.reviewerRemarks && (
                    <div className="text-slate-600">Remarks: {selectedRequest.reviewerRemarks}</div>
                  )}
                </div>
              )}

              {actionSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{actionSuccess}</span>
                </div>
              )}

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedRequest(null)}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Close
                </button>
                {selectedRequest.status === "pending" && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleAction("rejected")}
                      disabled={isSubmitting}
                      className="px-4 py-2 text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction("approved")}
                      disabled={isSubmitting}
                      className="px-4 py-2 text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
