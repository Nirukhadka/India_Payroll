"use client";

import { useState } from "react";
import {
  type Employee,
  EmployeeScreen,
  HelpLinks,
  currentPeriod,
  periodLabel,
} from "../_shared/payroll-screen";
import {
  Loading,
  Notice,
  PayslipDoc,
  PeriodSelect,
  type Ws,
  usePeriodItem,
} from "./_parts";

export default function PayslipPage() {
  const [period, setPeriod] = useState(currentPeriod());
  return (
    <EmployeeScreen
      title="Payslip"
      right={<PeriodSelect value={period} onChange={setPeriod} />}
      help={
        <>
          <p>
            The <strong>Payslip</strong> page displays the payslips of
            employees. This is the same view as seen by the employees on the{" "}
            <strong>Employee Self Service</strong> portal. The{" "}
            <strong>Lock &amp; Publish</strong> button appears on this page if
            the Payslips are not yet released on the portal. Click this button
            to lock the Payroll and allow employees to view their Payslip.
          </p>
          <HelpLinks page="Payslip" />
        </>
      }
    >
      {(emp, ws) => <Body emp={emp} ws={ws} period={period} />}
    </EmployeeScreen>
  );
}

function Body({
  emp,
  ws,
  period,
}: {
  emp: Employee;
  ws: Ws;
  period: string;
}) {
  const { loading, item } = usePeriodItem(ws, emp._id, period);
  if (loading) return <Loading />;
  if (!item)
    return (
      <Notice
        action={
          <button
            type="button"
            disabled
            title="Lock the payroll from Process > Lock Payroll"
            className="rounded bg-[#3B5BDB] px-3 py-1 text-[12px] font-medium text-white opacity-60"
          >
            Lock &amp; Publish
          </button>
        }
      >
        Payroll not Published for {periodLabel(period)}!
      </Notice>
    );
  return <PayslipDoc emp={emp} item={item} period={period} />;
}
