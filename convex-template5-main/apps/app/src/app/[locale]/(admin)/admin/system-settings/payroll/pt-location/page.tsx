"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import { FilterSelect } from "../../../payroll/_components/payroll-parity-ui";
import { HelpStrip } from "../../../_hr-kit/hr-kit";
import { useRecords } from "../../_parity/ui";
import { RecordsTable } from "../_records";

export default function PtLocationPage() {
  const [location, setLocation] = useState("all");
  const [status, setStatus] = useState("all");
  const states = useQuery(api.systemSettings.getStates, { country: "India" });
  const { rows } = useRecords<{ location?: string }>(
    "settings.payroll.pt-location",
  );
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
          The Profession Tax Location page enables you to map a location to a
          specified state or Profession Tax slab. You can also exclude your
          profession tax locations from Profession Tax.
        </p>
      </HelpStrip>
      <div className="flex gap-2">
        <FilterSelect
          label="Location"
          value={location}
          onChange={setLocation}
          options={[
            { value: "all", label: "All" },
            ...(rows ?? []).map((r) => ({
              value: r.data.location ?? "",
              label: r.data.location ?? "",
            })),
          ]}
        />
        <FilterSelect
          label="Status"
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: "All" },
            { value: "mapped", label: "Mapped" },
            { value: "unmapped", label: "UnMapped" },
          ]}
        />
      </div>
      <div className="w-4/5">
        <RecordsTable
          kind="settings.payroll.pt-location"
          fields={[
            { key: "location", label: "Location" },
            {
              key: "state",
              label: "State",
              options: (states ?? [])
                .filter((s) => s.ptApplicable)
                .map((s) => s.stateCode),
            },
            {
              key: "excludeFromPt",
              label: "Exclude From PT",
              options: ["No", "Yes"],
            },
          ]}
          filter={(r) =>
            (location === "all" || r.location === location) &&
            (status === "all" || (status === "mapped") === Boolean(r.state))
          }
        />
      </div>
    </>
  );
}
