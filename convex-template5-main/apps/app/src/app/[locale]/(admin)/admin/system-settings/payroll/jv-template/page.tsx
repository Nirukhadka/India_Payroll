"use client";

import { HelpStrip } from "../../../_hr-kit/hr-kit";
import { RecordsTable } from "../_records";

export default function JvTemplatePage() {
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
          On completion of Payroll processing, the information must be intimated
          to the Accounts team so as to update the information into their
          software and then release the salary. This information (report) that
          moves from Payroll to Accounts is known as a Journal Voucher (JV).
        </p>
        <p>
          The simplest form of a JV consists of a list of all Income and
          Deduction components along with Net Pay. This information is available
          in the Payroll menu. In order to ease the effort in uploading these
          data to the accounting software, you can create a JV template per your
          requirement. The final JV output is then generated based on these
          templates.
        </p>
        <p>
          This page lists all the JV templates that you have defined. Use the
          last row to add a template.
        </p>
      </HelpStrip>
      <div className="w-4/5">
        <RecordsTable
          kind="settings.payroll.jv-template"
          fields={[
            { key: "name", label: "Template Name" },
            {
              key: "format",
              label: "Format",
              options: ["CSV", "Excel", "Text"],
            },
            { key: "description", label: "Description" },
          ]}
        />
      </div>
    </>
  );
}
