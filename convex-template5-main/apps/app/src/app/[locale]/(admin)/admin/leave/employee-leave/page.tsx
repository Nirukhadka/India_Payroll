"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { Download } from "lucide-react";
import { useState } from "react";
import {
  HelpStrip,
  HrPage,
  btnOutline,
  btnPrimary,
  card,
  thRow,
} from "../../_hr-kit/hr-kit";
import {
  type Employee,
  EmployeeSearchCard,
  downloadCsv,
  fmtDate,
} from "../../payroll/_components/payroll-parity-ui";
import { WorkforceHeader } from "../workforce-header";

const LEAVE_TYPES = [
  { key: "casual", code: "CL", name: "Casual Leave" },
  { key: "sick", code: "SL", name: "Sick Leave" },
  { key: "earned", code: "EL", name: "Earned Leave" },
  { key: "restricted_holiday", code: "RH", name: "Restricted Holiday" },
  { key: "comp_off", code: "CO", name: "Comp Off" },
  { key: "lop", code: "LOP", name: "Loss Of Pay" },
] as const;

type ApplyType = "casual" | "sick" | "earned" | "unpaid" | "restricted_holiday" | "comp_off";

export default function EmployeeLeavePage() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [tab, setTab] = useState<"overview" | "all">("overview");
  const [emp, setEmp] = useState<Employee | null>(null);
  const [applyOpen, setApplyOpen] = useState(false);

  const employees = useQuery(api.employees.list, ws ? { workspaceId: ws } : "skip");
  const balances = useQuery(
    api.leaves.getLeaveBalances,
    ws && emp ? { workspaceId: ws, employeeId: emp._id, year } : "skip",
  );
  const requests = useQuery(
    api.leaves.list,
    ws && emp ? { workspaceId: ws, employeeId: emp._id } : "skip",
  );
  const yearRequests = (requests ?? []).filter((r) =>
    r.startDate.startsWith(`${year}-`),
  );

  const rows = balances
    ? LEAVE_TYPES.map((t) => {
        const b = balances[t.key];
        return {
          ...t,
          granted: b.granted,
          availed: b.consumed,
          applied: b.pending,
          balance: b.balance,
        };
      })
    : [];

  const handleDownload = () => {
    if (!emp) return;
    downloadCsv(`Employee_Leave_${emp.employeeIdNumber ?? emp._id}_${year}.csv`, [
      ["Code", "Leave Type", "O/B", "Granted", "Availed", "Applied", "Leave Deduction", "Lapsed", "Balance"],
      ...rows.map((r) => [r.code, r.name, 0, r.granted, r.availed, r.applied, 0, 0, r.balance]),
    ]);
  };

  return (
    <HrPage header={<WorkforceHeader currentCategory="leave" currentPageTitle="Employee Leave" />}>
      <HelpStrip
        explore={
          <>
            Explore the Employee Leave page with{" "}
            <span className="text-sky-600">Help-Doc</span> and{" "}
            <span className="text-sky-600">FAQs</span>.
          </>
        }
      >
        <p>
          The <b>Employee Leave</b> page enables you to view the leave information of employees. Select
          an employee and click each tab to view information about a particular type of leave. Change
          the year to view leave data for a different period.
        </p>
      </HelpStrip>

      <div className="flex justify-end">
        <select
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          aria-label="Leave Year"
          className="rounded border border-[#CBD5E0] bg-white px-2 py-1 text-xs"
        >
          {[thisYear + 1, thisYear, thisYear - 1, thisYear - 2].map((y) => (
            <option key={y} value={y}>
              Jan {y} - Dec {y}
            </option>
          ))}
        </select>
      </div>

      <EmployeeSearchCard employees={employees} selected={emp} onSelect={setEmp} />

      <div className="flex items-center justify-between border-b border-[#E4E7EC]">
        <div className="flex">
          {(["overview", "all"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-2 text-xs ${
                tab === t
                  ? "border-b-2 border-[#3B5BDB] text-slate-900"
                  : "text-[#3B5BDB]"
              }`}
            >
              {t === "overview" ? "Overview" : "All"}
            </button>
          ))}
        </div>
        <div className="flex gap-2 pb-1">
          <button
            type="button"
            disabled
            title="Leave transaction posting is not available yet"
            className={btnOutline}
          >
            Post Leave Transaction
          </button>
          <button
            type="button"
            disabled={!emp}
            onClick={() => setApplyOpen(true)}
            className={btnOutline}
          >
            Apply On Behalf
          </button>
          <button
            type="button"
            disabled={!emp || !balances}
            onClick={handleDownload}
            className={`${btnOutline} inline-flex items-center gap-1`}
          >
            <Download className="h-3.5 w-3.5" /> Download
          </button>
        </div>
      </div>

      <div className={`${card} mx-auto max-w-5xl overflow-hidden`}>
        {tab === "overview" ? (
          <table className="w-full text-xs">
            <thead>
              <tr className={thRow}>
                {["Code", "Leave Type", "O/B", "Granted", "Availed", "Applied", "Leave Deduction", "Lapsed", "Balance"].map((h) => (
                  <th key={h} className="px-3 py-2.5 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.code} className="border-t border-[#E4E7EC] text-center">
                  <td className="px-3 py-2">{r.code}</td>
                  <td className="px-3 py-2 text-left">{r.name}</td>
                  <td className="px-3 py-2">0</td>
                  <td className="px-3 py-2">{r.granted}</td>
                  <td className="px-3 py-2">{r.availed}</td>
                  <td className="px-3 py-2">{r.applied}</td>
                  <td className="px-3 py-2">0</td>
                  <td className="px-3 py-2">0</td>
                  <td className="px-3 py-2 font-medium">{r.balance}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={9} className="h-48" />
                </tr>
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-xs">
            <thead>
              <tr className={thRow}>
                {["Leave Type", "From Date", "To Date", "Days", "Reason", "Status"].map((h) => (
                  <th key={h} className="px-3 py-2.5 text-left font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {yearRequests.map((r) => (
                <tr key={r._id} className="border-t border-[#E4E7EC]">
                  <td className="px-3 py-2">
                    {LEAVE_TYPES.find((t) => t.key === r.leaveType)?.name ?? r.leaveType}
                  </td>
                  <td className="px-3 py-2">{fmtDate(r.startDate)}</td>
                  <td className="px-3 py-2">{fmtDate(r.endDate)}</td>
                  <td className="px-3 py-2">{r.daysCount}</td>
                  <td className="px-3 py-2">{r.reason}</td>
                  <td className="px-3 py-2 capitalize">{r.status}</td>
                </tr>
              ))}
              {yearRequests.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-500">
                    {emp ? "No Rows To Show" : ""}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {applyOpen && emp && ws && (
        <ApplyOnBehalf
          workspaceId={ws}
          employee={emp}
          onClose={() => setApplyOpen(false)}
        />
      )}
    </HrPage>
  );
}

function ApplyOnBehalf({
  workspaceId,
  employee,
  onClose,
}: {
  workspaceId: NonNullable<Employee["workspaceId"]>;
  employee: Employee;
  onClose: () => void;
}) {
  const submit = useMutation(api.leaves.submit);
  const today = new Date().toISOString().slice(0, 10);
  const [leaveType, setLeaveType] = useState<ApplyType>("casual");
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const days =
    Math.round((Date.parse(endDate) - Date.parse(startDate)) / 86_400_000) + 1;

  const handleSubmit = async () => {
    setSaving(true);
    setError(null);
    try {
      await submit({
        workspaceId,
        employeeId: employee._id,
        leaveType,
        startDate,
        endDate,
        daysCount: days,
        reason: reason.trim(),
      });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not apply leave");
    } finally {
      setSaving(false);
    }
  };

  const field = "w-full rounded border border-[#CBD5E0] px-2 py-1.5 text-xs outline-none focus:border-[#3B5BDB]";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className={`${card} w-full max-w-md shadow-xl`}>
        <div className="border-b border-[#E4E7EC] px-5 py-3 text-sm font-semibold">
          Apply Leave On Behalf of {employee.firstName} {employee.lastName}
        </div>
        <div className="space-y-3 px-5 py-4 text-xs">
          <label className="block">
            Leave Type
            <select value={leaveType} onChange={(e) => setLeaveType(e.target.value as ApplyType)} className={field}>
              <option value="casual">Casual Leave</option>
              <option value="sick">Sick Leave</option>
              <option value="earned">Earned Leave</option>
              <option value="restricted_holiday">Restricted Holiday</option>
              <option value="comp_off">Comp Off</option>
              <option value="unpaid">Loss Of Pay</option>
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              From Date
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={field} />
            </label>
            <label className="block">
              To Date
              <input type="date" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} className={field} />
            </label>
          </div>
          <label className="block">
            Reason
            <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className={field} />
          </label>
          {error && <p className="text-rose-600">{error}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-[#E4E7EC] px-5 py-3">
          <button type="button" onClick={onClose} className={btnOutline}>
            Cancel
          </button>
          <button
            type="button"
            disabled={saving || days < 1 || !reason.trim()}
            onClick={handleSubmit}
            className={btnPrimary}
          >
            {saving ? "Submitting..." : "Submit"}
          </button>
        </div>
      </div>
    </div>
  );
}
