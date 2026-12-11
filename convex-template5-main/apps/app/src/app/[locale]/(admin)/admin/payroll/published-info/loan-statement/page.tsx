"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import {
  type Employee,
  EmployeeScreen,
  HelpLinks,
  MiniSelect,
  inr,
} from "../../_shared/payroll-screen";
import { Loading, Notice, type Ws } from "../_parts";

export default function LoanStatementPage() {
  const [status, setStatus] = useState("all");
  return (
    <EmployeeScreen
      title="Loan Statement"
      right={
        <MiniSelect
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: "All" },
            { value: "ACTIVE", label: "Active" },
            { value: "CLOSED", label: "Closed" },
          ]}
        />
      }
      help={
        <>
          <p>
            The <strong>Loan Statement</strong> page displays information on all
            Loans availed along with information on balances and repayments
            done.
          </p>
          <HelpLinks page="Loan Statement" />
        </>
      }
    >
      {(emp, ws) => <Body emp={emp} ws={ws} status={status} />}
    </EmployeeScreen>
  );
}

function Body({ emp, ws, status }: { emp: Employee; ws: Ws; status: string }) {
  const loans = useQuery(api.loans.listWorkspaceLoans, {
    workspaceId: ws,
    employeeId: emp._id,
    ...(status === "all" ? {} : { status }),
  });
  if (loans === undefined) return <Loading />;
  if (loans.length === 0)
    return (
      <Notice>Information is currently not available for this month!</Notice>
    );
  const cols = [
    "Loan Type",
    "Start Month",
    "Amount",
    "EMI",
    "Tenure",
    "Repaid",
    "Balance",
    "Status",
  ];
  return (
    <table className="w-full border border-[#E4E7EC] bg-white text-[12px]">
      <thead>
        <tr className="bg-[#E8ECF3]">
          {cols.map((c) => (
            <th key={c} className="px-3 py-1.5 text-left font-medium">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {loans.map((l) => (
          <tr key={l._id} className="border-t border-[#EEF0F4]">
            <td className="px-3 py-1">{l.loanType.replace(/_/g, " ")}</td>
            <td className="px-3 py-1">{l.startDate ?? ""}</td>
            <td className="px-3 py-1">{inr(l.principalAmount)}</td>
            <td className="px-3 py-1">{inr(l.monthlyEmiAmount)}</td>
            <td className="px-3 py-1">{l.tenureMonths}</td>
            <td className="px-3 py-1">{inr(l.totalRepaid)}</td>
            <td className="px-3 py-1">{inr(l.outstandingPrincipal)}</td>
            <td className="px-3 py-1">{l.status}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
