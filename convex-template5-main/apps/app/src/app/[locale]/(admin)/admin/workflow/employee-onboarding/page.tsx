"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { Filter, Search, UserPlus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { WorkflowHeader } from "../workflow-header";

export default function EmployeeOnboardingWorkflowPage() {
  const { current: workspaceId } = useWorkspace();
  const [tab, setTab] = useState<"active" | "closed">("active");
  const [search, setSearch] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [empStatus, setEmpStatus] = useState("All");
  const [onboardingStatus, setOnboardingStatus] = useState("All");

  const requests = useQuery(
    api.workflowEngine.listWorkflowRequests,
    workspaceId
      ? {
          workspaceId,
          module: "onboarding",
          statusTab: tab === "active" ? "pending" : "completed",
          search: search || undefined,
        }
      : "skip",
  );

  const count = requests?.length ?? 0;

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <WorkflowHeader
        currentModule="employee-onboarding"
        currentPageTitle="Employee Onboarding"
      />

      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-16">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Link href="/admin" className="hover:text-slate-800">
            Home
          </Link>
          <span>&gt;</span>
          <span className="font-semibold text-slate-900">
            Employee Onboarding
          </span>
        </div>

        <div className="flex items-center gap-6 border-b border-slate-200 text-xs font-medium">
          <button
            type="button"
            onClick={() => setTab("active")}
            className={`pb-2.5 border-b-2 cursor-pointer ${
              tab === "active"
                ? "border-sky-600 text-sky-700 font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Active ({tab === "active" ? count : 0})
          </button>
          <button
            type="button"
            onClick={() => setTab("closed")}
            className={`pb-2.5 border-b-2 cursor-pointer ${
              tab === "closed"
                ? "border-sky-600 text-sky-700 font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Closed ({tab === "closed" ? count : 0})
          </button>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2">
            <div className="relative w-64">
              <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search Employee"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs outline-none focus:border-sky-500"
              />
            </div>
            <button
              type="button"
              onClick={() => setFilterOpen(!filterOpen)}
              className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Filter className="h-3.5 w-3.5" />
              <span>Filter</span>
            </button>
          </div>

          {filterOpen && (
            <div className="rounded border border-slate-200 bg-slate-50/70 p-4 flex flex-wrap items-end gap-4 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">
                  Employee Status
                </label>
                <select
                  value={empStatus}
                  onChange={(e) => setEmpStatus(e.target.value)}
                  className="rounded border border-slate-300 bg-white px-3 py-1.5 outline-none"
                >
                  <option value="All">All</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-500 mb-1">
                  Onboarding Status
                </label>
                <select
                  value={onboardingStatus}
                  onChange={(e) => setOnboardingStatus(e.target.value)}
                  className="rounded border border-slate-300 bg-white px-3 py-1.5 outline-none"
                >
                  <option value="All">All</option>
                  <option value="Pending">Pending</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEmpStatus("All");
                  setOnboardingStatus("All");
                }}
                className="rounded border border-slate-300 bg-white px-3 py-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Reset
              </button>
            </div>
          )}

          {count === 0 ? (
            <div className="py-12 text-center space-y-2">
              <UserPlus className="mx-auto h-8 w-8 text-slate-300" />
              <div className="text-xs font-medium text-slate-600">
                Hey, you have no onboarding records to view
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto rounded border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Employee</th>
                    <th className="px-3 py-2.5 font-semibold">Request No.</th>
                    <th className="px-3 py-2.5 font-semibold">Currently With</th>
                    <th className="px-3 py-2.5 font-semibold">Status</th>
                    <th className="px-3 py-2.5 font-semibold">Submitted On</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(requests ?? []).map((r) => (
                    <tr key={r._id}>
                      <td className="px-3 py-2.5 font-medium">{r.employeeName}</td>
                      <td className="px-3 py-2.5">{r.requestNumber}</td>
                      <td className="px-3 py-2.5">{r.currentReviewerName}</td>
                      <td className="px-3 py-2.5 uppercase">{r.status}</td>
                      <td className="px-3 py-2.5">
                        {new Date(r.submittedAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
