"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import { HelpStrip } from "../../../_hr-kit/hr-kit";
import { inputCls } from "../../_ui";
import { RecordsTable } from "../_records";

export default function LwfPoliciesPage() {
  const states = useQuery(api.systemSettings.getStates, { country: "India" });
  const [state, setState] = useState("");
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
          The Labour Welfare Fund (LWF) Policies page enables you to manage
          Labour Welfare Fund Policies based on a state and effective date. You
          can also view the Labour Welfare Fund Contributions of various states.
        </p>
      </HelpStrip>
      <div className="space-y-3 text-xs text-slate-700">
        <label className="flex items-center gap-4">
          <span className="w-28">State</span>
          <select
            aria-label="State"
            value={state}
            onChange={(e) => setState(e.target.value)}
            className={inputCls}
          >
            <option value="">----SELECT----</option>
            {(states ?? [])
              .filter((s) => s.lwfApplicable)
              .map((s) => (
                <option key={s.stateCode} value={s.stateCode}>
                  {s.stateName}
                </option>
              ))}
          </select>
        </label>
      </div>
      <div className="w-4/5">
        {state && (
          <RecordsTable
            kind="settings.payroll.lwf-policies"
            fields={[
              { key: "effectiveDate", label: "Effective Date", type: "date" },
              {
                key: "frequency",
                label: "Contribution Frequency",
                options: ["Monthly", "Half Yearly", "Yearly"],
              },
              { key: "startMonth", label: "Contribution Start Month" },
              { key: "minLimit", label: "Min Limit", type: "number" },
              { key: "maxLimit", label: "Max Limit", type: "number" },
              {
                key: "employee",
                label: "Employee Contribution",
                type: "number",
              },
              {
                key: "employer",
                label: "Employer Contribution",
                type: "number",
              },
            ]}
            fixed={{ state }}
            filter={(r) => r.state === state}
          />
        )}
      </div>
    </>
  );
}
