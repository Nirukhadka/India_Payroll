"use client";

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

export default function ReimbPayslipPage() {
  const [period, setPeriod] = useState(currentPeriod());
  return (
    <EmployeeScreen
      title="Reimbursement Payslip"
      right={<PeriodSelect value={period} onChange={setPeriod} />}
      help={
        <>
          <p>
            The <strong>Reimbursement Payslip</strong> page displays the
            Reimbursement Payslip of employees. Select the employee to view the
            details.
          </p>
          <HelpLinks page="Reimbursement Payslip" />
        </>
      }
    >
      {(emp, ws) => <Body emp={emp} ws={ws} period={period} />}
    </EmployeeScreen>
  );
}

function Body({ emp, ws, period }: { emp: Employee; ws: Ws; period: string }) {
  const { loading, item } = usePeriodItem(ws, emp._id, period);
  if (loading) return <Loading />;
  if (!item)
    return <Notice>Payroll not Published for {periodLabel(period)}!</Notice>;
  const rows = item.reimbursementItems ?? [];
  if (rows.length === 0)
    return <Notice>Information is currently not available!</Notice>;
  return (
    <div className="w-full rounded border border-[#E4E7EC] bg-white p-4 lg:w-[82%]">
      <div className="mb-3 text-center text-[13px] font-semibold">
        Reimbursement Payslip for the month of {periodLabel(period)}
      </div>
      <table className="w-full border border-[#E4E7EC] text-[12px]">
        <thead>
          <tr className="bg-[#E8ECF3]">
            <th className="px-3 py-1.5 text-left font-medium">Claim No</th>
            <th className="px-3 py-1.5 text-left font-medium">Component</th>
            <th className="px-3 py-1.5 text-left font-medium">Tax Treatment</th>
            <th className="px-3 py-1.5 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.claimId}>
              <td className="px-3 py-1">{r.claimNumber}</td>
              <td className="px-3 py-1">{r.categoryCode}</td>
              <td className="px-3 py-1">
                {r.isTaxExempt ? "Exempt" : "Taxable"}
              </td>
              <td className="px-3 py-1 text-right">{inr(r.approvedAmount)}</td>
            </tr>
          ))}
          <tr className="border-t border-[#E4E7EC] font-semibold">
            <td className="px-3 py-1.5" colSpan={3}>
              Total
            </td>
            <td className="px-3 py-1.5 text-right">
              {inr(
                item.totalReimbursements ??
                  rows.reduce((a, r) => a + r.approvedAmount, 0),
              )}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
