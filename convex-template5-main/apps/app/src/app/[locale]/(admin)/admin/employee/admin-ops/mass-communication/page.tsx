"use client";

import { RecordsTable } from "../../../_hr-kit/records-table";
import { EmployeePage } from "../../_components/employee-ui";

// Messages are saved as drafts only: sending email/SMS is not available.
const FIELDS = [
  { key: "category", label: "Category", options: ["General", "HR", "Payroll", "Event"], required: true },
  { key: "subject", label: "Subject", required: true },
  { key: "type", label: "Type", options: ["Email", "SMS"], required: true },
  { key: "recipients", label: "To", options: ["All Current Employees", "All Past Employees"] },
  { key: "message", label: "Message", required: true },
  { key: "date", label: "Date", type: "date" as const },
];

export default function MassCommunicationPage() {
  return (
    <EmployeePage
      title="Mass Communication"
      help={
        <p>
          From the <b>Mass Communication</b> page, you can send an <b>email</b>{" "}
          or <b>SMS</b> to all or a set of employees. This feature is useful
          when you need to send some official information to multiple employees
          at once. The page also displays a list of all previously sent emails
          and SMS. Click <b>Compose</b> to compose and send a new email or SMS.
        </p>
      }
    >
      <RecordsTable
        kind="employee.admin-ops.mass-communication"
        fields={FIELDS}
        addLabel="Compose"
        minHeight={160}
        extra={() => (
          <button type="button" disabled title="Sending email/SMS is not available yet" className="text-slate-400">
            Send
          </button>
        )}
      />
      <p className="text-[11px] text-[#6B7A90]">Messages are saved as drafts; sending is not available yet.</p>
    </EmployeePage>
  );
}
