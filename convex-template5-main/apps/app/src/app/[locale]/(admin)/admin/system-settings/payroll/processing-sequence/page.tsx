"use client";

import { HelpStrip } from "../../../_hr-kit/hr-kit";
import { RecordsTable } from "../_records";

export default function ProcessingSequencePage() {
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
          The Processing Sequence page lists the sequence in which the payroll
          components are processed. You can manually change the arrangement too.
        </p>
        <p>
          Note: Changing the line may result in incorrect calculation of Payroll
          numbers.
        </p>
      </HelpStrip>
      <RecordsTable
        kind="settings.payroll.processing-sequence"
        fields={[
          { key: "description", label: "Description" },
          { key: "name", label: "Name" },
          { key: "sequence", label: "Sequence", type: "number" },
          { key: "formula", label: "Formula" },
        ]}
        sort={(a, b) => Number(a.sequence) - Number(b.sequence)}
      />
    </>
  );
}
