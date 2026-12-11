"use client";

import { useMemo, useState } from "react";
import {
  type Employee,
  EmployeeScreen,
  HelpLinks,
  MiniSelect,
  currentFyStart,
  fyOptions,
  fyPeriods,
  inr,
  useEmployeeItems,
} from "../../_shared/payroll-screen";
import {
  EmpInfoGrid,
  type Line,
  Loading,
  Notice,
  PdfButton,
  type Ws,
  deductionsOf,
  earningsOf,
} from "../_parts";

export default function YtdSummaryPage() {
  const [fy, setFy] = useState(String(currentFyStart()));
  return (
    <EmployeeScreen
      title="YTD Summary"
      right={
        <div className="flex gap-2">
          <MiniSelect value={fy} onChange={setFy} options={fyOptions()} />
          <PdfButton />
        </div>
      }
      help={
        <>
          <p>
            The <strong>YTD Summary</strong> page displays a summary of the
            earnings, deductions, and net pay of an employee for the selected
            year.
          </p>
          <HelpLinks page="YTD Summary" />
        </>
      }
    >
      {(emp, ws) => <Body emp={emp} ws={ws} fy={Number(fy)} />}
    </EmployeeScreen>
  );
}

function sum(lines: Line[]): Line[] {
  const m = new Map<string, number>();
  for (const l of lines) m.set(l.name, (m.get(l.name) ?? 0) + l.amount);
  return [...m].map(([name, amount]) => ({ name, amount }));
}

function Body({ emp, ws, fy }: { emp: Employee; ws: Ws; fy: number }) {
  const periods = useMemo(() => fyPeriods(fy), [fy]);
  const { loading, byPeriod } = useEmployeeItems(ws, emp._id, periods);
  if (loading) return <Loading />;
  const items = Object.values(byPeriod);
  const income = sum(items.flatMap(earningsOf));
  const ded = sum(items.flatMap(deductionsOf));
  const net = items.reduce((a, i) => a + i.netSalary, 0);
  const lop = items.reduce((a, i) => a + i.lopDays, 0);
  const section = (title: string, lines: Line[]) => (
    <>
      <tr className="bg-[#F5F6F8] font-semibold">
        <td className="px-3 py-1" colSpan={2}>
          {title}
        </td>
      </tr>
      {lines.map((l) => (
        <tr key={title + l.name}>
          <td className="px-3 py-1">{l.name}</td>
          <td className="px-3 py-1 text-right">{inr(l.amount)}</td>
        </tr>
      ))}
      <tr className="font-semibold">
        <td className="px-3 py-1">Total</td>
        <td className="px-3 py-1 text-right">
          {inr(lines.reduce((a, l) => a + l.amount, 0))}
        </td>
      </tr>
    </>
  );
  return (
    <div className="space-y-3">
      <EmpInfoGrid emp={emp} lop={lop} />
      {items.length === 0 ? (
        <Notice>Information is currently not available!</Notice>
      ) : (
        <table className="w-full border border-[#E4E7EC] bg-white text-[12px]">
          <thead>
            <tr className="bg-[#E8ECF3]">
              <th className="px-3 py-1.5 text-left font-medium">Item</th>
              <th className="px-3 py-1.5 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {section("Income", income)}
            {section("Deductions", ded)}
            <tr className="border-t border-[#E4E7EC] font-semibold">
              <td className="px-3 py-1.5">Net Pay</td>
              <td className="px-3 py-1.5 text-right">{inr(net)}</td>
            </tr>
          </tbody>
        </table>
      )}
    </div>
  );
}
