"use client";

import { useMemo, useState } from "react";
import {
  type Employee,
  EmployeeScreen,
  HelpLinks,
  MiniSelect,
  type RunItem,
  currentFyStart,
  empCode,
  empName,
  fyOptions,
  fyPeriods,
  inr,
  periodLabel,
  useEmployeeItems,
} from "../../_shared/payroll-screen";
import { Loading, PdfButton, type Ws } from "../_parts";

const PF = /\bpf\b|provident/i;
const PENSION = /pension|eps/i;
const VPF = /vpf|voluntary/i;

export default function PfYtdPage() {
  const [fy, setFy] = useState(String(currentFyStart()));
  return (
    <EmployeeScreen
      title="PF YTD Statement"
      right={
        <div className="flex gap-2">
          <MiniSelect value={fy} onChange={setFy} options={fyOptions()} />
          <PdfButton />
        </div>
      }
      help={
        <>
          <p>
            The <strong>PF YTD Statement</strong> page displays the complete
            information on PF deductions and the company&apos;s contribution for
            the PF contribution period.
          </p>
          <HelpLinks page="PF YTD Statement" />
        </>
      }
    >
      {(emp, ws) => <Body emp={emp} ws={ws} fy={Number(fy)} />}
    </EmployeeScreen>
  );
}

function amt(
  lines: { name: string; amount: number }[],
  re: RegExp,
  not?: RegExp,
) {
  return lines
    .filter((l) => re.test(l.name) && !not?.test(l.name))
    .reduce((a, l) => a + l.amount, 0);
}

function row(i: RunItem) {
  return [
    i.basicSalary,
    amt(i.statutoryDeductions, PF, VPF),
    amt(i.statutoryDeductions, VPF),
    amt(i.employerContributions, PF, PENSION),
    amt(i.employerContributions, PENSION),
  ];
}

function Body({ emp, ws, fy }: { emp: Employee; ws: Ws; fy: number }) {
  // PF contribution period runs Mar - Feb.
  const periods = useMemo(() => fyPeriods(fy, 3), [fy]);
  const { loading, byPeriod } = useEmployeeItems(ws, emp._id, periods);
  if (loading) return <Loading />;
  const totals = [0, 0, 0, 0, 0];
  for (const i of Object.values(byPeriod))
    row(i).forEach((v, k) => {
      totals[k] = (totals[k] ?? 0) + v;
    });
  const info: [string, string][] = [
    ["Employee No", empCode(emp)],
    ["Name", empName(emp)],
    ["Join Date", emp.joiningDate ?? ""],
    ["PF Number", emp.pfMemberId ?? ""],
    ["UAN", emp.uan ?? ""],
  ];
  const th = "px-3 py-1.5 text-right font-medium";
  return (
    <div className="space-y-3 rounded border border-[#E4E7EC] bg-white p-4">
      <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-[12px] lg:w-1/2">
        {info.map(([k, v]) => (
          <div key={k} className="contents">
            <span className="text-[#8A96A8]">{k}</span>
            <span>{v}</span>
          </div>
        ))}
      </div>
      <table className="w-full border border-[#E4E7EC] text-[12px]">
        <thead>
          <tr className="bg-[#E8ECF3]">
            <th className="px-3 py-1.5" colSpan={2} />
            <th className="px-3 py-1.5 font-medium" colSpan={2}>
              Employee Contribution
            </th>
            <th className="px-3 py-1.5 font-medium" colSpan={2}>
              Employer&apos;s Contribution
            </th>
          </tr>
          <tr className="bg-[#E8ECF3]">
            <th className="px-3 py-1.5 text-left font-medium">Month</th>
            <th className={th}>Earnings</th>
            <th className={th}>PF</th>
            <th className={th}>VPF</th>
            <th className={th}>PF</th>
            <th className={th}>Pension Fund</th>
          </tr>
        </thead>
        <tbody>
          {periods.map((p) => {
            const i = byPeriod[p];
            return (
              <tr key={p} className="border-t border-[#EEF0F4]">
                <td className="px-3 py-1">{periodLabel(p, " - ")}</td>
                {(i ? row(i) : [null, null, null, null, null]).map((v, k) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: fixed columns
                  <td key={k} className="px-3 py-1 text-right">
                    {v === null ? "" : inr(v, true)}
                  </td>
                ))}
              </tr>
            );
          })}
          <tr className="border-t border-[#E4E7EC] font-semibold">
            <td className="px-3 py-1.5">Total</td>
            {totals.map((v, k) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed columns
              <td key={k} className="px-3 py-1.5 text-right">
                {inr(v, true)}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
