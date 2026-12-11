"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import {
  type Employee,
  EmployeeScreen,
  HelpLinks,
  inr,
} from "../../_shared/payroll-screen";
import { Loading, Notice, type Ws } from "../_parts";

export default function ReimbStatementPage() {
  return (
    <EmployeeScreen
      title="Reimbursement Statement"
      help={
        <>
          <p>
            The <strong>Reimbursement Statement</strong> page displays all
            Reimbursement components applicable to an employee and details of
            entitlements, claims paid out, and the balance amount.
          </p>
          <HelpLinks page="Reimbursement Statement" />
        </>
      }
    >
      {(emp, ws) => <Body emp={emp} ws={ws} />}
    </EmployeeScreen>
  );
}

const PAID = new Set(["SETTLED"]);

function Body({ emp, ws }: { emp: Employee; ws: Ws }) {
  const claims = useQuery(api.reimbursements.listWorkspaceClaims, {
    workspaceId: ws,
    employeeId: emp._id,
  });
  if (claims === undefined) return <Loading />;
  if (claims.length === 0)
    return <Notice>Information is currently not available!</Notice>;
  const byType = new Map<string, { claimed: number; paid: number }>();
  for (const c of claims) {
    const r = byType.get(c.claimType) ?? { claimed: 0, paid: 0 };
    r.claimed += c.claimAmount;
    if (PAID.has(c.status)) r.paid += c.approvedAmount ?? c.claimAmount;
    byType.set(c.claimType, r);
  }
  return (
    <table className="w-full border border-[#E4E7EC] bg-white text-[12px] lg:w-[82%]">
      <thead>
        <tr className="bg-[#E8ECF3]">
          <th className="px-3 py-1.5 text-left font-medium">Component</th>
          <th className="px-3 py-1.5 text-right font-medium">Claimed</th>
          <th className="px-3 py-1.5 text-right font-medium">Paid Out</th>
          <th className="px-3 py-1.5 text-right font-medium">Balance</th>
        </tr>
      </thead>
      <tbody>
        {[...byType].map(([type, r]) => (
          <tr key={type} className="border-t border-[#EEF0F4]">
            <td className="px-3 py-1">{type}</td>
            <td className="px-3 py-1 text-right">{inr(r.claimed)}</td>
            <td className="px-3 py-1 text-right">{inr(r.paid)}</td>
            <td className="px-3 py-1 text-right">{inr(r.claimed - r.paid)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
