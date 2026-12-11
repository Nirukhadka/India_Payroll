"use client";

import { RecordsTable } from "../../../_hr-kit/records-table";
import { useParityRecords } from "../../../payroll/_components/payroll-parity-ui";
import { EmployeeRecordPage, experience } from "../../_components/employee-ui";

const KIND = "employee.information.previous-employment";
const FIELDS = [
  { key: "company", label: "Company", required: true },
  { key: "designation", label: "Designation" },
  { key: "from", label: "From", type: "date" as const, required: true },
  { key: "to", label: "To", type: "date" as const, required: true },
  { key: "reason", label: "Reason for Leaving" },
];

const months = (from?: string, to?: string) => {
  const a = new Date(from ?? "");
  const b = new Date(to ?? "");
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0;
  return Math.max(0, (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth());
};
const ym = (m: number) => `${Math.floor(m / 12)}.${m % 12}`;

function Experience({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center text-[11px] text-[#6B7A90]">
      {label}
      <div className="mt-1 rounded bg-white py-1.5 text-xs text-[#394657]">{value || "-"}</div>
    </div>
  );
}

function Summary({ id, joined }: { id: string; joined?: string }) {
  const { rows } = useParityRecords<Record<string, string>>(KIND);
  const prev = (rows ?? []).filter((r) => r.employeeId === id).reduce((s, r) => s + months(r.data.from, r.data.to), 0);
  const cur = experience(joined);
  const [y = "0", m = "0"] = cur.split(".");
  const total = prev + (cur ? Number(y) * 12 + Number(m) : 0);
  return (
    <div className="grid grid-cols-2 gap-3">
      <Experience label="Total Experience" value={ym(total)} />
      <Experience label="Relevant Experience" value={cur} />
      <Experience label="Other Experience" value={ym(prev)} />
    </div>
  );
}

export default function PreviousEmploymentPage() {
  return (
    <EmployeeRecordPage
      title="Previous Employment"
      help={
        <p>
          View and update <b>Previous Employment</b> history of an employee, on
          the <b>Previous Employment</b> page. This information is helpful while
          bringing in changes related to <b>Bonus</b>, <b>Promotion</b>, and so
          on.
        </p>
      }
    >
      {(e) => (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <RecordsTable kind={KIND} employeeId={e._id} title="Previous Employment" fields={FIELDS} />
          <Summary id={e._id} joined={e.joiningDate} />
        </div>
      )}
    </EmployeeRecordPage>
  );
}
