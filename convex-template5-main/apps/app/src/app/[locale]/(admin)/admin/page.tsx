"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  History,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  UserMinus,
  Users,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AdminDashboardView } from "./admin-dashboard-view";
import { AdminTopbar } from "./admin-topbar";

export default function AdminPage() {
  const router = useRouter();
  const [activeView, setActiveView] = useState<"welcome" | "dashboard">(
    "welcome",
  );
  const [timeGreeting, setTimeGreeting] = useState<{
    greeting: string;
    illustration: string;
    gradient: string;
  }>({
    greeting: "Good Morning,",
    illustration: "/mornig_illustration.svg",
    gradient:
      "linear-gradient(181deg, rgba(1, 107, 179, 0.1) -11%, rgba(255, 255, 255, 0.1) 27%), linear-gradient(0deg, rgb(255, 255, 255), rgba(237, 237, 237, 0.1)), linear-gradient(0deg, rgb(255, 255, 255), rgba(255, 255, 255, 0.5))",
  });

  // Action states for review/rejection
  const [reviewRemarks, setReviewRemarks] = useState<string>("");
  const [activeModal, setActiveModal] = useState<{
    type: "approve" | "reject";
    target: "leave" | "comp_off";
    id: Id<"leaveRequests"> | Id<"compOffRequests">;
    name: string;
    detail: string;
  } | null>(null);
  const [isActionPending, setIsActionPending] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  const reviewLeaveMutation = useMutation(api.leaves.review);
  const reviewCompOffMutation = useMutation(api.leaves.reviewCompOffRequest);
  const addFavouriteMutation = useMutation(api.adminHomepage.addFavourite);
  const removeFavouriteMutation = useMutation(api.adminHomepage.removeFavourite);
  const reorderFavouritesMutation = useMutation(
    api.adminHomepage.reorderFavourites,
  );
  const favScrollRef = useRef<HTMLDivElement | null>(null);
  const [showAddFavModal, setShowAddFavModal] = useState(false);
  const [draggedFavKey, setDraggedFavKey] = useState<string | null>(null);

  useEffect(() => {
    const now = new Date();
    const hour = now.getHours();

    if (hour >= 5 && hour < 12) {
      setTimeGreeting({
        greeting: "Good Morning,",
        illustration: "/mornig_illustration.svg",
        gradient:
          "linear-gradient(181deg, rgba(1, 107, 179, 0.1) -11%, rgba(255, 255, 255, 0.1) 27%), linear-gradient(0deg, rgb(255, 255, 255), rgba(237, 237, 237, 0.1)), linear-gradient(0deg, rgb(255, 255, 255), rgba(255, 255, 255, 0.5))",
      });
    } else if (hour >= 12 && hour < 17) {
      setTimeGreeting({
        greeting: "Good Afternoon,",
        illustration: "/afternoon_illustration.svg",
        gradient:
          "linear-gradient(181deg, rgba(245, 158, 11, 0.1) -11%, rgba(255, 255, 255, 0.1) 27%), linear-gradient(0deg, rgb(255, 255, 255), rgba(237, 237, 237, 0.1)), linear-gradient(0deg, rgb(255, 255, 255), rgba(255, 255, 255, 0.5))",
      });
    } else {
      setTimeGreeting({
        greeting: "Good Evening,",
        illustration: "/evening_illustration.svg",
        gradient:
          "linear-gradient(181deg, rgba(99, 102, 241, 0.1) -11%, rgba(255, 255, 255, 0.1) 27%), linear-gradient(0deg, rgb(255, 255, 255), rgba(237, 237, 237, 0.1)), linear-gradient(0deg, rgb(255, 255, 255), rgba(255, 255, 255, 0.5))",
      });
    }
  }, []);

  const { current, workspaces, isLoading } = useWorkspace();
  const favourites = useQuery(
    api.adminHomepage.getFavourites,
    current ? { workspaceId: current } : "skip",
  );
  const effectiveWorkspaceId = current ?? workspaces[0]?._id;
  const currentWorkspace = workspaces.find(
    (w) => w._id === effectiveWorkspaceId,
  );
  const role = currentWorkspace?.role;
  const isAuthorizedAdmin = role === "owner" || role === "admin";

  // Real-time backend query for all administrative operations
  const adminData = useQuery(
    api.dashboard.adminOperations,
    effectiveWorkspaceId && isAuthorizedAdmin
      ? { workspaceId: effectiveWorkspaceId }
      : "skip",
  );

  const activeCount = adminData?.activeEmployeesCount ?? 0;
  const pendingLeaves = adminData?.pendingLeaves ?? [];
  const pendingCompOffs = adminData?.pendingCompOffs ?? [];
  const todayAttendance = adminData?.todayAttendance;
  const activeRun = adminData?.activeRun;
  const recentActivity = adminData?.recentActivity ?? [];
  const totalPendingApprovals = adminData?.totalPendingApprovals ?? 0;

  useEffect(() => {
    if (!isLoading && workspaces.length > 0 && !isAuthorizedAdmin) {
      router.replace("/");
    }
  }, [isLoading, workspaces, isAuthorizedAdmin, router]);

  const handleConfirmAction = async () => {
    if (!activeModal || !effectiveWorkspaceId) return;
    setIsActionPending(true);
    setFeedbackToast(null);

    try {
      if (activeModal.target === "leave") {
        await reviewLeaveMutation({
          workspaceId: effectiveWorkspaceId,
          requestId: activeModal.id as Id<"leaveRequests">,
          status: activeModal.type === "approve" ? "approved" : "rejected",
          reviewRemarks: reviewRemarks.trim() || undefined,
        });
      } else {
        await reviewCompOffMutation({
          workspaceId: effectiveWorkspaceId,
          requestId: activeModal.id as Id<"compOffRequests">,
          status: activeModal.type === "approve" ? "approved" : "rejected",
          reviewRemarks: reviewRemarks.trim() || undefined,
        });
      }

      setFeedbackToast({
        message: `Successfully ${activeModal.type === "approve" ? "approved" : "rejected"} request for ${activeModal.name}.`,
        type: "success",
      });
      setActiveModal(null);
      setReviewRemarks("");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to process request";
      setFeedbackToast({
        message: msg,
        type: "error",
      });
    } finally {
      setIsActionPending(false);
    }
  };

  if (isLoading && workspaces.length === 0) {
    return (
      <div className="flex h-screen w-full items-center justify-center p-12 text-primary/40">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!effectiveWorkspaceId) {
    return (
      <div className="flex h-screen w-full items-center justify-center p-12 text-sm text-primary/50">
        Please select a workspace to view the Admin Dashboard.
      </div>
    );
  }

  if (!isAuthorizedAdmin) {
    return (
      <div className="flex min-h-[70vh] w-full flex-col items-center justify-center p-8 text-center">
        <div className="rounded-2xl border border-red-200 bg-red-50/50 p-8 max-w-md dark:border-red-950 dark:bg-red-950/20">
          <ShieldAlert className="mx-auto h-12 w-12 text-red-500 mb-4" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Administrative Access Restricted
          </h2>
          <p className="mt-2 text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
            Your account does not have administrator privileges to view this
            portal. Please return to your personal Employee Self-Service
            dashboard.
          </p>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition"
            >
              Return to Employee Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-white overflow-x-hidden">
      {/* ── Fixed Pixel-Accurate greytHR Header (h: 68px) ── */}
      <AdminTopbar activeView={activeView} onViewChange={setActiveView} />

      {/* ── Tab Container ── */}
      <div className="w-full flex-1 pt-[1px] pb-[10px]">
        {/* Centered Segmented Switcher (Welcome / Dashboard) */}
        <div className="flex justify-center mt-4">
          <ul className="flex items-center rounded-[96px] border border-[rgb(200,211,222)] bg-white p-[4px] shadow-none list-none m-0">
            <li className={activeView === "welcome" ? "active" : ""}>
              <button
                type="button"
                onClick={() => setActiveView("welcome")}
                className={`block rounded-[72px] px-[16px] py-[8px] text-[16px] font-normal leading-normal transition-colors ${
                  activeView === "welcome"
                    ? "bg-[#EDF3FF] text-[#3E5ECA]"
                    : "bg-transparent text-[#5A6A7C] hover:text-slate-900"
                }`}
              >
                Welcome
              </button>
            </li>
            <li className={activeView === "dashboard" ? "active" : ""}>
              <button
                type="button"
                onClick={() => setActiveView("dashboard")}
                className={`block rounded-[72px] px-[16px] py-[8px] text-[16px] font-normal leading-normal transition-colors ${
                  activeView === "dashboard"
                    ? "bg-[#EDF3FF] text-[#3E5ECA]"
                    : "bg-transparent text-[#5A6A7C] hover:text-slate-900"
                }`}
              >
                Dashboard
              </button>
            </li>
          </ul>
        </div>

        {/* Feedback Toast */}
        {feedbackToast && (
          <div className="mx-auto mt-3 max-w-4xl px-4">
            <div
              className={`flex items-center justify-between rounded-lg p-3 text-sm ${
                feedbackToast.type === "success"
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-rose-50 text-rose-800 border border-rose-200"
              }`}
            >
              <div className="flex items-center gap-2">
                {feedbackToast.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-rose-600" />
                )}
                <span>{feedbackToast.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackToast(null)}
                className="text-xs font-semibold hover:underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* ── Main View Content ── */}
        <div className="px-4 sm:px-5 pt-4 pb-0">
          {activeView === "welcome" ? (
            <div className="welcome-container w-full max-w-[1400px] mx-auto">
              {/* 1. Greeting Container */}
              <div className="greeting-container flex items-center justify-between w-full h-[180px] sm:h-[214px] overflow-hidden select-none gap-4 sm:gap-8 rounded-2xl bg-gradient-to-r from-blue-50/40 via-white to-amber-50/20 border border-slate-100 mb-6">
                <div className="greeting-message pl-4 sm:pl-8 shrink-0 z-10 max-w-[500px]">
                  <h1 className="title text-[26px] sm:text-[36px] font-normal leading-[1.2] text-[#171E25] m-0 mb-[6px] sm:mb-[10px]">
                    {timeGreeting.greeting}
                  </h1>
                  <p className="sub-title text-[14px] sm:text-[18px] font-normal leading-[1.4] text-[#5A6A7C] m-0">
                    Let&apos;s do great things together. 🚀 🌟
                  </p>
                </div>

                <div
                  className="image-container w-[400px] sm:w-[800px] h-full bg-no-repeat bg-contain bg-right shrink-0 opacity-80 pointer-events-none"
                  style={{
                    backgroundImage: `url(${timeGreeting.illustration})`,
                  }}
                />
              </div>

              {/* 3. Main Operational Sections (Split 2-Column: Left 2/3, Right 1/3) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* ── Left Column (8 cols): My Favourites & My Tasks ── */}
                <div className="lg:col-span-8 flex flex-col gap-6">
                  {/* A. My Favourites */}
                  <div
                    className="rounded-2xl p-5 border border-slate-200/80 shadow-2xs"
                    style={{ background: timeGreeting.gradient }}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-[16px] font-semibold text-[#3B4452]">
                        My Favourites
                      </h2>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label="Scroll favourites left"
                          onClick={() =>
                            favScrollRef.current?.scrollBy({
                              left: -160,
                              behavior: "smooth",
                            })
                          }
                          className="p-1 rounded hover:bg-slate-200/60 text-slate-500 transition"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Scroll favourites right"
                          onClick={() =>
                            favScrollRef.current?.scrollBy({
                              left: 160,
                              behavior: "smooth",
                            })
                          }
                          className="p-1 rounded hover:bg-slate-200/60 text-slate-500 transition"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        aria-label="Add Favourite"
                        onClick={() => setShowAddFavModal((v) => !v)}
                        className="flex h-[138px] w-[40px] items-center justify-center rounded-[9px] bg-[#DBE3FF] text-[#3E5ECA] hover:bg-[#C7D4FF] transition shrink-0"
                        title="Add Favourite"
                      >
                        <Plus className="h-5 w-5" />
                      </button>

                      <div
                        ref={favScrollRef}
                        className="flex items-center gap-3 overflow-x-auto pb-1 no-scrollbar"
                      >
                        {(favourites ?? []).map((fav) => {
                          const styleMap: Record<
                            string,
                            { bg: string; badge: string; iconColor: string }
                          > = {
                            employee: {
                              bg: "bg-[#EEF2FF] border-[#DBE3FF]",
                              badge: "bg-[#DBE3FF]",
                              iconColor: "text-[#3E5ECA]",
                            },
                            payroll: {
                              bg: "bg-[#FFF3E6] border-[#FFE0BF]",
                              badge: "bg-[#FFE0BF]",
                              iconColor: "text-amber-700",
                            },
                            leave: {
                              bg: "bg-[#ECFDF5] border-[#D1FAE5]",
                              badge: "bg-[#D1FAE5]",
                              iconColor: "text-emerald-700",
                            },
                            attendance: {
                              bg: "bg-[#E0F2FE] border-[#BAE6FD]",
                              badge: "bg-[#BAE6FD]",
                              iconColor: "text-sky-700",
                            },
                            reports: {
                              bg: "bg-[#F3E8FF] border-[#E9D5FF]",
                              badge: "bg-[#E9D5FF]",
                              iconColor: "text-purple-700",
                            },
                            engage: {
                              bg: "bg-[#FCE7F3] border-[#FBCFE8]",
                              badge: "bg-[#FBCFE8]",
                              iconColor: "text-pink-700",
                            },
                          };
                          const st =
                            styleMap[fav.category] ?? styleMap.employee!;
                          return (
                            <div
                              key={fav.key}
                              draggable={Boolean(current)}
                              onDragStart={() => setDraggedFavKey(fav.key)}
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={() => {
                                if (
                                  !current ||
                                  !draggedFavKey ||
                                  draggedFavKey === fav.key ||
                                  !favourites
                                ) {
                                  return;
                                }
                                const keys: string[] = favourites.map((f) => f.key);
                                const fromIdx = keys.indexOf(draggedFavKey);
                                const toIdx = keys.indexOf(fav.key);
                                if (fromIdx === -1 || toIdx === -1) return;
                                keys.splice(fromIdx, 1);
                                keys.splice(toIdx, 0, draggedFavKey);
                                setDraggedFavKey(null);
                                void reorderFavouritesMutation({
                                  workspaceId: current,
                                  orderedKeys: keys,
                                });
                              }}
                              className={`group relative flex h-[138px] w-[131px] flex-col justify-between rounded-xl border p-3 hover:shadow-md transition shrink-0 cursor-grab active:cursor-grabbing ${st.bg}`}
                            >
                              {current && (
                                <button
                                  type="button"
                                  aria-label={`Remove ${fav.label}`}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    void removeFavouriteMutation({
                                      workspaceId: current,
                                      moduleKey: fav.key,
                                    });
                                  }}
                                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 rounded-full p-0.5 bg-white/80 text-slate-500 hover:text-red-600 transition"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <Link
                                href={fav.href}
                                className="flex h-full flex-col justify-between"
                              >
                                <div
                                  className={`flex h-10 w-10 items-center justify-center rounded-lg ${st.badge}`}
                                >
                                  {fav.category === "employee" ? (
                                    <Users className={`h-5 w-5 ${st.iconColor}`} />
                                  ) : fav.category === "payroll" ? (
                                    <Layers className={`h-5 w-5 ${st.iconColor}`} />
                                  ) : fav.category === "leave" ? (
                                    <Calendar className={`h-5 w-5 ${st.iconColor}`} />
                                  ) : fav.category === "attendance" ? (
                                    <Clock className={`h-5 w-5 ${st.iconColor}`} />
                                  ) : (
                                    <FileText className={`h-5 w-5 ${st.iconColor}`} />
                                  )}
                                </div>
                                <span className="text-xs font-semibold text-[#171E25] leading-tight line-clamp-2">
                                  {fav.label}
                                </span>
                              </Link>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {showAddFavModal && current && (
                      <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-semibold text-slate-700">
                            Add Admin Module to Favourites
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowAddFavModal(false)}
                            className="text-slate-400 hover:text-slate-600"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {[
                            { key: "add-employee", label: "Add Employee" },
                            { key: "employee-directory", label: "Employee Directory" },
                            { key: "process-payroll", label: "Process Payroll" },
                            { key: "payroll-inputs", label: "Update Payroll Data" },
                            { key: "fnf-settlement", label: "Full & Final (F&F)" },
                            { key: "leave-management", label: "Leave Management" },
                            { key: "attendance", label: "Attendance" },
                            { key: "reports", label: "Statutory Reports" },
                            { key: "engage", label: "Engage" },
                          ].map((mod) => {
                            const alreadyAdded = (favourites ?? []).some(
                              (f) => f.key === mod.key,
                            );
                            return (
                              <button
                                key={mod.key}
                                type="button"
                                disabled={alreadyAdded}
                                onClick={async () => {
                                  await addFavouriteMutation({
                                    workspaceId: current,
                                    moduleKey: mod.key,
                                  });
                                  setShowAddFavModal(false);
                                }}
                                className={`rounded-lg px-2.5 py-1 text-xs font-medium border transition ${
                                  alreadyAdded
                                    ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
                                    : "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
                                }`}
                              >
                                + {mod.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* B. My Tasks & Direct Action Approvals */}
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                    <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                      <div>
                        <h2 className="text-[16px] font-semibold text-[#3B4452]">
                          My Tasks
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Action items requiring your administrative review or
                          decision
                        </p>
                      </div>
                      <Link
                        href="/admin/workflow/leave"
                        className="text-xs font-semibold text-blue-600 hover:underline"
                      >
                        View All ({totalPendingApprovals})
                      </Link>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch gap-4">
                      {/* Left Counters Container */}
                      <div className="w-full sm:w-[160px] rounded-xl bg-[#FFF0DE] p-4 flex flex-col justify-between shrink-0">
                        <div>
                          <div className="text-xs font-semibold text-amber-900 uppercase tracking-wide">
                            Summary
                          </div>
                          <div className="mt-4">
                            <div className="text-3xl font-bold text-[#EA580C]">
                              {totalPendingApprovals}
                            </div>
                            <div className="text-xs text-amber-800 mt-0.5 font-medium">
                              Pending Action
                            </div>
                          </div>
                        </div>

                        <div className="pt-4 border-t border-amber-200/60 text-[11px] text-amber-900/80 space-y-1">
                          <div>• {pendingLeaves.length} Leave requests</div>
                          <div>
                            • {pendingCompOffs.length} Comp-off requests
                          </div>
                        </div>
                      </div>

                      {/* Right Tasks List */}
                      <div className="flex-1 min-h-[220px] rounded-xl border border-slate-200/80 p-3 flex flex-col justify-between">
                        {totalPendingApprovals === 0 ? (
                          <div className="flex flex-1 flex-col items-center justify-center p-6 text-center text-slate-500">
                            <CheckCircle2 className="h-8 w-8 text-emerald-500 mb-2 opacity-80" />
                            <div className="text-sm font-medium text-slate-700">
                              All caught up!
                            </div>
                            <div className="text-xs text-slate-400 mt-0.5">
                              No pending leave or comp-off requests waiting for
                              your action.
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                            {/* Pending Leaves */}
                            {pendingLeaves.map((l) => (
                              <div
                                key={l._id}
                                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition"
                              >
                                <div className="flex items-start gap-2.5">
                                  <div className="w-1.5 h-10 rounded-full bg-emerald-500 shrink-0 mt-0.5" />
                                  <div>
                                    <div className="text-xs font-bold text-slate-900">
                                      {l.employeeName}
                                    </div>
                                    <div className="text-[11px] text-slate-600">
                                      <span className="capitalize font-semibold text-emerald-700">
                                        {l.leaveType} leave
                                      </span>{" "}
                                      • {l.daysCount} day(s) ({l.startDate} to{" "}
                                      {l.endDate})
                                    </div>
                                    {l.reason && (
                                      <div className="text-[11px] text-slate-400 italic line-clamp-1">
                                        &ldquo;{l.reason}&rdquo;
                                      </div>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActiveModal({
                                        type: "approve",
                                        target: "leave",
                                        id: l._id,
                                        name: l.employeeName,
                                        detail: `${l.leaveType} leave (${l.daysCount} days)`,
                                      })
                                    }
                                    className="px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-100 hover:bg-emerald-200 rounded-md transition"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActiveModal({
                                        type: "reject",
                                        target: "leave",
                                        id: l._id,
                                        name: l.employeeName,
                                        detail: `${l.leaveType} leave (${l.daysCount} days)`,
                                      })
                                    }
                                    className="px-2.5 py-1 text-[11px] font-semibold text-rose-700 bg-rose-100 hover:bg-rose-200 rounded-md transition"
                                  >
                                    Reject
                                  </button>
                                </div>
                              </div>
                            ))}

                            {/* Pending Comp-Offs */}
                            {pendingCompOffs.map((c) => (
                              <div
                                key={c._id}
                                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition"
                              >
                                <div className="flex items-start gap-2.5">
                                  <div className="w-1.5 h-10 rounded-full bg-blue-500 shrink-0 mt-0.5" />
                                  <div>
                                    <div className="text-xs font-bold text-slate-900">
                                      {c.employeeName}
                                    </div>
                                    <div className="text-[11px] text-slate-600">
                                      <span className="font-semibold text-blue-700">
                                        Comp-off
                                      </span>{" "}
                                      • {c.daysCount} day(s) for work on{" "}
                                      {c.workDate}
                                    </div>
                                    {c.reason && (
                                      <div className="text-[11px] text-slate-400 italic line-clamp-1">
                                        &ldquo;{c.reason}&rdquo;
                                      </div>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActiveModal({
                                        type: "approve",
                                        target: "comp_off",
                                        id: c._id,
                                        name: c.employeeName,
                                        detail: `Comp-off for ${c.workDate}`,
                                      })
                                    }
                                    className="px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-100 hover:bg-emerald-200 rounded-md transition"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActiveModal({
                                        type: "reject",
                                        target: "comp_off",
                                        id: c._id,
                                        name: c.employeeName,
                                        detail: `Comp-off for ${c.workDate}`,
                                      })
                                    }
                                    className="px-2.5 py-1 text-[11px] font-semibold text-rose-700 bg-rose-100 hover:bg-rose-200 rounded-md transition"
                                  >
                                    Reject
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 mt-2">
                          <span>Updated in real-time</span>
                          <Link
                            href="/admin/workflow/leave"
                            className="text-blue-600 hover:underline font-medium"
                          >
                            Open Workflow Center →
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── Right Column (4 cols): Recent Administrative Activity & Updates ── */}
                <div className="lg:col-span-4 flex flex-col gap-6">
                  {/* Recent Activity Log */}
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                      <div className="flex items-center gap-2">
                        <History className="h-4 w-4 text-slate-600" />
                        <h2 className="text-[15px] font-semibold text-slate-800">
                          Recent Activity
                        </h2>
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50 px-2 py-0.5 rounded">
                        Audit
                      </span>
                    </div>

                    {recentActivity.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-400">
                        No recent administrative activity logged.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {recentActivity.map((log) => (
                          <div
                            key={log._id}
                            className="flex items-start gap-2.5 pb-2.5 border-b border-slate-50 last:border-0 last:pb-0"
                          >
                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-semibold text-slate-800 truncate">
                                {log.action}
                              </div>
                              <div className="flex items-center justify-between text-[11px] text-slate-500 mt-0.5">
                                <span>{log.userName}</span>
                                <span>
                                  {new Date(log.at).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* System & Compliance Bulletins */}
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                      <h2 className="text-[15px] font-semibold text-slate-800">
                        System & Compliance
                      </h2>
                      <span className="text-[11px] font-semibold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full">
                        FY 26-27
                      </span>
                    </div>

                    <div className="space-y-3 text-xs text-slate-600">
                      <div className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50">
                        <div className="font-semibold text-slate-800 text-xs">
                          Income Tax Section 115BAC
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500 leading-relaxed">
                          New Tax Regime standard deduction of ₹75,000 active
                          for all standard payroll batches.
                        </p>
                      </div>

                      <div className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50">
                        <div className="font-semibold text-slate-800 text-xs">
                          EPFO Statutory Compliance
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500 leading-relaxed">
                          ECR 2.0 text export format validated for monthly
                          EPF/EPS challan generation.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* ── View 2: greytHR CEO Operational Analytics Dashboard Canvas ── */
            <div className="w-full max-w-[1400px] mx-auto">
              <AdminDashboardView
                workspaceId={effectiveWorkspaceId}
                activeCount={activeCount}
              />
            </div>
          )}
        </div>
      </div>

      {/* ── Approval/Rejection Action Modal ── */}
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full ${
                  activeModal.type === "approve"
                    ? "bg-emerald-100 text-emerald-600"
                    : "bg-rose-100 text-rose-600"
                }`}
              >
                {activeModal.type === "approve" ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : (
                  <XCircle className="h-5 w-5" />
                )}
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {activeModal.type === "approve"
                    ? "Confirm Approval"
                    : "Confirm Rejection"}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeModal.name} • {activeModal.detail}
                </p>
              </div>
            </div>

            <div className="mt-4">
              <label
                htmlFor="reviewRemarks"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Remarks{" "}
                {activeModal.type === "reject"
                  ? "(Required for rejection)"
                  : "(Optional)"}
              </label>
              <textarea
                id="reviewRemarks"
                rows={3}
                value={reviewRemarks}
                onChange={(e) => setReviewRemarks(e.target.value)}
                placeholder={
                  activeModal.type === "approve"
                    ? "Approved as per leave policy..."
                    : "Please state reason for rejection..."
                }
                className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-hidden"
              />
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isActionPending}
                onClick={() => {
                  setActiveModal(null);
                  setReviewRemarks("");
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  isActionPending ||
                  (activeModal.type === "reject" && !reviewRemarks.trim())
                }
                onClick={handleConfirmAction}
                className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white transition ${
                  activeModal.type === "approve"
                    ? "bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400"
                    : "bg-rose-600 hover:bg-rose-700 disabled:bg-rose-400"
                }`}
              >
                {isActionPending && (
                  <Loader2 className="h-3 w-3 animate-spin" />
                )}
                {activeModal.type === "approve"
                  ? "Confirm Approve"
                  : "Confirm Reject"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
