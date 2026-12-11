"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import { EmptyRows, HelpStrip, card, thRow } from "../../_hr-kit/hr-kit";
import { empName, empNo, fmtDate } from "../../payroll/_components/payroll-parity-ui";
import { useWorkspaceEmployees } from "../backroom-ui";

const STATUS: Record<string, string> = { SENT: "Delivered", QUEUED: "Pending" };
const toDay = (d: Date) => d.toISOString().slice(0, 10);

export default function EmailLogPage() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const today = toDay(new Date());
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [mail, setMail] = useState("");
  const logs = useQuery(
    api.secureBackendFoundation.listEmailLogs,
    ws ? { workspaceId: ws, dispatchStatus: status || undefined } : "skip",
  );
  const employees = useWorkspaceEmployees();
  const empMap = new Map((employees ?? []).map((e) => [e._id, e]));
  const rows = (logs ?? []).filter((l) => {
    const day = toDay(new Date(l.sentAt ?? l.createdAt));
    return day >= from && day <= to && l.recipientEmail.toLowerCase().includes(mail.trim().toLowerCase());
  });
  const input = "rounded border border-[#CBD5E0] bg-white px-2 py-1 text-xs";

  return (
    <>
      <HelpStrip>
        <p>
          The <b>Email Log</b> page enables users to track whether emails are delivered, which is pending etc. Also,
          you can see the delivery status of emails that are sent from IndiaPay.
        </p>
      </HelpStrip>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <label className="flex items-center gap-1">
          Delivery Status:
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={input}>
            <option value="">All</option>
            <option value="SENT">Delivered</option>
            <option value="QUEUED">Pending</option>
          </select>
        </label>
        <label className="flex items-center gap-1">
          Date:
          <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className={input} />
          -
          <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className={input} />
        </label>
        <input value={mail} onChange={(e) => setMail(e.target.value)} placeholder="Mail Id" className={`${input} w-48`} />
      </div>
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full text-xs">
          <thead>
            <tr className={thRow}>
              {["Subject", "From", "To", "Employee No / Name", "Carbon Copy (cc)", "Date", "Status"].map((c) => (
                <th key={c} className="whitespace-nowrap px-3 py-2.5 font-medium">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((l) => {
              const e = l.recipientEmployeeId ? empMap.get(l.recipientEmployeeId) : undefined;
              return (
                <tr key={l._id} className="border-t border-[#E4E7EC]">
                  <td className="px-3 py-2">{l.subject}</td>
                  <td className="px-3 py-2">-</td>
                  <td className="px-3 py-2">{l.recipientEmail}</td>
                  <td className="px-3 py-2">{e ? `${empNo(e)} / ${empName(e)}` : ""}</td>
                  <td className="px-3 py-2" />
                  <td className="px-3 py-2">{fmtDate(l.sentAt ?? l.createdAt)}</td>
                  <td className="px-3 py-2">{STATUS[l.dispatchStatus] ?? l.dispatchStatus}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <EmptyRows />}
        <div className="border-t border-[#E4E7EC] px-3 py-2 text-[11px] text-slate-500">Total Items: {rows.length}</div>
      </div>
    </>
  );
}
