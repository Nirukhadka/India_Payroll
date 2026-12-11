"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { AlertCircle, Info, Loader2, Package } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { EmployeeHeader } from "../../employee-header";

function formatPctDelta(pct: number | null | undefined): {
  text: string;
  colorClass: string;
} {
  if (pct === null || pct === undefined) {
    return {
      text: "No previous period data",
      colorClass: "text-slate-400",
    };
  }
  if (pct > 0) {
    return {
      text: `+${pct}% vs Previous month`,
      colorClass: "text-[#059669]",
    };
  }
  if (pct < 0) {
    return {
      text: `${pct}% vs Previous month`,
      colorClass: "text-[#E11D48]",
    };
  }
  return {
    text: "0% vs Previous month",
    colorClass: "text-slate-500",
  };
}

function buildPolylinePoints(
  values: number[],
  xCoords: number[],
  yTop = 20,
  yBottom = 95,
): string {
  const maxVal = Math.max(...values, 1);
  return values
    .map((val, idx) => {
      const x = xCoords[idx] ?? 50;
      const ratio = val / maxVal;
      const y = Math.round(yBottom - ratio * (yBottom - yTop));
      return `${x},${y}`;
    })
    .join(" ");
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function EmployeeOverviewPage() {
  const { current, workspaces } = useWorkspace();
  const effectiveWorkspaceId = current ?? workspaces[0]?._id;

  const [helpOpen, setHelpOpen] = useState(true);
  const [periodMonth, setPeriodMonth] = useState("2026-11");

  const stats = useQuery(
    api.dashboard.employeeOverviewStats,
    effectiveWorkspaceId
      ? { workspaceId: effectiveWorkspaceId, periodMonth }
      : "skip",
  );

  const isLoading = Boolean(effectiveWorkspaceId) && stats === undefined;

  // Derived chart coordinates for Employees Head Count (3 months)
  const hcSeries = stats?.headcountSeries ?? [];
  const hcCounts = hcSeries.map((s) => s.count);
  const hcMax = Math.max(...hcCounts, 4);
  const hcYTop = 20;
  const hcYBottom = 95;
  const hcX = [50, 325, 600];
  const hcPoints =
    hcSeries.length === 3
      ? buildPolylinePoints(hcCounts, hcX, hcYTop, hcYBottom)
      : "";
  const hcCoords = hcSeries.map((item, idx) => {
    const x = hcX[idx] ?? 50;
    const y = Math.round(
      hcYBottom - (item.count / hcMax) * (hcYBottom - hcYTop),
    );
    return { ...item, x, y };
  });

  // Derived chart coordinates for Login Stats (6 buckets across current vs previous month)
  const loginCurrBuckets = stats?.loginStats.currentMonthBuckets ?? [
    0, 0, 0, 0, 0, 0,
  ];
  const loginPrevBuckets = stats?.loginStats.previousMonthBuckets ?? [
    0, 0, 0, 0, 0, 0,
  ];
  const loginMax = Math.max(...loginCurrBuckets, ...loginPrevBuckets, 1);
  const loginX = [40, 116, 192, 268, 344, 420];
  const loginCurrPoints = buildPolylinePoints(loginCurrBuckets, loginX, 20, 80);
  const loginPrevPoints = buildPolylinePoints(loginPrevBuckets, loginX, 20, 80);

  // Derived Letters chart
  const letterSeries = stats?.lettersStats.monthlySeries ?? [];
  const letterMax = Math.max(...letterSeries.map((l) => l.count), 1);

  // Derived Mobile App Donut
  const mobileActive = stats?.mobileAppUsers.activeUsers ?? 0;
  const mobileTotal = stats?.mobileAppUsers.totalEligible ?? 0;
  const mobilePct =
    mobileTotal > 0 ? Math.round((mobileActive / mobileTotal) * 100) : 0;

  const helpdeskDelta = formatPctDelta(stats?.helpdesk.pctVsPreviousMonth);
  const loginDelta = formatPctDelta(stats?.loginStats.pctVsPreviousMonth);
  const lettersDelta = formatPctDelta(stats?.lettersStats.pctVsPreviousMonth);

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      {/* ── Employee Universal Navigation Header ── */}
      <EmployeeHeader currentCategory="overview" currentPageTitle="Overview" />

      {/* ── Reporting Period Selector Bar ── */}
      <div className="mx-4 sm:mx-8 mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-500">
          Live workspace metrics from Convex for reporting period{" "}
          <span className="font-semibold text-slate-700">{periodMonth}</span>
        </div>
        <div className="flex items-center gap-2">
          <label
            htmlFor="overview-period-select"
            className="text-xs font-medium text-slate-600"
          >
            Reporting Period:
          </label>
          <select
            id="overview-period-select"
            value={periodMonth}
            onChange={(e) => setPeriodMonth(e.target.value)}
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 shadow-2xs focus:border-[#0284C7] focus:outline-none"
          >
            <option value="2026-12">Dec 2026</option>
            <option value="2026-11">Nov 2026</option>
            <option value="2026-10">Oct 2026</option>
            <option value="2026-09">Sep 2026</option>
          </select>
        </div>
      </div>

      {/* ── Level 3: Informational Help Banner (Dismissible) ── */}
      {helpOpen && (
        <div className="mx-4 sm:mx-8 mt-3 rounded-md border border-[#BAE6FD] bg-[#F0F9FF] px-4 py-2.5 text-xs text-[#0369A1] shadow-2xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 shrink-0 text-[#0284C7]" />
              <p>
                The <span className="font-semibold">Overview</span> page
                displays live organization HR activity from your IndiaPay
                workspace including headcount, helpdesk tickets, login activity,
                documents, and employee lifecycle events.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              className="text-xs font-medium text-[#0284C7] hover:underline ml-4 shrink-0"
            >
              Hide Help
            </button>
          </div>
        </div>
      )}

      {!effectiveWorkspaceId && (
        <div className="mx-4 sm:mx-8 mt-4 rounded border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>
            Please select an active workspace to view Employee Overview metrics.
          </span>
        </div>
      )}

      {/* ── Level 4: Analytics Dashboard Row (5 Sections) ── */}
      <div className="mx-4 sm:mx-8 mt-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* 1. Employees Head Count (Col span 8) */}
          <div className="lg:col-span-8 rounded border border-[#E2E8F0] bg-white p-3.5 shadow-2xs">
            <div className="flex items-center justify-between mb-1">
              <div className="text-[13px] font-semibold text-slate-800">
                Employees Head Count
              </div>
              {stats && (
                <span className="text-xs font-semibold text-[#0284C7]">
                  Current: {hcSeries[2]?.count ?? 0}
                </span>
              )}
            </div>
            {isLoading ? (
              <div className="h-[120px] flex items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-[#0284C7]" />
              </div>
            ) : hcSeries.length === 0 || hcCounts.every((c) => c === 0) ? (
              <div className="h-[120px] flex flex-col items-center justify-center text-xs text-slate-400">
                <Package className="h-7 w-7 text-slate-300 mb-1" />
                <span>
                  No employee headcount records in this reporting window.
                </span>
              </div>
            ) : (
              <div className="relative h-[120px] w-full">
                <svg
                  viewBox="0 0 650 120"
                  className="w-full h-full"
                  preserveAspectRatio="none"
                >
                  <line
                    x1="30"
                    y1="20"
                    x2="620"
                    y2="20"
                    stroke="#F1F5F9"
                    strokeWidth="1"
                  />
                  <line
                    x1="30"
                    y1="45"
                    x2="620"
                    y2="45"
                    stroke="#F1F5F9"
                    strokeWidth="1"
                  />
                  <line
                    x1="30"
                    y1="70"
                    x2="620"
                    y2="70"
                    stroke="#F1F5F9"
                    strokeWidth="1"
                  />
                  <line
                    x1="30"
                    y1="95"
                    x2="620"
                    y2="95"
                    stroke="#E2E8F0"
                    strokeWidth="1"
                  />

                  <text
                    x="24"
                    y="24"
                    fontSize="9"
                    fill="#94A3B8"
                    textAnchor="end"
                  >
                    {hcMax}
                  </text>
                  <text
                    x="24"
                    y="59"
                    fontSize="9"
                    fill="#94A3B8"
                    textAnchor="end"
                  >
                    {Math.round(hcMax / 2)}
                  </text>
                  <text
                    x="24"
                    y="99"
                    fontSize="9"
                    fill="#94A3B8"
                    textAnchor="end"
                  >
                    0
                  </text>

                  <polyline
                    fill="none"
                    stroke="#00ACC1"
                    strokeWidth="2"
                    points={hcPoints}
                  />
                  {hcCoords.map((pt) => (
                    <g key={pt.periodMonth}>
                      <circle cx={pt.x} cy={pt.y} r="3.5" fill="#00ACC1" />
                      <text
                        x={pt.x}
                        y={Math.max(12, pt.y - 7)}
                        fontSize="9"
                        fill="#0F172A"
                        textAnchor={
                          pt.x === 50
                            ? "start"
                            : pt.x === 600
                              ? "end"
                              : "middle"
                        }
                      >
                        {pt.count}
                      </text>
                    </g>
                  ))}

                  <text x="50" y="112" fontSize="9" fill="#64748B">
                    {hcSeries[0]?.label}
                  </text>
                  <text
                    x="325"
                    y="112"
                    fontSize="9"
                    fill="#64748B"
                    textAnchor="middle"
                  >
                    {hcSeries[1]?.label}
                  </text>
                  <text
                    x="600"
                    y="112"
                    fontSize="9"
                    fill="#64748B"
                    textAnchor="end"
                  >
                    {hcSeries[2]?.label}
                  </text>
                </svg>
              </div>
            )}
          </div>

          {/* 2. Helpdesk Stats of 3 Months (Col span 4) */}
          <div className="lg:col-span-4 rounded border border-[#E2E8F0] bg-white p-3.5 shadow-2xs flex flex-col justify-between">
            <div>
              <div className="text-[26px] font-bold text-slate-900 leading-tight">
                {isLoading ? "—" : stats?.helpdesk.total3Months ?? 0}
              </div>
              <div className="text-[12px] font-medium text-slate-700">
                Helpdesk Stats of 3 Months
              </div>
              <div className={`text-[11px] mt-0.5 ${helpdeskDelta.colorClass}`}>
                {isLoading ? "Loading..." : helpdeskDelta.text}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-around border-t border-slate-100 pt-3 text-center">
              <div>
                <div className="text-[16px] font-bold text-slate-800">
                  {isLoading ? "—" : stats?.helpdesk.ticketsRaised ?? 0}
                </div>
                <div className="text-[10px] text-slate-500">Ticket Raised</div>
              </div>
              <div className="h-6 w-px bg-slate-200" />
              <div>
                <div className="text-[16px] font-bold text-slate-800">
                  {isLoading ? "—" : stats?.helpdesk.ticketsSolved ?? 0}
                </div>
                <div className="text-[10px] text-slate-500">Ticket Solved</div>
              </div>
            </div>
          </div>
        </div>

        {/* Row 2 of Analytics (3 columns) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 mt-3.5">
          {/* 3. Employees Login Stats of 3 Months (Col span 5) */}
          <div className="lg:col-span-5 rounded border border-[#E2E8F0] bg-white p-3.5 shadow-2xs">
            <div className="flex items-baseline gap-2">
              <span className="text-[24px] font-bold text-slate-900 leading-tight">
                {isLoading ? "—" : stats?.loginStats.total3Months ?? 0}
              </span>
              <span className={`text-[11px] ${loginDelta.colorClass}`}>
                {isLoading ? "Loading..." : loginDelta.text}
              </span>
            </div>
            <div className="text-[12px] font-medium text-slate-700 mb-2">
              Employees Login Stats of 3 Months
            </div>

            {isLoading ? (
              <div className="h-[110px] flex items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-[#0284C7]" />
              </div>
            ) : (stats?.loginStats.total3Months ?? 0) === 0 ? (
              <div className="h-[110px] flex flex-col items-center justify-center text-xs text-slate-400">
                <Package className="h-6 w-6 text-slate-300 mb-1" />
                <span>
                  No employee login events recorded in this 3-month window.
                </span>
              </div>
            ) : (
              <>
                <div className="relative h-[110px] w-full">
                  <svg
                    viewBox="0 0 450 110"
                    className="w-full h-full"
                    preserveAspectRatio="none"
                  >
                    <line
                      x1="25"
                      y1="20"
                      x2="430"
                      y2="20"
                      stroke="#F1F5F9"
                      strokeWidth="1"
                    />
                    <line
                      x1="25"
                      y1="50"
                      x2="430"
                      y2="50"
                      stroke="#F1F5F9"
                      strokeWidth="1"
                    />
                    <line
                      x1="25"
                      y1="80"
                      x2="430"
                      y2="80"
                      stroke="#E2E8F0"
                      strokeWidth="1"
                    />

                    <text
                      x="20"
                      y="24"
                      fontSize="8"
                      fill="#94A3B8"
                      textAnchor="end"
                    >
                      {loginMax}
                    </text>
                    <text
                      x="20"
                      y="54"
                      fontSize="8"
                      fill="#94A3B8"
                      textAnchor="end"
                    >
                      {Math.round(loginMax / 2)}
                    </text>
                    <text
                      x="20"
                      y="84"
                      fontSize="8"
                      fill="#94A3B8"
                      textAnchor="end"
                    >
                      0
                    </text>

                    {/* Purple Last Month */}
                    <polyline
                      fill="none"
                      stroke="#C084FC"
                      strokeWidth="1.5"
                      points={loginPrevPoints}
                    />
                    {loginPrevBuckets.map((val, idx) => {
                      const x = loginX[idx] ?? 40;
                      const y = Math.round(80 - (val / loginMax) * 60);
                      return (
                        <circle
                          key={`prev-${idx}`}
                          cx={x}
                          cy={y}
                          r="2.5"
                          fill="#C084FC"
                        />
                      );
                    })}

                    {/* Cyan Current Month */}
                    <polyline
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth="1.5"
                      points={loginCurrPoints}
                    />
                    {loginCurrBuckets.map((val, idx) => {
                      const x = loginX[idx] ?? 40;
                      const y = Math.round(80 - (val / loginMax) * 60);
                      return (
                        <circle
                          key={`curr-${idx}`}
                          cx={x}
                          cy={y}
                          r="2.5"
                          fill="#38BDF8"
                        />
                      );
                    })}

                    {["5", "10", "15", "20", "25", "30"].map((day, i) => (
                      <text
                        key={day}
                        x={loginX[i]}
                        y="98"
                        fontSize="8"
                        fill="#64748B"
                        textAnchor="middle"
                      >
                        {day}
                      </text>
                    ))}
                  </svg>
                </div>
                <div className="flex items-center justify-end gap-3 text-[10px] text-slate-500 mt-1">
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#C084FC]" /> Last
                    month ({stats?.loginStats.previousMonthLogins ?? 0})
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />{" "}
                    Current month ({stats?.loginStats.currentMonthLogins ?? 0})
                  </span>
                </div>
              </>
            )}
          </div>

          {/* 4. Letters Generated Stats of 3 Months (Col span 3) */}
          <div className="lg:col-span-3 rounded border border-[#E2E8F0] bg-white p-3.5 shadow-2xs flex flex-col justify-between">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-[24px] font-bold text-slate-900 leading-tight">
                  {isLoading ? "—" : stats?.lettersStats.total3Months ?? 0}
                </span>
                <span className={`text-[11px] ${lettersDelta.colorClass}`}>
                  {isLoading ? "Loading..." : lettersDelta.text}
                </span>
              </div>
              <div className="text-[12px] font-medium text-slate-700">
                Letters Generated Stats of 3 Months
              </div>
            </div>

            {isLoading ? (
              <div className="h-[80px] flex items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-[#0284C7]" />
              </div>
            ) : (stats?.lettersStats.total3Months ?? 0) === 0 ? (
              <div className="h-[80px] flex flex-col items-center justify-center text-center text-[11px] text-slate-400 border-b border-slate-100">
                <span>
                  No letter-generation history in this 3-month window.
                </span>
              </div>
            ) : (
              <div className="relative h-[80px] w-full border-b border-slate-100 flex items-end justify-around pb-1 pt-3 text-[10px] text-slate-500">
                {letterSeries.map((m) => {
                  const barHeight = Math.max(
                    4,
                    Math.round((m.count / letterMax) * 44),
                  );
                  return (
                    <div
                      key={m.periodMonth}
                      className="flex flex-col items-center gap-1"
                    >
                      <span className="text-[10px] font-semibold text-slate-700">
                        {m.count}
                      </span>
                      <div
                        className="w-6 rounded-t bg-[#38BDF8]"
                        style={{ height: `${barHeight}px` }}
                      />
                      <span>{m.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="text-[10px] text-slate-400 text-center mt-1">
              Employee Documents / Letters
            </div>
          </div>

          {/* 5. Mobile App Users (Col span 4) */}
          <div className="lg:col-span-4 rounded border border-[#E2E8F0] bg-white p-3.5 shadow-2xs">
            <div className="flex items-baseline gap-2">
              <span className="text-[24px] font-bold text-slate-900 leading-tight">
                {isLoading ? "—" : mobileActive}
              </span>
              <span className="text-[11px] text-slate-400">
                {stats?.mobileAppUsers.hasTelemetry
                  ? formatPctDelta(stats.mobileAppUsers.pctVsPreviousMonth).text
                  : "Telemetry not collected"}
              </span>
            </div>
            <div className="text-[12px] font-medium text-slate-700 mb-3">
              Mobile App Users
            </div>

            <div className="flex items-center gap-4">
              <div className="relative h-20 w-20 shrink-0">
                <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                  <circle
                    cx="18"
                    cy="18"
                    r="15.9155"
                    fill="none"
                    stroke="#F1F5F9"
                    strokeWidth="3.8"
                  />
                  {mobilePct > 0 && (
                    <circle
                      cx="18"
                      cy="18"
                      r="15.9155"
                      fill="none"
                      stroke="#C084FC"
                      strokeWidth="3.8"
                      strokeDasharray={`${mobilePct} ${100 - mobilePct}`}
                      strokeDashoffset="0"
                    />
                  )}
                </svg>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-800">
                  {isLoading ? "—" : `${mobileActive} out of ${mobileTotal}`}
                </div>
                <div className="text-[11px] text-slate-500 leading-tight mt-0.5">
                  {stats?.mobileAppUsers.hasTelemetry
                    ? "employees are using the ESS mobile app"
                    : "ESS mobile app registration telemetry is not yet tracked."}
                </div>
                <Link
                  href="/admin/employee/main/directory"
                  className="mt-2 inline-block text-xs font-medium text-[#0284C7] hover:underline"
                >
                  View Directory
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Level 5: Employee Lifecycle Feeds ── */}
      <div className="mx-4 sm:mx-8 mt-4 pb-12 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Card A: New Joiners for Last 1 Month */}
          <div className="rounded border border-[#E2E8F0] bg-white p-3.5 shadow-2xs flex flex-col justify-between min-h-[170px]">
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-[13px] font-semibold text-slate-800">
                  New Joiners for Last 1 Month
                </span>
                <Link
                  href="/admin/employee/admin-ops/add-employee"
                  className="text-xs font-medium text-[#0284C7] hover:underline"
                >
                  Add
                </Link>
              </div>

              {isLoading ? (
                <div className="py-6 flex justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-[#0284C7]" />
                </div>
              ) : (stats?.lifecycleFeeds.newJoiners.length ?? 0) === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-center">
                  <Package className="h-10 w-10 text-slate-300 stroke-[1.2]" />
                  <span className="mt-2 text-xs text-slate-500">
                    No new joiners in this 30-day window.
                  </span>
                </div>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {stats?.lifecycleFeeds.newJoiners.map((emp) => (
                    <div
                      key={emp._id}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-slate-600 font-bold text-xs">
                          {getInitials(emp.name)}
                        </div>
                        <div>
                          <div className="text-[13px] font-medium text-slate-900">
                            {emp.name}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            ({emp.employeeNo})
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {emp.joiningDate}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Card B: Upcoming Birthdays for a week */}
          <div className="rounded border border-[#E2E8F0] bg-white p-3.5 shadow-2xs flex flex-col justify-between min-h-[170px]">
            <div>
              <div className="pb-2 border-b border-slate-100 text-[13px] font-semibold text-slate-800">
                Upcoming Birthdays for a week
              </div>

              {isLoading ? (
                <div className="py-6 flex justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-[#0284C7]" />
                </div>
              ) : (stats?.lifecycleFeeds.upcomingBirthdays.length ?? 0) ===
                0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-center">
                  <Package className="h-10 w-10 text-slate-300 stroke-[1.2]" />
                  <span className="mt-2 text-xs text-slate-500">
                    No upcoming birthdays in the next 7 days.
                  </span>
                </div>
              ) : (
                <div className="mt-2.5 space-y-2">
                  {stats?.lifecycleFeeds.upcomingBirthdays.map((emp) => (
                    <div
                      key={emp._id}
                      className="flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-500 font-semibold text-[10px]">
                          {getInitials(emp.name)}
                        </div>
                        <div>
                          <div className="font-medium text-slate-900 truncate max-w-[170px]">
                            {emp.name}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            ({emp.employeeNo})
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] text-slate-500">
                        {emp.date}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Card C: Confirmation due for next 1 Month */}
          <div className="rounded border border-[#E2E8F0] bg-white p-3.5 shadow-2xs flex flex-col justify-between min-h-[170px]">
            <div>
              <div className="pb-2 border-b border-slate-100 text-[13px] font-semibold text-slate-800">
                Confirmation due for next 1 Month
              </div>

              {isLoading ? (
                <div className="py-6 flex justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-[#0284C7]" />
                </div>
              ) : (stats?.lifecycleFeeds.confirmationsDue.length ?? 0) === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-center">
                  <Package className="h-10 w-10 text-slate-300 stroke-[1.2]" />
                  <span className="mt-2 text-xs text-slate-500">
                    No employee confirmation is pending.
                  </span>
                </div>
              ) : (
                <div className="mt-2.5 space-y-2">
                  {stats?.lifecycleFeeds.confirmationsDue.map((item) => (
                    <div
                      key={item._id}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="font-medium text-slate-900">
                        {item.name}
                      </span>
                      <span className="text-slate-500">{item.dueDate}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Card D: Resigned Employees for Last 1 Month */}
          <div className="rounded border border-[#E2E8F0] bg-white p-3.5 shadow-2xs flex flex-col justify-between min-h-[170px]">
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-[13px] font-semibold text-slate-800">
                  Resigned Employees for Last 1 Month
                </span>
                <Link
                  href="/admin/employee/main/directory"
                  className="text-xs font-medium text-[#0284C7] hover:underline"
                >
                  View
                </Link>
              </div>

              {isLoading ? (
                <div className="py-6 flex justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-[#0284C7]" />
                </div>
              ) : (stats?.lifecycleFeeds.resignedEmployees.length ?? 0) ===
                0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-center">
                  <Package className="h-10 w-10 text-slate-300 stroke-[1.2]" />
                  <span className="mt-2 text-xs text-slate-500">
                    No employee resignation to show.
                  </span>
                </div>
              ) : (
                <div className="mt-2.5 space-y-2">
                  {stats?.lifecycleFeeds.resignedEmployees.map((item) => (
                    <div
                      key={item._id}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="font-medium text-slate-900">
                        {item.name}
                      </span>
                      <span className="text-slate-500">
                        {item.lastWorkingDate}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Card E: Joining Anniversary for a week */}
          <div className="rounded border border-[#E2E8F0] bg-white p-3.5 shadow-2xs flex flex-col justify-between min-h-[170px]">
            <div>
              <div className="pb-2 border-b border-slate-100 text-[13px] font-semibold text-slate-800">
                Joining Anniversary for a week
              </div>

              {isLoading ? (
                <div className="py-6 flex justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-[#0284C7]" />
                </div>
              ) : (stats?.lifecycleFeeds.joiningAnniversaries.length ?? 0) ===
                0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-center">
                  <Package className="h-10 w-10 text-slate-300 stroke-[1.2]" />
                  <span className="mt-2 text-xs text-slate-500">
                    No joining anniversary to show.
                  </span>
                </div>
              ) : (
                <div className="mt-2.5 space-y-2">
                  {stats?.lifecycleFeeds.joiningAnniversaries.map((item) => (
                    <div
                      key={item._id}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="font-medium text-slate-900">
                        {item.name}
                      </span>
                      <span className="text-slate-500">
                        {item.tenureYears} yr(s)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
