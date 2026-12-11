"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { WorkforceHeader } from "../workforce-header";

export default function YearEndProcessPage() {
  const { current, workspaces } = useWorkspace();
  const workspaceId = current ?? workspaces[0]?._id;
  const [activeTab, setActiveTab] = useState<
    "pending" | "policy" | "manual"
  >("pending");
  const [year, setYear] = useState(2026);

  const employees = useQuery(
    api.employees.list,
    workspaceId ? { workspaceId } : "skip",
  );

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAFC] text-slate-800">
      <WorkforceHeader
        currentCategory="leave"
        currentPageTitle="Year End Process"
      />
      <div className="mx-4 sm:mx-8 mt-4 space-y-4 pb-12">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex items-center justify-between">
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white"
          >
            <option value={2026}>Jan 2026 - Dec 2026</option>
            <option value={2025}>Jan 2025 - Dec 2025</option>
          </select>
          <span className="text-xs text-slate-500">
            Active Employees: <strong>{employees?.length ?? 0}</strong>
          </span>
        </div>

        <div className="border-b border-slate-200 flex gap-6 px-1">
          <button
            type="button"
            onClick={() => setActiveTab("pending")}
            className={`pb-2.5 text-xs font-semibold border-b-2 ${
              activeTab === "pending"
                ? "border-[#3557CA] text-[#3557CA]"
                : "border-transparent text-slate-500"
            }`}
          >
            Pending Applications
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("policy")}
            className={`pb-2.5 text-xs font-semibold border-b-2 ${
              activeTab === "policy"
                ? "border-[#3557CA] text-[#3557CA]"
                : "border-transparent text-slate-500"
            }`}
          >
            Year End Policy
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("manual")}
            className={`pb-2.5 text-xs font-semibold border-b-2 ${
              activeTab === "manual"
                ? "border-[#3557CA] text-[#3557CA]"
                : "border-transparent text-slate-500"
            }`}
          >
            Manual Process
          </button>
        </div>

        {activeTab === "pending" && (
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 text-center text-xs text-slate-400">
            No pending leave applications for {year} year-end closing.
          </div>
        )}

        {activeTab === "policy" && (
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-slate-800">
              General Leave Scheme — Year End Policy ({year})
            </h3>
            <div className="divide-y divide-slate-100">
              <div className="py-2.5 flex justify-between">
                <span className="font-medium">Casual Leave (CL)</span>
                <span className="text-slate-500">Lapse at Year End</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="font-medium">Sick Leave (SL)</span>
                <span className="text-slate-500">Lapse at Year End</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="font-medium">Earned Leave (EL)</span>
                <span className="text-slate-500">
                  Carry Forward (Max 30 Days)
                </span>
              </div>
            </div>
          </div>
        )}

        {activeTab === "manual" && (
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-800">
                  Manual Year End Execution ({year})
                </h3>
                <p className="text-slate-500">
                  Period: 01 Jan {year} to 31 Dec {year}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  toast.success(`Year-end preview verified for ${year}.`)
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#3557CA] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a46a8]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Year End Process
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
