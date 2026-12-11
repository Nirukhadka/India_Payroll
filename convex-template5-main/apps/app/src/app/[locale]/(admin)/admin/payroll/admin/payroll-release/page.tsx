"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { Lock, Unlock, X, Check } from "lucide-react";
import { useState } from "react";
import {
  Btn,
  DataTable,
  FilterSelect,
  HelpLinks,
  HelpStrip,
  PayrollPage,
  currentPeriod,
  empName,
  fmtDate,
  useEmployees,
} from "../ui";

/**
 * greytHR locks/releases payroll per employee; the backend control
 * (payrollGovernance) is period-wide, so every row mirrors that state and
 * only the "All" actions are wired.
 */
export default function PayrollReleasePage() {
  const { ws, employees } = useEmployees();
  const periodMonth = currentPeriod();
  const gov = useQuery(
    api.payrollGovernance.getPayrollGovernanceState,
    ws ? { workspaceId: ws, periodMonth } : "skip",
  );
  const update = useMutation(api.payrollGovernance.updatePayrollGovernanceControl);
  const [status, setStatus] = useState("All");
  const [dept, setDept] = useState("All");
  const [busy, setBusy] = useState(false);

  const locked = gov?.payrollLocked ?? false;
  const released = gov?.employeeViewReleased ?? false;
  const rowStatus = released ? "Released" : locked ? "Locked" : "Unlocked";
  const modified = gov ? fmtDate(gov.lastUpdatedAt) : "";
  const depts = ["All", ...new Set((employees ?? []).map((e) => e.department).filter(Boolean) as string[])];

  const list = (employees ?? []).filter(
    (e) =>
      e.status === "active" &&
      (dept === "All" || e.department === dept) &&
      (status === "All" || status === rowStatus),
  );

  const act = async (field: "payrollLocked" | "employeeViewReleased", value: boolean) => {
    if (!ws) return;
    const reason = prompt("Enter a reason for this change (recorded in the audit log):");
    if (!reason?.trim()) return;
    setBusy(true);
    try {
      await update({ workspaceId: ws, periodMonth, field, value, reason });
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PayrollPage tab="admin" title="Payroll Release">
      <HelpStrip>
        <p>
          The <b>Payroll Release</b> page enables you to <b>lock</b> or{" "}
          <b>release the Payroll</b> of employees quickly. Based on this, the
          Payslip is then published to the selected employee or employee
          category. This feature is useful when you have to release Payroll in
          cycles or batches.
        </p>
        <HelpLinks page="Payroll Release" />
      </HelpStrip>

      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect label="Status" value={status} options={["All", "Unlocked", "Locked", "Released"]} onChange={setStatus} />
        <FilterSelect label="Employee Filter" value={dept} options={depts} onChange={setDept} />
        <span className="ml-auto text-xs text-[#5A6A7C]">Payroll period: {periodMonth}</span>
      </div>

      <DataTable
        loading={employees === undefined || gov === undefined}
        cols={["Employee No", "Name", "Payroll Locked", "Modified Date", "Payroll Released", "Modified Date"]}
        rows={list.map((e) => [
          e.employeeIdNumber ?? "",
          empName(e),
          locked ? <Lock key="l" className="h-3.5 w-3.5 text-[#394657]" /> : <Unlock key="l" className="h-3.5 w-3.5 text-[#394657]" />,
          locked ? modified : "",
          released ? <Check key="r" className="h-3.5 w-3.5 text-emerald-600" /> : <X key="r" className="h-3.5 w-3.5 text-[#394657]" />,
          released ? modified : "",
        ])}
      />

      <div className="flex justify-center gap-2">
        {!locked && (
          <Btn primary disabled={busy || !gov} onClick={() => act("payrollLocked", true)}>
            Lock All
          </Btn>
        )}
        {locked && !released && (
          <>
            <Btn disabled={busy} onClick={() => act("payrollLocked", false)}>
              Unlock All
            </Btn>
            <Btn primary disabled={busy} onClick={() => act("employeeViewReleased", true)}>
              Release All
            </Btn>
          </>
        )}
        {released && (
          <Btn disabled={busy} onClick={() => act("employeeViewReleased", false)}>
            Hold All
          </Btn>
        )}
      </div>
    </PayrollPage>
  );
}
