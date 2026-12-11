"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import type { Doc } from "@v1/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { ArrowLeft, Inbox, Sparkles, Table2 } from "lucide-react";
import { useState } from "react";
import {
  btnPrimary,
  card,
  EmptyRows,
  HrPage,
  thRow,
} from "../../_hr-kit/hr-kit";
import { ReportsHeader } from "../reports-header";

type Employee = Doc<"employees">;
interface Template {
  title: string;
  desc: string;
  tint: string;
  columns: [string, (e: Employee) => string | undefined][];
}

// Columns as in greytHR's gallery templates; blank where IndiaPay has no such field.
const TEMPLATES: Template[] = [
  {
    title: "All Employee Info",
    desc: "Get all info related to employees",
    tint: "from-emerald-50 text-emerald-600",
    columns: [
      ["Employee No", (e) => e.employeeIdNumber],
      ["Employee Name", (e) => `${e.firstName} ${e.lastName}`],
      ["Gender", () => undefined],
      ["Manager Name", () => undefined],
      ["Employee Personal Email", () => undefined],
      ["Contact No.", (e) => e.phone],
      ["Employee Age", () => undefined],
      ["Onboarding Status", () => undefined],
    ],
  },
  {
    title: "Payroll Anomaly Info",
    desc: "View key payroll and statutory details",
    tint: "from-rose-50 text-rose-500",
    columns: [
      ["Employee Name", (e) => `${e.firstName} ${e.lastName}`],
      ["Employee Number", (e) => e.employeeIdNumber],
      ["Date Of Birth", () => undefined],
      [
        "Is PF Eligible",
        (e) =>
          e.isPfMember === undefined ? undefined : e.isPfMember ? "Yes" : "No",
      ],
      ["PF Number", (e) => e.pfMemberId],
    ],
  },
];

export default function AnalyticsHubPage() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const [open, setOpen] = useState<Template | null>(null);
  const [tab, setTab] = useState<"All" | "Starred">("All");
  const employees = useQuery(
    api.employees.list,
    open && ws ? { workspaceId: ws } : "skip",
  );

  return (
    <HrPage header={<ReportsHeader currentPageTitle="Advanced Analytics Hub" />}>
      {open ? (
        <div className={`${card} flex flex-col`}>
          <div className="flex items-center gap-2 px-4 py-3 text-sm text-slate-800">
            <button
              type="button"
              aria-label="Back"
              onClick={() => setOpen(null)}
              className="text-slate-500 hover:text-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            {open.title}
          </div>
          <div className="overflow-x-auto">
            {employees === undefined ? (
              <EmptyRows title="Loading..." />
            ) : employees.length === 0 ? (
              <EmptyRows title="No records to view" />
            ) : (
              <table className="w-full text-left text-xs">
                <thead className={thRow}>
                  <tr>
                    {open.columns.map(([h]) => (
                      <th key={h} className="whitespace-nowrap px-4 py-2.5">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC]">
                  {employees.map((e) => (
                    <tr key={e._id}>
                      {open.columns.map(([h, get]) => (
                        <td key={h} className="whitespace-nowrap px-4 py-3">
                          {get(e) ?? ""}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div className="flex justify-end gap-3 border-t border-[#E4E7EC] px-4 py-2.5">
            <button
              type="button"
              onClick={() => setOpen(null)}
              className="text-xs text-[#3B5BDB] hover:underline"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled
              title="Not available yet"
              className={`${btnPrimary} rounded-full`}
            >
              Save a Copy
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between rounded border border-[#E4E7EC] bg-gradient-to-r from-[#F3F0FF] to-[#EEF6FF] px-4 py-2.5 text-xs text-slate-700">
            <span className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-500" />
              Discover insights and create custom reports to drive smarter
              decisions.
            </span>
            <span className="flex gap-2">
              <button
                type="button"
                disabled
                title="Not available yet"
                className="rounded-full border border-rose-300 bg-white px-3 py-1.5 text-rose-500 disabled:opacity-60"
              >
                Create with Navos
              </button>
              <button
                type="button"
                disabled
                title="Not available yet"
                className={`${btnPrimary} rounded-full`}
              >
                Create Report
              </button>
            </span>
          </div>

          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-700">
              Reports Gallery
            </h2>
            <div className="flex flex-wrap gap-4">
              {TEMPLATES.map((t) => (
                <button
                  key={t.title}
                  type="button"
                  onClick={() => setOpen(t)}
                  className={`relative h-36 w-60 rounded border border-[#E4E7EC] bg-gradient-to-br ${t.tint} to-white p-3 text-left hover:shadow`}
                >
                  <Table2 className="absolute right-4 top-4 h-10 w-10 stroke-1" />
                  <span className="absolute bottom-3 left-3 right-3">
                    <span className="block text-xs font-medium text-slate-800">
                      {t.title}
                    </span>
                    <span className="mt-1 block text-[11px] text-slate-500">
                      {t.desc}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-3 border-t border-[#E4E7EC] pt-4">
            <h2 className="text-sm font-semibold text-slate-700">
              My Workspace
            </h2>
            <div className="flex gap-6 border-b border-[#E4E7EC] text-xs">
              {(["All", "Starred"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`-mb-px pb-2 ${tab === t ? "border-b-2 border-[#3B5BDB] text-[#3B5BDB]" : "text-slate-600"}`}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="flex flex-col items-center gap-1 py-16 text-center">
              <Inbox className="h-14 w-14 stroke-1 text-violet-400" />
              <p className="text-sm text-slate-700">No Reports Yet</p>
              <p className="text-xs text-slate-500">
                Any reports you create will appear here.
              </p>
            </div>
          </section>
        </>
      )}
    </HrPage>
  );
}
