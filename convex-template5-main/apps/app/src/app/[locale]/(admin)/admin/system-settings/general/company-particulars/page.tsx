"use client";

import { useState } from "react";
import { FilterSelect } from "../../../payroll/_components/payroll-parity-ui";
import { HelpStrip } from "../../../_hr-kit/hr-kit";
import { RecordTable } from "../../_parity/record-table";

const TABS = ["Company", "Contractor"] as const;

export default function CompanyParticularsPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Company");
  const [status, setStatus] = useState("active");
  return (
    <>
      <HelpStrip
        explore={
          <>
            Explore greytHR by <span className="text-sky-600">Help-Doc</span>,
            watching <span className="text-sky-600">How-to Videos</span> and{" "}
            <span className="text-sky-600">FAQ</span>.
          </>
        }
      >
        <p>
          The Company Particulars page enables you to set up and manage
          information about the Company, Principal Employer, Establishment, and
          Contractor.
        </p>
      </HelpStrip>
      <div className="flex gap-1 border-b border-[#E4E7EC] text-xs">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2 ${tab === t ? "border border-b-white border-[#E4E7EC] bg-white -mb-px text-slate-800" : "text-sky-600"}`}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="flex items-center">
        <FilterSelect
          label="Status"
          value={status}
          onChange={setStatus}
          options={[
            { value: "active", label: "Active" },
            { value: "inactive", label: "Inactive" },
            { value: "all", label: "All" },
          ]}
        />
      </div>
      <RecordTable
        key={tab}
        kind={`settings.general.company-particulars.${tab.toLowerCase()}`}
        cols={[
          { key: "name", label: "Name" },
          { key: "code", label: "Code" },
          { key: "address", label: "Address" },
          { key: "status", label: "Status", options: ["Active", "Inactive"] },
        ]}
        filter={(r) => status === "all" || r.status?.toLowerCase() === status}
      />
    </>
  );
}
