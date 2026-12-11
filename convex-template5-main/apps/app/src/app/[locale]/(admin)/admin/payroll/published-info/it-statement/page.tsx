"use client";

import { useState } from "react";
import {
  type Employee,
  EmployeeScreen,
  HelpLinks,
  currentPeriod,
  inr,
} from "../../_shared/payroll-screen";
import {
  EmpInfoGrid,
  Loading,
  Notice,
  PdfButton,
  type Ws,
  deductionsOf,
  earningsOf,
  usePeriodItem,
} from "../_parts";

const TAX = /tds|income tax|\bit\b/i;

export default function ItStatementPage() {
  const [open, setOpen] = useState(true);
  const btn =
    "rounded border border-[#3B5BDB] bg-white px-2.5 py-1 text-[12px] font-medium text-[#3B5BDB] hover:bg-[#EEF2FF]";
  return (
    <EmployeeScreen
      title="IT Statement"
      right={
        <div className="flex gap-2">
          <button type="button" className={btn} onClick={() => setOpen(true)}>
            + Expand All
          </button>
          <button type="button" className={btn} onClick={() => setOpen(false)}>
            − Collapse All
          </button>
          <PdfButton />
        </div>
      }
      help={
        <>
          <p>
            The <strong>IT Statement</strong> page displays the complete
            information on how Income Tax is calculated and how much of TDS is
            deducted from the employee.
          </p>
          <HelpLinks page="IT Statement" />
        </>
      }
    >
      {(emp, ws) => <Body emp={emp} ws={ws} open={open} />}
    </EmployeeScreen>
  );
}

function Body({ emp, ws, open }: { emp: Employee; ws: Ws; open: boolean }) {
  const { loading, item } = usePeriodItem(ws, emp._id, currentPeriod());
  if (loading) return <Loading />;
  const tds = item ? deductionsOf(item).filter((d) => TAX.test(d.name)) : [];
  return (
    <div className="space-y-3">
      <EmpInfoGrid emp={emp} lop={item?.lopDays} />
      {!item || tds.length === 0 ? (
        <Notice>Income tax statement for the month is not available.</Notice>
      ) : (
        open && (
          <table className="w-full border border-[#E4E7EC] bg-white text-[12px]">
            <thead>
              <tr className="bg-[#E8ECF3]">
                <th className="px-3 py-1.5 text-left font-medium">
                  Particulars
                </th>
                <th className="px-3 py-1.5 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {earningsOf(item).map((l) => (
                <tr key={l.name}>
                  <td className="px-3 py-1">{l.name}</td>
                  <td className="px-3 py-1 text-right">{inr(l.amount)}</td>
                </tr>
              ))}
              <tr className="font-semibold">
                <td className="px-3 py-1">Gross Salary</td>
                <td className="px-3 py-1 text-right">
                  {inr(item.grossSalary)}
                </td>
              </tr>
              {tds.map((d) => (
                <tr key={d.name} className="font-semibold">
                  <td className="px-3 py-1">Tax Deducted ({d.name})</td>
                  <td className="px-3 py-1 text-right">{inr(d.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      )}
    </div>
  );
}
