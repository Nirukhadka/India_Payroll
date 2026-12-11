"use client";

import { HelpStrip } from "../../../_hr-kit/hr-kit";
import { RecordsTable } from "../_records";

export default function FilingLocationPage() {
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
          The PF, PT, ESI &amp; LWF Filing Location page lists information
          related to multiple filing locations for various statutory. This is
          typically used when the filing is not centralized and is done at the
          branches.
        </p>
        <p>Use the last row to add a new filing location.</p>
      </HelpStrip>
      <RecordsTable
        kind="settings.payroll.filing-location"
        fields={[
          {
            key: "statutory",
            label: "Statutory",
            options: ["PF", "PT", "ESI", "LWF"],
          },
          { key: "location", label: "Location" },
          { key: "registrationNo", label: "Registration No" },
          { key: "address", label: "Address" },
        ]}
      />
    </>
  );
}
