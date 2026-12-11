"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import {
  type Employee,
  EmployeeScreen,
  HelpLinks,
  currentPeriod,
  inr,
  periodLabel,
} from "../../_shared/payroll-screen";
import {
  Loading,
  Notice,
  PeriodSelect,
  type Ws,
  usePeriodItem,
} from "../_parts";

export default function CtcPayslipPage() {
  const [period, setPeriod] = useState(currentPeriod());
  return (
    <EmployeeScreen
      title="CTC Payslip"
      right={<PeriodSelect value={period} onChange={setPeriod} />}
      help={
        <>
          <p>
            The <strong>CTC Payslip</strong> page displays the payslips of
            employees as per their annual CTC.
          </p>
          <HelpLinks page="CTC Payslip" />
        </>
      }
    >
      {(emp, ws) => <Body emp={emp} ws={ws} period={period} />}
    </EmployeeScreen>
  );
}

function Body({ emp, ws, period }: { emp: Employee; ws: Ws; period: string }) {
  const { loading, item } = usePeriodItem(ws, emp._id, period);
  const salaries = useQuery(api.salaries.listByEmployee, {
    workspaceId: ws,
    employeeId: emp._id,
  });
  if (loading || salaries === undefined) return <Loading />;
  if (!item)
    return <Notice>Payroll not Published for {periodLabel(period)}!</Notice>;
  const s = salaries[0];
  const lines = s
    ? [{ name: "BASIC", amount: s.basicSalary }, ...s.allowances]
    : [{ name: "BASIC", amount: item.basicSalary }, ...item.allowances];
  const employer = item.employerContributions.filter((c) => c.amount);
  const monthly = [...lines, ...employer];
  const total = monthly.reduce((a, l) => a + l.amount, 0);
  return (
    <div className="w-full rounded border border-[#E4E7EC] bg-white p-4 lg:w-[82%]">
      <div className="mb-3 text-center text-[13px] font-semibold">
        CTC Payslip for the month of {periodLabel(period)}
      </div>
      <table className="w-full border border-[#E4E7EC] text-[12px]">
        <thead>
          <tr className="bg-[#E8ECF3]">
            <th className="px-3 py-1.5 text-left font-medium">Component</th>
            <th className="px-3 py-1.5 text-right font-medium">Monthly</th>
            <th className="px-3 py-1.5 text-right font-medium">Annual</th>
          </tr>
        </thead>
        <tbody>
          {monthly.map((l) => (
            <tr key={l.name}>
              <td className="px-3 py-1">{l.name.toUpperCase()}</td>
              <td className="px-3 py-1 text-right">{inr(l.amount)}</td>
              <td className="px-3 py-1 text-right">{inr(l.amount * 12)}</td>
            </tr>
          ))}
          <tr className="border-t border-[#E4E7EC] font-semibold">
            <td className="px-3 py-1.5">Total CTC</td>
            <td className="px-3 py-1.5 text-right">{inr(total)}</td>
            <td className="px-3 py-1.5 text-right">{inr(total * 12)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
