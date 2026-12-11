"use client";

import { useWorkspace } from "@/lib/useWorkspace";
import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";

const NAMES: Record<string, [string, string]> = {
  earned: ["Earned Leave", "EL"],
  casual: ["Casual Leave", "CL"],
  sick: ["Sick Leave", "SL"],
  restricted_holiday: ["Restricted Holiday", "RH"],
  comp_off: ["Comp - Off", "COF"],
  lop: ["Loss Of Pay", "LOP"],
};

export const SCHEME = "General Leave Scheme";

/** Leave types and yearly grant, from the existing leave balance query. */
export function useLeaveTypes() {
  const { current, workspaces } = useWorkspace();
  const ws = current ?? workspaces[0]?._id;
  const balances = useQuery(
    api.leaves.getLeaveBalances,
    ws ? { workspaceId: ws } : "skip",
  );
  if (!balances) return undefined;
  return Object.entries(NAMES)
    .filter(([key]) => key in balances)
    .map(([key, [name, code]]) => ({
      key,
      name,
      code,
      granted: balances[key as keyof typeof balances].granted,
    }));
}

export function grantText(t: { key: string; granted: number }) {
  if (t.key === "comp_off")
    return "Credited when a comp-off request is approved.";
  if (t.key === "lop")
    return "Counted from unpaid leave and absent days in attendance.";
  return `${t.granted} days credited per year.`;
}
