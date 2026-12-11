"use client";

import { HelpStrip } from "../../../_hr-kit/hr-kit";
import { RecordsTable } from "../_records";

export default function LookupTablesPage() {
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
          You can use the payroll Lookup Tables page to update payroll component
          values based on certain conditions. The lookups can either be for
          various employee categories (location, department, etc.) or be
          slab-based.
        </p>
      </HelpStrip>
      <div className="w-4/5">
        <RecordsTable
          kind="settings.payroll.lookup-tables"
          fields={[
            { key: "name", label: "Lookup Name" },
            { key: "component", label: "Pay Component" },
            {
              key: "basedOn",
              label: "Based On",
              options: ["Category", "Slab"],
            },
            { key: "description", label: "Description" },
          ]}
        />
      </div>
    </>
  );
}
