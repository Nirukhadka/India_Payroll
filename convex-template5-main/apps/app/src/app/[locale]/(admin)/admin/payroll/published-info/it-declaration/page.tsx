"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import {
  type Employee,
  EmployeeScreen,
  HelpLinks,
  MiniSelect,
  currentFyStart,
  fyOptions,
  inr,
} from "../../_shared/payroll-screen";
import { Loading, type Ws } from "../_parts";

export default function ItDeclarationPage() {
  const [fy, setFy] = useState(String(currentFyStart()));
  return (
    <EmployeeScreen
      title="IT Declaration"
      right={<MiniSelect value={fy} onChange={setFy} options={fyOptions()} />}
      help={
        <>
          <p>
            The <strong>IT Declaration</strong> page displays the plans already
            declared by employees, and you can create a plan on their behalf.
            Click on <strong>+ Create New Plan</strong> to create a plan on
            behalf of an employee and declare the savings under the different
            sections. You can also add a remark for the employee while creating
            the plan on your behalf.
          </p>
          <HelpLinks page="IT Declaration" />
        </>
      }
    >
      {(emp, ws) => <Body emp={emp} ws={ws} fy={Number(fy)} />}
    </EmployeeScreen>
  );
}

function Body({ emp, ws, fy }: { emp: Employee; ws: Ws; fy: number }) {
  const financialYear = `${fy}-${String(fy + 1).slice(-2)}`;
  const list = useQuery(api.declarations.listDeclarations, {
    workspaceId: ws,
    financialYear,
  });
  if (list === undefined) return <Loading />;
  const d = list.find((x) => x.employeeId === emp._id);
  if (!d)
    return (
      <div className="flex flex-col items-center gap-3 rounded border border-[#E4E7EC] bg-white py-14">
        <button
          type="button"
          disabled
          title="Creating a plan on behalf of an employee is not available yet"
          className="rounded bg-[#3B5BDB] px-4 py-1.5 text-[12px] font-medium text-white opacity-60"
        >
          Create Blank Plan
        </button>
      </div>
    );
  const via = d.chapterVIA ?? {};
  const rows: [string, number | undefined][] = [
    ["House Rent Paid (HRA)", d.hra?.annualRentPaid],
    ["Interest on Home Loan", d.homeLoan?.annualInterest],
    ["Section 80C", via.section80C],
    ["Section 80D", via.section80D],
    ["Section 80CCD(1B)", via.section80CCD1B],
    ["Section 80E", via.section80E],
    ["Section 80G", via.section80G],
    ["Other Deductions", via.otherDeductions],
    ["Previous Employer Income", d.previousEmployer?.grossSalary],
    ["Previous Employer TDS", d.previousEmployer?.tdsDeducted],
  ];
  return (
    <div className="rounded border border-[#E4E7EC] bg-white p-4">
      <div className="mb-3 flex gap-6 text-[12px]">
        <span>
          Tax Regime: <strong>{d.regime === "new" ? "New" : "Old"}</strong>
        </span>
        <span>
          Status: <strong className="capitalize">{d.status}</strong>
        </span>
      </div>
      <table className="w-full border border-[#E4E7EC] text-[12px]">
        <thead>
          <tr className="bg-[#E8ECF3]">
            <th className="px-3 py-1.5 text-left font-medium">Particulars</th>
            <th className="px-3 py-1.5 text-right font-medium">Declared</th>
          </tr>
        </thead>
        <tbody>
          {rows
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <tr key={k} className="border-t border-[#EEF0F4]">
                <td className="px-3 py-1">{k}</td>
                <td className="px-3 py-1 text-right">{inr(v)}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}
