"use client";

import { useState } from "react";
import { HelpStrip, HrPage } from "../../_hr-kit/hr-kit";
import { RecordsTable } from "../../_hr-kit/records-table";
import { WorkforceHeader } from "../workforce-header";

const TYPES = ["Casual Leave", "Sick Leave", "Earned Leave", "Unpaid Leave", "Restricted Holiday", "Comp Off"];
const BASE = [
  { key: "scheme", label: "Leave Scheme", options: ["General"], required: true },
  { key: "leaveType", label: "Leave Type", options: TYPES, required: true },
];
const REVIEWERS = [
  ...BASE,
  { key: "reviewer1", label: "Reviewer1", type: "employee" as const, required: true },
  { key: "reviewer2", label: "Reviewer2", type: "employee" as const },
];
const CONFIG = [
  ...BASE,
  {
    key: "policy",
    label: "Review Policy",
    options: ["Reporting Manager", "Reviewer1", "Reviewer1 then Reviewer2", "Any one Reviewer"],
    required: true,
  },
];

export default function LeaveTypeReviewerPage() {
  const thisYear = new Date().getFullYear();
  const [tab, setTab] = useState<"reviewers" | "config">("reviewers");
  return (
    <HrPage header={<WorkforceHeader currentCategory="admin-tools" currentPageTitle="Leave Type Reviewer" />}>
      <HelpStrip
        explore={
          <>
            Explore the Leave Type Reviewer page with <span className="text-sky-600">Help-Doc</span> and{" "}
            <span className="text-sky-600">FAQs</span>.
          </>
        }
      >
        <p>
          The <b>Leave Type Reviewer</b> page lists the changes done to the default Leave Reviewer configuration. By
          default, an employee&apos;s Reporting Manager is the person who can review his Leave. In case you intend to
          override this configuration, you can do so by using the Leave Reviewer configuration.
        </p>
        <p>
          The Config tab displays the policy of Leave Review. Once this has been set up, the Reviewers tab indicates
          the specific people who can do the Review.
        </p>
      </HelpStrip>

      <div className="flex items-center justify-between">
        <label className="flex items-center gap-1 text-xs text-slate-600">
          Leave Scheme:
          <select aria-label="Leave Scheme" className="bg-transparent font-medium text-slate-800 outline-none">
            <option>All</option>
          </select>
        </label>
        <select aria-label="Leave Year" className="rounded border border-[#CBD5E0] bg-white px-2 py-1 text-xs">
          {[thisYear, thisYear - 1].map((y) => (
            <option key={y}>
              Jan {y} - Dec {y}
            </option>
          ))}
        </select>
      </div>

      <div className="flex border-b border-[#E4E7EC]">
        {(["reviewers", "config"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3 py-2 text-xs ${tab === t ? "border-b-2 border-[#3B5BDB] text-slate-900" : "text-[#3B5BDB]"}`}
          >
            {t === "reviewers" ? "Reviewers" : "Config"}
          </button>
        ))}
      </div>

      {tab === "reviewers" ? (
        <RecordsTable key="r" kind="leave.leave-type-reviewer.reviewers" fields={REVIEWERS} />
      ) : (
        <RecordsTable key="c" kind="leave.leave-type-reviewer.config" fields={CONFIG} />
      )}
    </HrPage>
  );
}
