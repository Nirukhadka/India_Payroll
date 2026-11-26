import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { audit } from "./auditLog";
import { requireRole } from "./orgs";
import type { Doc, Id } from "./_generated/dataModel";

// ═════════════════════════════════════════════════════════════════════════════
// MONTH-END LEAVE CARRY-FORWARD & POLICY RULES
// ═════════════════════════════════════════════════════════════════════════════

export interface LeaveCarryForwardResult {
  employeeId: Id<"employees">;
  leaveType: string;
  openingBalance: number;
  accruedInPeriod: number;
  consumedInPeriod: number;
  closingBalance: number;
  carriedForwardAmount: number;
  lapsedAmount: number;
}

/**
 * Standard enterprise Indian HRMS leave carry-forward policy configuration:
 * - Earned / Privilege Leave: Accrues 1.5 days/month, carry-forward eligible up to max cap (e.g., 30 days).
 * - Casual Leave: Lapses at calendar/financial year end or monthly rollover (cannot carry forward).
 * - Sick Leave: Accrues 1 day/month, carry-forward eligible up to cap (e.g., 15 days).
 * - Restricted Holiday: Lapses, non-accumulative (max 2 per year).
 * - Comp-Off: Valid for 90 days from grant, non-carry-forward past validity.
 */
export const LEAVE_CARRY_FORWARD_POLICIES: Record<
  string,
  {
    isCarryForwardEligible: boolean;
    maxCarryForwardCap: number;
    monthlyAccrual: number;
  }
> = {
  earned: {
    isCarryForwardEligible: true,
    maxCarryForwardCap: 30,
    monthlyAccrual: 1.5,
  },
  sick: {
    isCarryForwardEligible: true,
    maxCarryForwardCap: 15,
    monthlyAccrual: 1.0,
  },
  casual: {
    isCarryForwardEligible: false,
    maxCarryForwardCap: 0,
    monthlyAccrual: 1.0,
  },
  restricted_holiday: {
    isCarryForwardEligible: false,
    maxCarryForwardCap: 0,
    monthlyAccrual: 0,
  },
  comp_off: {
    isCarryForwardEligible: false,
    maxCarryForwardCap: 0,
    monthlyAccrual: 0,
  },
};

/**
 * Computes leave closing balances and carry-forward allocations for an employee between two periods.
 */
export async function calculateEmployeeLeaveCarryForward(
  ctx: any,
  workspaceId: Id<"workspaces">,
  employeeId: Id<"employees">,
  fromPeriod: string, // "YYYY-MM"
  toPeriod: string,   // "YYYY-MM"
  isFinancialYearEnd: boolean = false
): Promise<LeaveCarryForwardResult[]> {
  const leaveTypes = ["earned", "sick", "casual", "restricted_holiday"];
  const results: LeaveCarryForwardResult[] = [];

  // Query leave requests approved in the fromPeriod
  const leavesInPeriod = await ctx.db
    .query("leaveRequests")
    .withIndex("by_employee", (q: any) => q.eq("employeeId", employeeId))
    .filter((q: any) =>
      q.and(
        q.eq(q.field("workspaceId"), workspaceId),
        q.eq(q.field("status"), "approved")
      )
    )
    .collect();

  const consumedThisMonth = leavesInPeriod.filter((l: any) =>
    l.startDate.startsWith(fromPeriod)
  );

  for (const lt of leaveTypes) {
    const policy = LEAVE_CARRY_FORWARD_POLICIES[lt] || {
      isCarryForwardEligible: false,
      maxCarryForwardCap: 0,
      monthlyAccrual: 0,
    };

    // Find previous carry forward to establish opening balance
    const prevRecord = await ctx.db
      .query("leaveCarryForwardRecords")
      .withIndex("by_employee_to_period", (q: any) =>
        q.eq("employeeId", employeeId).eq("toPeriod", fromPeriod)
      )
      .filter((q: any) => q.eq(q.field("leaveType"), lt))
      .first();

    const openingBalance = prevRecord ? prevRecord.carriedForwardAmount : 10; // baseline granted
    const accruedInPeriod = policy.monthlyAccrual;
    const consumedInPeriod = consumedThisMonth
      .filter((l: any) => l.leaveType === lt)
      .reduce((sum: number, l: any) => sum + (l.daysCount || 0), 0);

    const closingBalance = Math.max(0, openingBalance + accruedInPeriod - consumedInPeriod);

    let carriedForwardAmount = 0;
    let lapsedAmount = 0;

    if (policy.isCarryForwardEligible && (!isFinancialYearEnd || policy.maxCarryForwardCap > 0)) {
      carriedForwardAmount = Math.min(closingBalance, policy.maxCarryForwardCap);
      lapsedAmount = closingBalance - carriedForwardAmount;
    } else {
      // Non-carry forward leaves lapse
      carriedForwardAmount = 0;
      lapsedAmount = closingBalance;
    }

    results.push({
      employeeId,
      leaveType: lt,
      openingBalance,
      accruedInPeriod,
      consumedInPeriod,
      closingBalance,
      carriedForwardAmount,
      lapsedAmount,
    });
  }

  return results;
}

/**
 * Commits leave carry forward records for a month-end transition (idempotent).
 */
export async function commitLeaveCarryForward(
  ctx: any,
  workspaceId: Id<"workspaces">,
  employeeId: Id<"employees">,
  fromPeriod: string,
  toPeriod: string,
  now: number
) {
  // Check if already committed for this employee and toPeriod
  const existing = await ctx.db
    .query("leaveCarryForwardRecords")
    .withIndex("by_employee_to_period", (q: any) =>
      q.eq("employeeId", employeeId).eq("toPeriod", toPeriod)
    )
    .first();

  if (existing) {
    return; // Idempotent: already rolled over
  }

  const items = await calculateEmployeeLeaveCarryForward(
    ctx,
    workspaceId,
    employeeId,
    fromPeriod,
    toPeriod,
    fromPeriod.endsWith("-03") // March is standard Indian FY end
  );

  for (const item of items) {
    await ctx.db.insert("leaveCarryForwardRecords", {
      workspaceId,
      employeeId,
      leaveType: item.leaveType,
      fromPeriod,
      toPeriod,
      openingBalance: item.openingBalance,
      accruedInPeriod: item.accruedInPeriod,
      consumedInPeriod: item.consumedInPeriod,
      closingBalance: item.closingBalance,
      carriedForwardAmount: item.carriedForwardAmount,
      lapsedAmount: item.lapsedAmount,
      rolloverTimestamp: now,
    });
  }
}
