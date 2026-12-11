"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { Pencil } from "lucide-react";
import { useState } from "react";
import {
  DataTable,
  EmptyState,
  FilterSelect,
  PrimaryButton,
  useParityConfig,
} from "../../_components/payroll-parity-ui";
import {
  HelpLinks,
  PayrollScreen,
  currentPeriod,
  empCode,
  empName,
  useEmployees,
  useWs,
} from "../../_shared/payroll-screen";

const TABS = [
  "Payslip",
  "Reimbursement Payslip",
  "Settlement Payslip",
  "Re-Settlement Payslip",
];

export default function PayslipsPage() {
  const ws = useWs();
  const employees = useEmployees(ws);
  const gov = useQuery(
    api.payrollGovernance.getPayrollGovernanceState,
    ws ? { workspaceId: ws, periodMonth: currentPeriod() } : "skip",
  );
  const [tab, setTab] = useState(TABS[0]);
  const [scope, setScope] = useState("all");
  const [status, setStatus] = useState("all");
  const [employee, setEmployee] = useState("all");
  const [format, setFormat] = useState("pdf");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [draft, setDraft] = useState<Record<string, string>>({});
  // Payslip remarks persisted per payroll period.
  const saved = useParityConfig<Record<string, string>>(
    `payroll.payslips.remarks.${currentPeriod()}`,
    {},
  );
  const remarks = { ...saved.value, ...draft };
  const commit = (id: string) => {
    setEditing(null);
    if (draft[id] !== undefined && draft[id] !== saved.value[id]) {
      saved.save({ ...saved.value, [id]: draft[id] ?? "" });
    }
  };
  const [editing, setEditing] = useState<string | null>(null);

  const settlement = tab?.includes("Settlement");
  const rows = (employees ?? []).filter(
    (e) =>
      (settlement ? e.status === "inactive" : true) &&
      (status === "all" || e.status === status) &&
      (employee === "all" || e._id === employee),
  );
  const released = gov?.employeeViewReleased ? "Yes" : "No";
  const radio = (
    name: string,
    value: string,
    label: string,
    cur: string,
    set: (v: string) => void,
  ) => (
    <label className="flex items-center gap-1.5 text-[12px]">
      <input
        type="radio"
        name={name}
        checked={cur === value}
        onChange={() => set(value)}
      />
      {label}
    </label>
  );

  return (
    <PayrollScreen
      tab="payout"
      title="Payslips"
      help={
        <>
          <p>
            The <strong>Payslips</strong> page enables you to generate Payslips
            for your employees. You can Download the Payslips in PDF format, or
            email the Payslips directly to your employees. In case you are using
            the Employee Self-Service or Employee Portal, you can release the
            payslips on the portal from the{" "}
            <strong>Published Info &gt; Payslips</strong> page.
          </p>
          <HelpLinks page="Payslips" />
        </>
      }
    >
      <div className="flex gap-5 border-b border-[#E4E7EC]">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`-mb-px pb-1.5 text-[12px] ${tab === t ? "border-b-2 border-[#3B5BDB] font-medium text-[#3B5BDB]" : "text-[#5A6A7C]"}`}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="flex gap-4">
        {radio("scope", "all", "All employees", scope, setScope)}
        {radio("scope", "selected", "Selected employees", scope, setScope)}
        {radio("scope", "multiple", "Multiple Payslips", scope, setScope)}
      </div>
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <FilterSelect
            label="Category"
            value="all"
            onChange={() => {}}
            options={[{ value: "all", label: "All" }]}
          />
          <FilterSelect
            label="Status"
            value={status}
            onChange={setStatus}
            options={[
              { value: "all", label: "All" },
              { value: "active", label: "Active" },
              { value: "inactive", label: "Inactive" },
            ]}
          />
          <FilterSelect
            label="Employee"
            value={employee}
            onChange={setEmployee}
            options={[
              { value: "all", label: "All" },
              ...(employees ?? []).map((e) => ({
                value: e._id,
                label: `${empName(e)} [${empCode(e)}]`,
              })),
            ]}
          />
          <FilterSelect
            label="Employee Filter"
            value="all"
            onChange={() => {}}
            options={[{ value: "all", label: "All" }]}
          />
        </div>
        <PrimaryButton
          outline
          disabled={selected.size === 0}
          onClick={() => setEditing([...selected][0] ?? null)}
        >
          Add Remarks
        </PrimaryButton>
      </div>
      <DataTable
        columns={[
          "",
          "Employee Name",
          "Employee No",
          "Remarks",
          "Payslip Released",
          "",
        ]}
        total={rows.length}
        selected={scope === "all" ? undefined : selected.size}
        empty={<EmptyState title="No records to view" />}
      >
        {rows.map((e) => (
          <tr key={e._id}>
            <td className="px-3 py-2">
              <input
                type="checkbox"
                checked={scope === "all" || selected.has(e._id)}
                disabled={scope === "all"}
                onChange={() => {
                  const s = new Set(selected);
                  s.has(e._id) ? s.delete(e._id) : s.add(e._id);
                  setSelected(s);
                }}
              />
            </td>
            <td className="px-3 py-2">{empName(e)}</td>
            <td className="px-3 py-2">{empCode(e)}</td>
            <td className="px-3 py-2">
              {editing === e._id ? (
                <input
                  value={remarks[e._id] ?? ""}
                  onChange={(ev) =>
                    setDraft({ ...draft, [e._id]: ev.target.value })
                  }
                  onBlur={() => commit(e._id)}
                  // biome-ignore lint/a11y/noAutofocus: inline remark editor
                  autoFocus
                  className="w-full rounded border border-[#CBD5E0] px-2 py-0.5 text-[12px]"
                />
              ) : (
                remarks[e._id]
              )}
            </td>
            <td className="px-3 py-2">{released}</td>
            <td className="px-3 py-2 text-right">
              <button
                type="button"
                aria-label="Edit remarks"
                onClick={() => setEditing(e._id)}
              >
                <Pencil className="h-3.5 w-3.5 text-[#394657]" />
              </button>
            </td>
          </tr>
        ))}
      </DataTable>
      <div className="flex justify-center gap-6">
        {radio(
          "format",
          "pdf",
          "Consolidated Payslips in PDF",
          format,
          setFormat,
        )}
        {radio("format", "zip", "Multiple Payslips in Zip", format, setFormat)}
      </div>
      <div className="flex justify-center gap-2">
        <PrimaryButton outline onClick={() => window.print()} title="Opens the browser print dialog (Save as PDF)">
          Download as PDF
        </PrimaryButton>
        <PrimaryButton
          outline
          disabled
          title="Payslip mailing is not available yet"
        >
          Send to Mail
        </PrimaryButton>
      </div>
    </PayrollScreen>
  );
}
