"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import { HelpStrip } from "../../../_hr-kit/hr-kit";
import { useRecords } from "../../_parity/ui";
import { inputCls } from "../../_ui";
import { RecordsTable } from "../_records";

export default function PtSlabsPage() {
  const states = useQuery(api.systemSettings.getStates, { country: "India" });
  const [state, setState] = useState("");
  const [location, setLocation] = useState("");
  const locations = useRecords<{ location?: string; state?: string }>(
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
          The Profession Tax Slabs page lists all the Profession Tax slabs for
          various states across India. Select a State and an effective date to
          view the slabs.
        </p>
      </HelpStrip>
      <div className="flex gap-2 text-xs">
        <select
          aria-label="State"
          value={state}
          onChange={(e) => setState(e.target.value)}
          className={`${inputCls} w-40`}
        >
          <option value="">State: Please Select...</option>
          {(states ?? [])
            .filter((s) => s.ptApplicable)
            .map((s) => (
              <option key={s.stateCode} value={s.stateCode}>
                {s.stateName}
              </option>
            ))}
        </select>
        <select
          aria-label="Location"
          className={`${inputCls} w-40`}
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        >
          <option value="">Location: All</option>
          {(locations.rows ?? [])
            .filter((l) => l.data.state === state)
            .map((l) => (
              <option key={l._id}>{l.data.location}</option>
            ))}
        </select>
      </div>
      <div className="w-4/5">
        {state && (
          <RecordsTable
            kind="settings.payroll.pt-slabs"
            fields={[
              { key: "effectiveFrom", label: "Effective From", type: "date" },
              { key: "salaryFrom", label: "Salary From", type: "number" },
              { key: "salaryTill", label: "Salary Till", type: "number" },
              { key: "taxAmount", label: "Tax Amount", type: "number" },
              { key: "deductionMonth", label: "Deduction Month" },
            ]}
            fixed={{ state, location }}
            filter={(r) =>
              r.state === state && (!location || r.location === location)
            }
          />
        )}
      </div>
    </>
  );
}
