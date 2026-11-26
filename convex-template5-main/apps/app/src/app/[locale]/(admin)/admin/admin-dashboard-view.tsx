"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Id } from "@v1/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import {
  AlertCircle,
  BarChart2,
  Calendar,
  ChevronDown,
  Clock,
  Edit,
  Inbox,
  Loader2,
  PieChart,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
} from "lucide-react";
import React, { useState } from "react";

interface AdminDashboardViewProps {
  activeCount?: number;
  workspaceId?: Id<"workspaces">;
}

export function AdminDashboardView({
  activeCount,
  workspaceId: propWorkspaceId,
}: AdminDashboardViewProps) {
  const { current, workspaces } = useWorkspace();
  const effectiveWorkspaceId =
    propWorkspaceId ?? current ?? workspaces[0]?._id;

  const [monthsRange, setMonthsRange] = useState<number>(12);
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>("All");

  // Fetch real computed analytics from Convex
  const analytics = useQuery(
    api.dashboard.adminAnalytics,
    effectiveWorkspaceId
      ? {
          workspaceId: effectiveWorkspaceId as Id<"workspaces">,
          monthsCount: monthsRange,
        }
      : "skip",
  );

  const isLoading = analytics === undefined;

  // Empty state renderer for dashlets without data
  const renderEmptyDashlet = (title: string, message: string) => (
    <div className="flex h-[150px] flex-col items-center justify-center text-center p-4">
      <Inbox className="h-7 w-7 text-slate-300 mb-1" />
      <p className="text-xs font-medium text-slate-600">{title}</p>
      <p className="text-[11px] text-slate-400 mt-0.5">{message}</p>
    </div>
  );

  return (
    <div className="w-full bg-[#f8fafc] px-4 py-3 select-none text-[#333]">
      {/* Top action & filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3 pb-2 border-b border-[#e2e8f0]">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-700">
            Workforce Analytics Range:
          </span>
          <select
            value={monthsRange}
            onChange={(e) => setMonthsRange(Number(e.target.value))}
            className="rounded border border-[#cbd5e1] bg-white px-2.5 py-1 text-xs text-slate-700 focus:outline-hidden focus:ring-1 focus:ring-blue-500 shadow-2xs"
          >
            <option value={6}>Last 6 Months</option>
            <option value={12}>Last 12 Months (Annual)</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          {isLoading && (
            <span className="flex items-center gap-1.5 text-xs text-slate-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
              Syncing IndiaPay records...
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 rounded border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live Convex Data Source
          </span>
        </div>
      </div>

      {/* Grid of Dashlets */}
      <div className="space-y-4">
        {/* ROW 1: Years In Service Distribution (Left) & Additions & Attrition (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Card 1: Years In Service Distribution */}
          <div className="rounded border border-[#e2e8f0] bg-white p-3.5 shadow-2xs">
            <div className="flex items-center justify-between border-b border-[#f1f5f9] pb-2">
              <div className="text-[14px] font-semibold text-[#0d6efd]">
                Years In Service Distribution
              </div>
              <span className="text-[11px] text-slate-400">
                Active Employees
              </span>
            </div>

            {isLoading ? (
              <div className="h-[160px] flex items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
              </div>
            ) : !analytics?.yearsInService ||
              analytics.yearsInService.every((b) => b.count === 0) ? (
              renderEmptyDashlet(
                "No Tenure Data",
                "Employee joining dates are required to calculate tenure buckets.",
              )
            ) : (
              <div className="pt-2">
                <div className="text-[11px] text-slate-500 mb-1">
                  <span className="font-semibold text-slate-600">Years</span>
                </div>
                {/* Responsive dynamic SVG bar chart */}
                <div className="relative h-[160px] w-full">
                  {(() => {
                    const maxVal = Math.max(
                      ...analytics.yearsInService.map((d) => d.count),
                      1,
                    );
                    const yMax = Math.ceil(maxVal * 1.25);
                    const items = analytics.yearsInService;
                    const chartW = 540;
                    const chartH = 120;

                    return (
                      <svg
                        viewBox="0 0 600 160"
                        className="w-full h-full"
                        preserveAspectRatio="none"
                      >
                        {/* Horizontal grid lines */}
                        {[0, 0.25, 0.5, 0.75, 1].map((pct, idx) => {
                          const y = 20 + chartH * (1 - pct);
                          const val = Math.round(yMax * pct);
                          return (
                            <g key={pct}>
                              <line
                                x1="40"
                                y1={y}
                                x2="580"
                                y2={y}
                                stroke={idx === 0 ? "#cbd5e1" : "#f1f5f9"}
                                strokeWidth="1"
                              />
                              <text
                                x="32"
                                y={y + 3}
                                fontSize="10"
                                fill="#94a3b8"
                                textAnchor="end"
                              >
                                {val}
                              </text>
                            </g>
                          );
                        })}

                        {/* Bars / Connected Line */}
                        {items.map((it, idx) => {
                          const step = chartW / (items.length || 1);
                          const cx = 50 + idx * step + step / 2;
                          const barH = (it.count / (yMax || 1)) * chartH;
                          const cy = 20 + chartH - barH;

                          return (
                            <g key={it.bucket}>
                              {/* Pillar bar */}
                              <rect
                                x={cx - 16}
                                y={cy}
                                width="32"
                                height={barH}
                                fill="#17a2b8"
                                rx="2"
                                opacity="0.9"
                              />
                              <text
                                x={cx}
                                y={cy - 5}
                                fontSize="11"
                                fontWeight="bold"
                                fill="#334155"
                                textAnchor="middle"
                              >
                                {it.count}
                              </text>
                              {/* Bucket label */}
                              <text
                                x={cx}
                                y="154"
                                fontSize="10"
                                fill="#64748b"
                                textAnchor="middle"
                              >
                                {it.bucket}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    );
                  })()}
                </div>
                <div className="text-center text-[11px] text-slate-500 mt-1">
                  Tenure Range (Years)
                </div>
              </div>
            )}
          </div>

          {/* Card 2: Additions & Attrition */}
          <div className="rounded border border-[#e2e8f0] bg-white p-3.5 shadow-2xs">
            <div className="flex items-center justify-between border-b border-[#f1f5f9] pb-2">
              <div className="text-[14px] font-semibold text-[#0d6efd]">
                Additions &amp; Attrition
              </div>
              <span className="text-[11px] text-slate-400">
                Monthly Employee Movement
              </span>
            </div>

            {isLoading ? (
              <div className="h-[160px] flex items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
              </div>
            ) : !analytics?.additionsAndAttrition ||
              analytics.additionsAndAttrition.length === 0 ? (
              renderEmptyDashlet(
                "No Movement Records",
                "No additions or separations recorded for this workspace.",
              )
            ) : (
              <div className="pt-2">
                <div className="text-[11px] text-slate-500 mb-1">
                  {analytics.additionsAndAttrition[0]?.monthKey} to{" "}
                  {
                    analytics.additionsAndAttrition[
                      analytics.additionsAndAttrition.length - 1
                    ]?.monthKey
                  }
                </div>
                <div className="relative h-[160px] w-full">
                  {(() => {
                    const data = analytics.additionsAndAttrition;
                    const maxVal = Math.max(
                      ...data.map((d) => Math.max(d.joined, d.resigned)),
                      1,
                    );
                    const yMax = Math.ceil(maxVal * 1.25);
                    const chartW = 520;
                    const chartH = 110;

                    return (
                      <svg
                        viewBox="0 0 600 160"
                        className="w-full h-full"
                        preserveAspectRatio="none"
                      >
                        {/* Grid */}
                        {[0, 0.5, 1].map((pct, idx) => {
                          const y = 20 + chartH * (1 - pct);
                          const val = Math.round(yMax * pct);
                          return (
                            <g key={pct}>
                              <line
                                x1="30"
                                y1={y}
                                x2="580"
                                y2={y}
                                stroke={idx === 0 ? "#cbd5e1" : "#f1f5f9"}
                                strokeWidth="1"
                              />
                              <text
                                x="24"
                                y={y + 3}
                                fontSize="10"
                                fill="#94a3b8"
                                textAnchor="end"
                              >
                                {val}
                              </text>
                            </g>
                          );
                        })}

                        {/* Joined Line */}
                        {data.length > 1 && (
                          <polyline
                            fill="none"
                            stroke="#0284c7"
                            strokeWidth="2"
                            points={data
                              .map((d, i) => {
                                const step = chartW / (data.length - 1);
                                const x = 40 + i * step;
                                const y =
                                  20 +
                                  chartH -
                                  (d.joined / (yMax || 1)) * chartH;
                                return `${x},${y}`;
                              })
                              .join(" ")}
                          />
                        )}

                        {/* Resigned Line */}
                        {data.length > 1 && (
                          <polyline
                            fill="none"
                            stroke="#e11d48"
                            strokeWidth="1.5"
                            strokeDasharray="4 2"
                            points={data
                              .map((d, i) => {
                                const step = chartW / (data.length - 1);
                                const x = 40 + i * step;
                                const y =
                                  20 +
                                  chartH -
                                  (d.resigned / (yMax || 1)) * chartH;
                                return `${x},${y}`;
                              })
                              .join(" ")}
                          />
                        )}

                        {/* Points & Labels */}
                        {data.map((d, i) => {
                          const step = chartW / (data.length - 1 || 1);
                          const x = 40 + i * step;
                          const yJoin =
                            20 + chartH - (d.joined / (yMax || 1)) * chartH;
                          const yResign =
                            20 + chartH - (d.resigned / (yMax || 1)) * chartH;

                          return (
                            <g key={d.monthKey}>
                              {/* Joined point */}
                              <circle
                                cx={x}
                                cy={yJoin}
                                r="3"
                                fill="#0284c7"
                              />
                              {d.joined > 0 && (
                                <text
                                  x={x}
                                  y={yJoin - 6}
                                  fontSize="9"
                                  fontWeight="bold"
                                  fill="#0284c7"
                                  textAnchor="middle"
                                >
                                  {d.joined}
                                </text>
                              )}

                              {/* Resigned point */}
                              <circle
                                cx={x}
                                cy={yResign}
                                r="2.5"
                                fill="#e11d48"
                              />
                              {d.resigned > 0 && (
                                <text
                                  x={x}
                                  y={yResign + 11}
                                  fontSize="9"
                                  fontWeight="bold"
                                  fill="#e11d48"
                                  textAnchor="middle"
                                >
                                  {d.resigned}
                                </text>
                              )}

                              {/* Month label */}
                              <text
                                x={x}
                                y="150"
                                fontSize="9"
                                fill="#64748b"
                                textAnchor="middle"
                              >
                                {d.monthLabel}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    );
                  })()}
                </div>
                {/* Legend */}
                <div className="flex items-center justify-center gap-4 text-[11px] text-slate-600 mt-1">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 bg-[#0284c7] inline-block rounded-xs" />{" "}
                    Joined ({analytics.headcount.newJoinersThisMonth} this month)
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 bg-[#e11d48] inline-block rounded-xs" />{" "}
                    Resigned ({analytics.headcount.separationsThisMonth} this
                    month)
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ROW 2: Employee Count By Location (Left) & Department Distribution (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Card 3: Employee Count By Location */}
          <div className="rounded border border-[#e2e8f0] bg-white p-3.5 shadow-2xs">
            <div className="flex items-center justify-between border-b border-[#f1f5f9] pb-2">
              <div className="text-[14px] font-semibold text-[#0d6efd]">
                Employee Count By Location
              </div>
              <span className="text-[11px] text-slate-400">Work Location</span>
            </div>

            {isLoading ? (
              <div className="h-[180px] flex items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
              </div>
            ) : !analytics?.locationDistribution ||
              analytics.locationDistribution.length === 0 ? (
              renderEmptyDashlet(
                "No Location Data",
                "No active employees found to group by location.",
              )
            ) : (
              <div className="pt-3">
                <div className="space-y-3">
                  {analytics.locationDistribution.map((loc) => {
                    const maxCount = Math.max(
                      ...analytics.locationDistribution.map((l) => l.count),
                      1,
                    );
                    const pct = Math.round((loc.count / maxCount) * 100);

                    return (
                      <div key={loc.location} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-slate-700">
                            {loc.location}
                          </span>
                          <span className="font-semibold text-cyan-800">
                            {loc.count} Employee{loc.count > 1 ? "s" : ""}
                          </span>
                        </div>
                        <div className="h-3 w-full bg-slate-100 rounded-xs overflow-hidden">
                          <div
                            className="h-full bg-cyan-700 rounded-xs transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Card 4: Department Distribution */}
          <div className="rounded border border-[#e2e8f0] bg-white p-3.5 shadow-2xs">
            <div className="flex items-center justify-between border-b border-[#f1f5f9] pb-2">
              <div className="text-[14px] font-semibold text-[#0d6efd]">
                Department Distribution
              </div>
              <span className="text-[11px] text-slate-400">
                Organization Structure
              </span>
            </div>

            {isLoading ? (
              <div className="h-[180px] flex items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
              </div>
            ) : !analytics?.departmentDistribution ||
              analytics.departmentDistribution.length === 0 ? (
              renderEmptyDashlet(
                "No Department Assignments",
                "Assign departments to employees to view departmental distribution.",
              )
            ) : (
              <div className="pt-3">
                <div className="space-y-2.5">
                  {analytics.departmentDistribution.map((dept, idx) => {
                    const colors = [
                      "bg-sky-500",
                      "bg-indigo-500",
                      "bg-emerald-500",
                      "bg-amber-500",
                      "bg-rose-500",
                      "bg-purple-500",
                    ];
                    const barColor = colors[idx % colors.length];

                    return (
                      <div key={dept.department} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-slate-700">
                            {dept.department}
                          </span>
                          <span className="text-slate-500">
                            {dept.count} ({dept.percentage}%)
                          </span>
                        </div>
                        <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${barColor} rounded-full transition-all duration-300`}
                            style={{ width: `${dept.percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ROW 3: Employment Status (Left) & Historical Employee Growth (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Card 5: Employment Status */}
          <div className="rounded border border-[#e2e8f0] bg-white p-3.5 shadow-2xs">
            <div className="flex items-center justify-between border-b border-[#f1f5f9] pb-2">
              <div className="text-[14px] font-semibold text-[#0d6efd]">
                Employment Status
              </div>
              <span className="text-[11px] text-slate-400">
                Active vs Separated
              </span>
            </div>

            {isLoading ? (
              <div className="h-[150px] flex items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
              </div>
            ) : !analytics?.statusDistribution ? (
              renderEmptyDashlet(
                "No Status Records",
                "Employment status records unavailable.",
              )
            ) : (
              <div className="pt-3 grid grid-cols-3 gap-3 text-center">
                <div className="p-3 bg-emerald-50/60 rounded border border-emerald-100">
                  <div className="text-xs font-medium text-emerald-700">
                    Active
                  </div>
                  <div className="text-2xl font-bold text-emerald-800 mt-1">
                    {analytics.headcount.active}
                  </div>
                  <div className="text-[10px] text-emerald-600 mt-0.5">
                    On Payroll
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded border border-slate-200">
                  <div className="text-xs font-medium text-slate-600">
                    Inactive
                  </div>
                  <div className="text-2xl font-bold text-slate-700 mt-1">
                    {analytics.headcount.inactive}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    Suspended / Hold
                  </div>
                </div>

                <div className="p-3 bg-rose-50/60 rounded border border-rose-100">
                  <div className="text-xs font-medium text-rose-700">
                    Separated
                  </div>
                  <div className="text-2xl font-bold text-rose-800 mt-1">
                    {analytics.statusDistribution.find(
                      (s) => s.status === "Separated",
                    )?.count ?? 0}
                  </div>
                  <div className="text-[10px] text-rose-600 mt-0.5">
                    FnF Complete
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Card 6: Historical Employee Growth */}
          <div className="rounded border border-[#e2e8f0] bg-white p-3.5 shadow-2xs">
            <div className="flex items-center justify-between border-b border-[#f1f5f9] pb-2">
              <div className="text-[14px] font-semibold text-[#0d6efd]">
                Employee Growth Trend
              </div>
              <span className="text-[11px] text-slate-400">
                Point-in-Time Headcount
              </span>
            </div>

            {isLoading ? (
              <div className="h-[150px] flex items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
              </div>
            ) : !analytics?.employeeGrowth ||
              analytics.employeeGrowth.length === 0 ? (
              renderEmptyDashlet(
                "No Historical Data",
                "Headcount history will populate over time as joiners are recorded.",
              )
            ) : (
              <div className="pt-2">
                <div className="relative h-[135px] w-full">
                  {(() => {
                    const data = analytics.employeeGrowth;
                    const maxVal = Math.max(
                      ...data.map((d) => d.headcount),
                      1,
                    );
                    const yMax = Math.ceil(maxVal * 1.2);
                    const chartW = 520;
                    const chartH = 95;

                    return (
                      <svg
                        viewBox="0 0 600 140"
                        className="w-full h-full"
                        preserveAspectRatio="none"
                      >
                        {/* Grid */}
                        {[0, 0.5, 1].map((pct, idx) => {
                          const y = 15 + chartH * (1 - pct);
                          const val = Math.round(yMax * pct);
                          return (
                            <g key={pct}>
                              <line
                                x1="30"
                                y1={y}
                                x2="580"
                                y2={y}
                                stroke={idx === 0 ? "#cbd5e1" : "#f1f5f9"}
                                strokeWidth="1"
                              />
                              <text
                                x="24"
                                y={y + 3}
                                fontSize="9"
                                fill="#94a3b8"
                                textAnchor="end"
                              >
                                {val}
                              </text>
                            </g>
                          );
                        })}

                        {/* Trend line */}
                        {data.length > 1 && (
                          <polyline
                            fill="none"
                            stroke="#0ea5e9"
                            strokeWidth="2.5"
                            points={data
                              .map((d, i) => {
                                const step = chartW / (data.length - 1);
                                const x = 40 + i * step;
                                const y =
                                  15 +
                                  chartH -
                                  (d.headcount / (yMax || 1)) * chartH;
                                return `${x},${y}`;
                              })
                              .join(" ")}
                          />
                        )}

                        {/* Points */}
                        {data.map((d, i) => {
                          const step = chartW / (data.length - 1 || 1);
                          const x = 40 + i * step;
                          const y =
                            15 +
                            chartH -
                            (d.headcount / (yMax || 1)) * chartH;

                          return (
                            <g key={d.monthKey}>
                              <circle cx={x} cy={y} r="3" fill="#0ea5e9" />
                              <text
                                x={x}
                                y={y - 5}
                                fontSize="9"
                                fontWeight="bold"
                                fill="#0369a1"
                                textAnchor="middle"
                              >
                                {d.headcount}
                              </text>
                              <text
                                x={x}
                                y="132"
                                fontSize="9"
                                fill="#64748b"
                                textAnchor="middle"
                              >
                                {d.monthLabel}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ROW 4: Last 6 Months Monthly CTC (From Real Finalized Payroll Runs) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-12 rounded border border-[#e2e8f0] bg-white p-3.5 shadow-2xs">
            <div className="flex items-center justify-between border-b border-[#f1f5f9] pb-2">
              <div className="text-[14px] font-semibold text-[#0d6efd]">
                Last 6 Months Gross Payroll CTC
              </div>
              <span className="text-[11px] text-slate-400">
                Finalized / Approved Payroll Runs Only
              </span>
            </div>

            {isLoading ? (
              <div className="h-[160px] flex items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
              </div>
            ) : !analytics?.last6MonthsCTC ||
              analytics.last6MonthsCTC.every((r) => r.grossCTC === 0) ? (
              renderEmptyDashlet(
                "No Finalized Payroll Runs",
                "Gross CTC trends will display once payroll runs are calculated and finalized.",
              )
            ) : (
              <div className="pt-3">
                <div className="relative h-[160px] w-full">
                  {(() => {
                    const data = analytics.last6MonthsCTC;
                    const maxCTC = Math.max(...data.map((d) => d.grossCTC), 1);
                    const yMax = Math.ceil(maxCTC * 1.25);
                    const chartW = 540;
                    const chartH = 110;

                    return (
                      <svg
                        viewBox="0 0 650 160"
                        className="w-full h-full"
                        preserveAspectRatio="none"
                      >
                        {[0, 0.5, 1].map((pct, idx) => {
                          const y = 20 + chartH * (1 - pct);
                          const val = Math.round(yMax * pct);
                          return (
                            <g key={pct}>
                              <line
                                x1="40"
                                y1={y}
                                x2="620"
                                y2={y}
                                stroke={idx === 0 ? "#cbd5e1" : "#f1f5f9"}
                                strokeWidth="1"
                              />
                              <text
                                x="34"
                                y={y + 3}
                                fontSize="9"
                                fill="#94a3b8"
                                textAnchor="end"
                              >
                                ₹{val.toLocaleString("en-IN")}
                              </text>
                            </g>
                          );
                        })}

                        {data.map((d, i) => {
                          const step = chartW / (data.length || 1);
                          const cx = 50 + i * step + step / 2;
                          const barH = (d.grossCTC / (yMax || 1)) * chartH;
                          const cy = 20 + chartH - barH;

                          return (
                            <g key={d.periodMonth}>
                              <rect
                                x={cx - 20}
                                y={cy}
                                width="40"
                                height={barH}
                                fill="#009688"
                                rx="2"
                              />
                              <text
                                x={cx}
                                y={cy - 5}
                                fontSize="9"
                                fontWeight="bold"
                                fill="#334155"
                                textAnchor="middle"
                              >
                                {d.grossCTC > 0
                                  ? `₹${Math.round(d.grossCTC).toLocaleString("en-IN")}`
                                  : "—"}
                              </text>
                              <text
                                x={cx}
                                y="150"
                                fontSize="10"
                                fill="#64748b"
                                textAnchor="middle"
                              >
                                {d.monthLabel}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ROW 5: Support Tickets (Left) & Top 5 Leave Takers (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Card 9: Helpdesk & Support Tickets */}
          <div className="rounded border border-[#e2e8f0] bg-white p-3.5 shadow-2xs">
            <div className="flex items-center justify-between border-b border-[#f1f5f9] pb-2">
              <div className="text-[14px] font-semibold text-[#0d6efd]">
                Support Tickets &amp; SLA
              </div>
              <span className="text-[11px] text-slate-400">
                Helpdesk Operations
              </span>
            </div>

            {isLoading ? (
              <div className="h-[140px] flex items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
              </div>
            ) : !analytics?.supportTickets ||
              analytics.supportTickets.total === 0 ? (
              renderEmptyDashlet(
                "No Tickets Logged",
                "No support tickets currently open for this workspace.",
              )
            ) : (
              <div className="pt-3 grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 bg-blue-50/50 rounded border border-blue-100">
                  <div className="text-[11px] text-blue-600 font-medium">
                    Total
                  </div>
                  <div className="text-xl font-bold text-blue-900 mt-1">
                    {analytics.supportTickets.total}
                  </div>
                </div>
                <div className="p-3 bg-amber-50/50 rounded border border-amber-100">
                  <div className="text-[11px] text-amber-600 font-medium">
                    Open / Active
                  </div>
                  <div className="text-xl font-bold text-amber-900 mt-1">
                    {analytics.supportTickets.open}
                  </div>
                </div>
                <div className="p-3 bg-emerald-50/50 rounded border border-emerald-100">
                  <div className="text-[11px] text-emerald-600 font-medium">
                    Resolved
                  </div>
                  <div className="text-xl font-bold text-emerald-900 mt-1">
                    {analytics.supportTickets.resolved}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Card 10: Top Leave Takers (Real Approved Leave Requests) */}
          <div className="rounded border border-[#e2e8f0] bg-white p-3.5 shadow-2xs">
            <div className="flex items-center justify-between border-b border-[#f1f5f9] pb-2">
              <div className="text-[14px] font-semibold text-[#0d6efd]">
                Top Leave Takers
              </div>
              <span className="text-[11px] text-slate-400">
                Approved &amp; Pending Days
              </span>
            </div>

            {isLoading ? (
              <div className="h-[140px] flex items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
              </div>
            ) : !analytics?.topLeaveTakers ||
              analytics.topLeaveTakers.length === 0 ? (
              renderEmptyDashlet(
                "No Leave Records",
                "No leave requests submitted in the active window.",
              )
            ) : (
              <div className="pt-2">
                <table className="w-full text-left text-xs border border-[#bce8f1] rounded overflow-hidden">
                  <thead>
                    <tr className="bg-[#d9edf7] text-[#31708f] border-b border-[#bce8f1]">
                      <th className="p-2 font-semibold">Emp No.</th>
                      <th className="p-2 font-semibold">Name</th>
                      <th className="p-2 font-semibold text-right">Days</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 bg-white">
                    {analytics.topLeaveTakers.map((row) => (
                      <tr key={row.employeeId} className="hover:bg-slate-50">
                        <td className="p-2 font-mono text-[11px] text-slate-600">
                          {row.empNo}
                        </td>
                        <td className="p-2 font-medium">{row.name}</td>
                        <td className="p-2 text-right font-bold text-slate-900">
                          {row.day}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* ROW 6: Upcoming Work Anniversaries (Real Employee Joining Dates) */}
        <div className="rounded border border-[#e2e8f0] bg-white p-3.5 shadow-2xs">
          <div className="flex items-center justify-between border-b border-[#f1f5f9] pb-2">
            <div className="text-[14px] font-semibold text-[#0d6efd] flex items-center gap-2">
              <Calendar className="h-4 w-4 text-blue-600" />
              Upcoming Work Anniversaries (Next 30 Days)
            </div>
            <span className="text-[11px] text-slate-400">Milestones</span>
          </div>
          {isLoading ? (
            <div className="h-[90px] flex items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
            </div>
          ) : !analytics?.upcomingWorkAnniversaries || analytics.upcomingWorkAnniversaries.length === 0 ? (
            renderEmptyDashlet(
              "No Upcoming Anniversaries",
              "No employee work anniversaries scheduled in the next 30 days.",
            )
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-3">
              {analytics.upcomingWorkAnniversaries.map((anniv, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded border border-blue-100 bg-blue-50/40 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-800">
                      {anniv.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Completing {anniv.tenureYears} Year
                      {anniv.tenureYears > 1 ? "s" : ""}
                    </p>
                  </div>
                  <span className="text-[10px] font-semibold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
                    in {anniv.daysUntil} day{anniv.daysUntil !== 1 ? "s" : ""}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
