import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import {
  type MutationCtx,
  type QueryCtx,
  mutation,
  query,
} from "./_generated/server";
import { audit } from "./auditLog";
import { assertAnotherUsableAdminExists } from "./orgs";
import { requireMember, requireRole } from "./orgs";
import { isSalaryNewer } from "./salaries";
import { computeEmployeePayrollItem, getDaysInMonth } from "./statutory";

export interface FnfCalculationInput {
  employeeId: Id<"employees">;
  leavingDate: string;
  settlementDate?: string;
  resignationSubmittedDate?: string;
  separationMode?: string;
  reasonForLeaving?: string;
  noticeRequired?: boolean;
  contractualNoticeDays?: number;
  noticeDaysServed?: number;
  noticeWaived?: boolean;
  employerNoticeDays?: number;
  payableDaysOverride?: number;
  encashLeaveDays?: number;
  bonusOrExGratia?: number;
  otherPayableAmount?: number;
  otherDeductions?: number;
  outstandingLoanRecoveryOverride?: number;
  noticePeriodShortfallDays?: number;
  remarks?: string;
}

function parseIsoDateUtc(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const d = new Date(`${dateStr}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function computeExactTenureYears(
  joiningDate: string | undefined,
  leavingDate: string,
): number {
  if (!joiningDate) return 0;
  const start = parseIsoDateUtc(joiningDate);
  const end = parseIsoDateUtc(leavingDate);
  if (!start || !end || end.getTime() < start.getTime()) return 0;
  const diffDays =
    (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24) + 1;
  return Number((diffDays / 365.25).toFixed(2));
}

export async function computeFnfPreviewHelper(
  ctx: QueryCtx | MutationCtx,
  workspaceId: Id<"workspaces">,
  input: FnfCalculationInput,
) {
  const employee = await ctx.db.get(input.employeeId);
  if (!employee || employee.workspaceId !== workspaceId) {
    throw new ConvexError(
      "Invalid employee reference or cross-tenant violation",
    );
  }

  const warnings: string[] = [];

  // 1. Validate period from leavingDate
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.leavingDate)) {
    throw new ConvexError("Invalid leavingDate format. Use YYYY-MM-DD.");
  }
  const periodMonth = input.leavingDate.slice(0, 7);
  const year = Number.parseInt(periodMonth.slice(0, 4), 10);
  const month = Number.parseInt(periodMonth.slice(5, 7), 10);
  const leavingDay = Number.parseInt(input.leavingDate.slice(8, 10), 10);
  const totalDaysInPeriod = getDaysInMonth(year, month);
  if (leavingDay < 1 || leavingDay > totalDaysInPeriod) {
    throw new ConvexError("leavingDate day is out of range for month.");
  }
  const periodStartDate = `${periodMonth}-01`;

  // 2. Latest effective-dated salary (NEVER invent a fallback salary)
  const empSalaries = await ctx.db
    .query("salaries")
    .withIndex("by_employee", (q) => q.eq("employeeId", input.employeeId))
    .collect();
  let latestSalary: (typeof empSalaries)[0] | undefined;
  for (const s of empSalaries) {
    if (s.workspaceId !== workspaceId) continue;
    if (!latestSalary || isSalaryNewer(s, latestSalary)) {
      latestSalary = s;
    }
  }
  if (!latestSalary) {
    warnings.push(
      "No salary structure configured for employee; salary, leave encashment, and gratuity default to ₹0.",
    );
  }
  const lastDrawnBasicSalary = latestSalary?.basicSalary ?? 0;
  const fullMonthGrossSalary = latestSalary?.grossSalary ?? 0;

  // 3. Resignation & System Preferences prepopulation
  const resignations = await ctx.db
    .query("resignations")
    .withIndex("by_employee", (q) => q.eq("employeeId", input.employeeId))
    .order("desc")
    .collect();
  const latestResignation = resignations.find(
    (r) => r.workspaceId === workspaceId && r.status !== "withdrawn",
  );

  const empPrefs = await ctx.db
    .query("systemEmployeePreferences")
    .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
    .first();

  const contractualNoticeDays =
    input.contractualNoticeDays ??
    latestResignation?.noticePeriodDays ??
    empPrefs?.noticePeriodDays ??
    60;
  const noticeRequired = input.noticeRequired ?? true;
  const noticeWaived = input.noticeWaived ?? false;

  // Compute noticeDaysServed from resignationSubmittedDate -> leavingDate if not provided
  const resSubmittedDate =
    input.resignationSubmittedDate ??
    employee.resignationSubmittedDate ??
    latestResignation?.proposedResignationDate;

  let computedNoticeServed = contractualNoticeDays;
  if (input.noticePeriodShortfallDays !== undefined) {
    computedNoticeServed = Math.max(
      0,
      contractualNoticeDays - input.noticePeriodShortfallDays,
    );
  } else if (resSubmittedDate) {
    const startD = parseIsoDateUtc(resSubmittedDate);
    const endD = parseIsoDateUtc(input.leavingDate);
    if (startD && endD && endD.getTime() >= startD.getTime()) {
      computedNoticeServed =
        Math.floor(
          (endD.getTime() - startD.getTime()) / (1000 * 60 * 60 * 24),
        ) + 1;
    }
  }
  const noticeDaysServed = Math.max(
    0,
    input.noticeDaysServed ?? computedNoticeServed,
  );
  const noticePeriodShortfallDays =
    !noticeRequired || noticeWaived
      ? 0
      : input.noticePeriodShortfallDays !== undefined
        ? Math.max(0, input.noticePeriodShortfallDays)
        : Math.max(0, contractualNoticeDays - noticeDaysServed);

  const dailyBasicRate = lastDrawnBasicSalary / 30;
  const noticePayDeduction = Math.round(
    noticePeriodShortfallDays * dailyBasicRate,
  );
  const employerNoticeCompensation = Math.round(
    Math.max(0, input.employerNoticeDays ?? 0) * dailyBasicRate,
  );

  // 4. Workdays, Attendance & LOP in exit month
  let effectiveStartDay = 1;
  if (
    employee.joiningDate &&
    employee.joiningDate > periodStartDate &&
    employee.joiningDate <= input.leavingDate
  ) {
    const joinDay = Number.parseInt(employee.joiningDate.slice(8, 10), 10);
    if (!Number.isNaN(joinDay) && joinDay >= 1 && joinDay <= leavingDay) {
      effectiveStartDay = joinDay;
    }
  }
  const daysEmployed =
    employee.joiningDate && employee.joiningDate > input.leavingDate
      ? 0
      : Math.max(0, leavingDay - effectiveStartDay + 1);

  const lopSettings = (await ctx.db
    .query("lopSettings")
    .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
    .first()) ?? {
    calculationBasis: "calendar_days" as const,
    includeUnpaidLeave: true,
    includeAbsent: true,
    halfDayFactor: 0.5,
  };

  const empAttendanceAll = await ctx.db
    .query("attendance")
    .withIndex("by_employee_date", (q) =>
      q.eq("employeeId", input.employeeId).gte("date", periodStartDate),
    )
    .collect();
  const exitAttendance = empAttendanceAll.filter(
    (a) => a.workspaceId === workspaceId && a.date <= input.leavingDate,
  );

  let lopDays = 0;
  let paidLeaveDays = 0;
  for (const rec of exitAttendance) {
    if (rec.status === "absent" && lopSettings.includeAbsent) {
      lopDays += 1;
    } else if (
      rec.status === "unpaid_leave" &&
      lopSettings.includeUnpaidLeave
    ) {
      lopDays += 1;
    } else if (rec.status === "half_day") {
      lopDays += lopSettings.halfDayFactor;
    } else if (rec.status === "paid_leave") {
      paidLeaveDays += 1;
    }
  }

  const calculatedPayableDays = Math.max(0, daysEmployed - lopDays);
  const payableDays = Math.max(
    0,
    Math.min(
      totalDaysInPeriod,
      input.payableDaysOverride ?? calculatedPayableDays,
    ),
  );
  const daysWorked = Math.max(0, payableDays - paidLeaveDays);

  // 5. Prorated exit-month entitlement + Regular Payroll Reconciliation
  const prorationRatio =
    totalDaysInPeriod > 0 ? payableDays / totalDaysInPeriod : 0;
  const proratedBasic = Math.round(lastDrawnBasicSalary * prorationRatio);
  const proratedGrossEntitlement = Math.round(
    fullMonthGrossSalary * prorationRatio,
  );
  const proratedAllowances = (latestSalary?.allowances ?? []).map((al) => ({
    ...al,
    amount: Math.round(al.amount * prorationRatio),
  }));
  if (proratedAllowances.length > 0) {
    const sumAllowances = proratedAllowances.reduce((s, a) => s + a.amount, 0);
    const diff = proratedGrossEntitlement - (proratedBasic + sumAllowances);
    const lastIdx = proratedAllowances.length - 1;
    proratedAllowances[lastIdx] = {
      ...proratedAllowances[lastIdx]!,
      amount: Math.max(0, proratedAllowances[lastIdx]!.amount + diff),
    };
  }

  // Check if regular payroll for periodMonth already paid/processed this employee
  const periodRuns = await ctx.db
    .query("payrollRuns")
    .withIndex("by_workspace_period", (q) =>
      q.eq("workspaceId", workspaceId).eq("periodMonth", periodMonth),
    )
    .collect();
  const finalizedRuns = periodRuns.filter(
    (r) =>
      r.runType !== "supplementary" &&
      (r.status === "processed" || r.status === "locked"),
  );

  let regularPayrollAlreadyPaidGross = 0;
  let regularPayrollAlreadyPaidNet = 0;
  let regularPayrollAlreadyPaidStatutory = 0;
  for (const run of finalizedRuns) {
    const item = await ctx.db
      .query("payrollItems")
      .withIndex("by_run", (q) => q.eq("payrollRunId", run._id))
      .filter((q) => q.eq(q.field("employeeId"), input.employeeId))
      .first();
    if (item) {
      regularPayrollAlreadyPaidGross += item.grossSalary;
      regularPayrollAlreadyPaidNet += item.netSalary;
      regularPayrollAlreadyPaidStatutory += item.totalStatutoryDeductions;
    }
  }

  const exitMonthSalaryPayable = Math.max(
    0,
    proratedGrossEntitlement - regularPayrollAlreadyPaidGross,
  );
  if (regularPayrollAlreadyPaidGross > proratedGrossEntitlement) {
    warnings.push(
      `Regular payroll already paid ₹${regularPayrollAlreadyPaidGross} for ${periodMonth}, exceeding prorated exit entitlement ₹${proratedGrossEntitlement}.`,
    );
  }

  // 6. Statutory Deductions on unpaid F&F exit salary portion
  const workspaceCompliance = (await ctx.db
    .query("workspaceCompliance")
    .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
    .first()) ?? {
    epfEnabled: false,
    epfWageCeiling: 15000,
    epfRestrictToCeiling: true,
    epsEnabled: true,
    epsWageCeiling: 15000,
    edliEnabled: true,
    adminChargesEnabled: true,
    esiEnabled: false,
    esiWageCeiling: 21000,
    ptState: undefined,
    ptEnabled: false,
    lwfEnabled: false,
    lwfState: undefined,
  };
  const empComp = await ctx.db
    .query("employeeCompliance")
    .withIndex("by_employee", (q) => q.eq("employeeId", input.employeeId))
    .first();

  let statutoryDeductionsTotal = 0;
  let statutoryBreakdown: Array<{ name: string; amount: number }> = [];
  if (latestSalary && exitMonthSalaryPayable > 0) {
    const unpaidRatio =
      proratedGrossEntitlement > 0
        ? exitMonthSalaryPayable / proratedGrossEntitlement
        : 0;
    const unpaidBasic = Math.round(proratedBasic * unpaidRatio);
    const unpaidAllowances = proratedAllowances.map((a) => ({
      name: a.name,
      amount: Math.round(a.amount * unpaidRatio),
    }));
    const synthSalary = {
      ...latestSalary,
      basicSalary: unpaidBasic,
      grossSalary: exitMonthSalaryPayable,
      allowances: unpaidAllowances,
    };
    const statItem = computeEmployeePayrollItem(
      employee,
      synthSalary,
      [],
      empComp ?? undefined,
      {
        totalDaysInMonth: totalDaysInPeriod,
        month,
        lopSettings,
        workspaceCompliance,
      },
    );
    statutoryBreakdown = statItem.statutoryDeductions
      .filter((d) => d.amount > 0)
      .map((d) => ({ name: d.name, amount: d.amount }));
    statutoryDeductionsTotal = statItem.totalStatutoryDeductions;
  }

  // 7. Leave Encashment (respects systemLeavePreferences.enableEncashment & actual earned balance)
  const leaveSettings = await ctx.db
    .query("systemLeavePreferences")
    .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
    .first();
  const enableEncashment = leaveSettings?.enableEncashment ?? true;

  const carryForwardRows = await ctx.db
    .query("leaveCarryForwardRecords")
    .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
    .filter((q) =>
      q.and(
        q.eq(q.field("employeeId"), input.employeeId),
        q.eq(q.field("leaveType"), "earned"),
      ),
    )
    .collect();
  carryForwardRows.sort((a, b) => b.toPeriod.localeCompare(a.toPeriod));
  const latestCf = carryForwardRows[0];

  let rawEarnedBalance = 0;
  if (latestCf) {
    const approvedEarnedLeavesAfter = (
      await ctx.db
        .query("leaveRequests")
        .withIndex("by_employee", (q) => q.eq("employeeId", input.employeeId))
        .filter((q) =>
          q.and(
            q.eq(q.field("workspaceId"), workspaceId),
            q.eq(q.field("leaveType"), "earned"),
            q.eq(q.field("status"), "approved"),
          ),
        )
        .collect()
    ).filter((lr) => lr.startDate >= `${latestCf.toPeriod}-01`);
    const consumedAfter = approvedEarnedLeavesAfter.reduce(
      (s, l) => s + l.daysCount,
      0,
    );
    rawEarnedBalance = Math.max(
      0,
      latestCf.carriedForwardAmount - consumedAfter,
    );
  }

  const maxEncashCap = leaveSettings?.maxCarryForwardDays ?? 30;
  const eligibleEncashableDays = enableEncashment
    ? Math.min(rawEarnedBalance, maxEncashCap)
    : 0;
  if (!enableEncashment && (input.encashLeaveDays ?? 0) > 0) {
    warnings.push(
      "Leave encashment is disabled in workspace leave settings; encashment forced to ₹0.",
    );
  }
  const encashedLeaveDays = enableEncashment
    ? Math.max(
        0,
        Math.min(
          input.encashLeaveDays ?? eligibleEncashableDays,
          eligibleEncashableDays,
        ),
      )
    : 0;
  const leaveEncashmentAmount = Math.round(encashedLeaveDays * dailyBasicRate);

  // 8. Gratuity: exact elapsed service >= 5 years
  const serviceTenureYears = computeExactTenureYears(
    employee.joiningDate,
    input.leavingDate,
  );
  const completedYears = Math.floor(serviceTenureYears);
  const isGratuityEligible = serviceTenureYears >= 5;
  const gratuityAmount = isGratuityEligible
    ? Math.round((15 * lastDrawnBasicSalary * completedYears) / 26)
    : 0;

  // 9. Approved unpaid incentives
  const allEmpIncentives = await ctx.db
    .query("incentivesAndVariablePay")
    .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
    .filter((q) => q.eq(q.field("employeeId"), input.employeeId))
    .collect();
  const eligibleIncentives = allEmpIncentives.filter((inc) => {
    if (inc.status !== "approved") return false;
    if (inc.type === "recurring_monthly") {
      return (
        inc.periodMonth <= periodMonth &&
        (!inc.endPeriodMonth || periodMonth <= inc.endPeriodMonth)
      );
    }
    return inc.periodMonth <= periodMonth;
  });
  const approvedIncentivesAmount = eligibleIncentives.reduce(
    (s, inc) => s + inc.amount,
    0,
  );
  const sourceIncentiveIds = eligibleIncentives.map((i) => i._id);

  // 10. Approved unpaid reimbursements
  const allEmpReimbursements = await ctx.db
    .query("reimbursementClaims")
    .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
    .filter((q) =>
      q.and(
        q.eq(q.field("employeeId"), input.employeeId),
        q.eq(q.field("status"), "APPROVED"),
      ),
    )
    .collect();
  const reimbursementsPayable = allEmpReimbursements.reduce(
    (s, r) => s + (r.approvedAmount ?? r.claimAmount),
    0,
  );
  const sourceReimbursementIds = allEmpReimbursements.map((r) => r._id);

  // 11. Active loans recovery
  const activeLoans = await ctx.db
    .query("loans")
    .withIndex("by_workspace_employee", (q) =>
      q.eq("workspaceId", workspaceId).eq("employeeId", input.employeeId),
    )
    .filter((q) => q.eq(q.field("status"), "ACTIVE"))
    .collect();
  const computedLoanRecovery = activeLoans.reduce(
    (s, l) => s + Math.max(0, l.outstandingPrincipal),
    0,
  );
  const outstandingLoanRecovery =
    input.outstandingLoanRecoveryOverride !== undefined
      ? Math.max(0, input.outstandingLoanRecoveryOverride)
      : computedLoanRecovery;
  if (
    input.outstandingLoanRecoveryOverride !== undefined &&
    input.outstandingLoanRecoveryOverride < computedLoanRecovery
  ) {
    warnings.push(
      `Loan recovery override (₹${input.outstandingLoanRecoveryOverride}) is below active outstanding principal (₹${computedLoanRecovery}).`,
    );
  }
  const sourceLoanIds = activeLoans.map((l) => l._id);

  // 12. Totals
  const bonusOrExGratia = Math.max(0, input.bonusOrExGratia ?? 0);
  const otherPayableAmount = Math.max(0, input.otherPayableAmount ?? 0);
  const otherDeductions = Math.max(0, input.otherDeductions ?? 0);

  const grossPayable =
    exitMonthSalaryPayable +
    leaveEncashmentAmount +
    gratuityAmount +
    approvedIncentivesAmount +
    bonusOrExGratia +
    employerNoticeCompensation +
    reimbursementsPayable +
    otherPayableAmount;

  const totalDeductions =
    noticePayDeduction +
    outstandingLoanRecovery +
    statutoryDeductionsTotal +
    otherDeductions;

  const netSettlementPayable = Math.max(0, grossPayable - totalDeductions);
  if (totalDeductions > grossPayable) {
    warnings.push(
      `Total deductions (₹${totalDeductions}) exceed gross payable (₹${grossPayable}); net payable clamped to ₹0.`,
    );
  }

  return {
    employee: {
      _id: employee._id,
      firstName: employee.firstName,
      lastName: employee.lastName,
      employeeIdNumber: employee.employeeIdNumber,
      department: employee.department,
      designation: employee.designation,
      joiningDate: employee.joiningDate,
      status: employee.status,
      separationMode: employee.separationMode,
      resignationSubmittedDate: resSubmittedDate,
    },
    hasSalaryStructure: Boolean(latestSalary),
    leavingDate: input.leavingDate,
    settlementDate: input.settlementDate ?? input.leavingDate,
    resignationSubmittedDate: resSubmittedDate,
    separationMode:
      input.separationMode ?? employee.separationMode ?? "resigned",
    reasonForLeaving:
      input.reasonForLeaving ??
      employee.leavingReason ??
      latestResignation?.reason ??
      "Resignation",
    serviceTenureYears,
    lastDrawnBasicSalary,
    fullMonthGrossSalary,
    proratedGrossEntitlement,
    regularPayrollAlreadyPaidGross,
    regularPayrollAlreadyPaidNet,
    regularPayrollAlreadyPaidStatutory,
    exitMonthSalaryPayable,
    noticeRequired,
    contractualNoticeDays,
    noticeDaysServed,
    noticeWaived,
    noticePeriodShortfallDays,
    noticePayDeduction,
    employerNoticeCompensation,
    totalDaysInPeriod,
    daysEmployed,
    daysWorked,
    paidLeaveDays,
    lopDays,
    payableDays,
    enableEncashment,
    availableEarnedBalance: rawEarnedBalance,
    eligibleEncashableDays,
    earnedLeaveDaysBalance: encashedLeaveDays,
    dailyEncashmentRate: Math.round(dailyBasicRate),
    leaveEncashmentAmount,
    isGratuityEligible,
    gratuityAmount,
    approvedIncentivesAmount,
    bonusOrExGratia,
    reimbursementsPayable,
    otherPayableAmount,
    grossPayable,
    outstandingLoanRecovery,
    statutoryDeductionsTotal,
    statutoryBreakdown,
    otherDeductions,
    totalDeductions,
    netSettlementPayable,
    remarks: input.remarks?.trim(),
    warnings,
    sourceIncentiveIds,
    sourceLoanIds,
    sourceReimbursementIds,
    sourceIncentives: eligibleIncentives.map((i) => ({
      _id: i._id,
      title: i.title,
      type: i.type,
      amount: i.amount,
      periodMonth: i.periodMonth,
    })),
    sourceLoans: activeLoans.map((l) => ({
      _id: l._id,
      loanType: l.loanType,
      outstandingPrincipal: l.outstandingPrincipal,
    })),
    sourceReimbursements: allEmpReimbursements.map((r) => ({
      _id: r._id,
      claimNumber: r.claimNumber,
      amount: r.approvedAmount ?? r.claimAmount,
    })),
  };
}

const fnfInputArgs = {
  workspaceId: v.id("workspaces"),
  employeeId: v.id("employees"),
  leavingDate: v.string(),
  settlementDate: v.optional(v.string()),
  resignationSubmittedDate: v.optional(v.string()),
  separationMode: v.optional(v.string()),
  reasonForLeaving: v.optional(v.string()),
  noticeRequired: v.optional(v.boolean()),
  contractualNoticeDays: v.optional(v.number()),
  noticeDaysServed: v.optional(v.number()),
  noticeWaived: v.optional(v.boolean()),
  employerNoticeDays: v.optional(v.number()),
  payableDaysOverride: v.optional(v.number()),
  encashLeaveDays: v.optional(v.number()),
  bonusOrExGratia: v.optional(v.number()),
  otherPayableAmount: v.optional(v.number()),
  otherDeductions: v.optional(v.number()),
  outstandingLoanRecoveryOverride: v.optional(v.number()),
  noticePeriodShortfallDays: v.optional(v.number()),
  remarks: v.optional(v.string()),
};

export const previewFnfSettlement = query({
  args: fnfInputArgs,
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);
    const { workspaceId, ...rest } = args;
    return await computeFnfPreviewHelper(ctx, workspaceId, rest);
  },
});

export const calculateFnfSettlement = mutation({
  args: fnfInputArgs,
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    // Prevent duplicate non-cancelled settlement for same employee
    const existing = await ctx.db
      .query("fnfSettlements")
      .withIndex("by_workspace_employee", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("employeeId", args.employeeId),
      )
      .collect();
    const activeExisting = existing.find(
      (s) => s.clearanceStatus !== "CANCELLED",
    );
    if (activeExisting) {
      throw new ConvexError(
        "An active Full & Final settlement already exists for this employee.",
      );
    }

    const { workspaceId, ...rest } = args;
    const calc = await computeFnfPreviewHelper(ctx, workspaceId, rest);
    const now = Date.now();

    const settlementId = await ctx.db.insert("fnfSettlements", {
      workspaceId,
      employeeId: args.employeeId,
      leavingDate: calc.leavingDate,
      settlementDate: calc.settlementDate,
      resignationSubmittedDate: calc.resignationSubmittedDate,
      separationMode: calc.separationMode,
      reasonForLeaving: calc.reasonForLeaving,
      serviceTenureYears: calc.serviceTenureYears,
      lastDrawnBasicSalary: calc.lastDrawnBasicSalary,
      exitMonthSalaryPayable: calc.exitMonthSalaryPayable,
      earnedLeaveDaysBalance: calc.earnedLeaveDaysBalance,
      leaveEncashmentAmount: calc.leaveEncashmentAmount,
      isGratuityEligible: calc.isGratuityEligible,
      gratuityAmount: calc.gratuityAmount,
      bonusOrExGratia: calc.bonusOrExGratia,
      grossPayable: calc.grossPayable,
      noticeRequired: calc.noticeRequired,
      contractualNoticeDays: calc.contractualNoticeDays,
      noticeDaysServed: calc.noticeDaysServed,
      noticeWaived: calc.noticeWaived,
      noticePeriodShortfallDays: calc.noticePeriodShortfallDays,
      noticePayDeduction: calc.noticePayDeduction,
      employerNoticeCompensation: calc.employerNoticeCompensation,
      totalDaysInPeriod: calc.totalDaysInPeriod,
      daysEmployed: calc.daysEmployed,
      daysWorked: calc.daysWorked,
      paidLeaveDays: calc.paidLeaveDays,
      lopDays: calc.lopDays,
      payableDays: calc.payableDays,
      fullMonthGrossSalary: calc.fullMonthGrossSalary,
      regularPayrollAlreadyPaidGross: calc.regularPayrollAlreadyPaidGross,
      regularPayrollAlreadyPaidNet: calc.regularPayrollAlreadyPaidNet,
      regularPayrollAlreadyPaidStatutory:
        calc.regularPayrollAlreadyPaidStatutory,
      approvedIncentivesAmount: calc.approvedIncentivesAmount,
      reimbursementsPayable: calc.reimbursementsPayable,
      otherPayableAmount: calc.otherPayableAmount,
      outstandingLoanRecovery: calc.outstandingLoanRecovery,
      statutoryDeductionsTotal: calc.statutoryDeductionsTotal,
      statutoryBreakdown: calc.statutoryBreakdown,
      otherDeductions: calc.otherDeductions,
      totalDeductions: calc.totalDeductions,
      netSettlementPayable: calc.netSettlementPayable,
      remarks: calc.remarks,
      warnings: calc.warnings,
      sourceIncentiveIds: calc.sourceIncentiveIds,
      sourceLoanIds: calc.sourceLoanIds,
      sourceReimbursementIds: calc.sourceReimbursementIds,
      clearanceStatus: "DRAFT",
      isLocked: false,
      calculatedBy: userId,
      createdAt: now,
      updatedAt: now,
    });

    await audit(ctx, workspaceId, userId, "fnf.calculated", {
      settlementId,
      employeeId: args.employeeId,
      leavingDate: calc.leavingDate,
      netPayable: calc.netSettlementPayable,
    });

    return settlementId;
  },
});

export const updateFnfSettlement = mutation({
  args: {
    settlementId: v.id("fnfSettlements"),
    ...fnfInputArgs,
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const existing = await ctx.db.get(args.settlementId);
    if (!existing || existing.workspaceId !== args.workspaceId) {
      throw new ConvexError("Settlement record not found.");
    }
    if (existing.isLocked) {
      throw new ConvexError(
        "Settlement is locked. Unlock it before making edits.",
      );
    }
    if (
      existing.clearanceStatus === "APPROVED" ||
      existing.clearanceStatus === "PAID" ||
      existing.clearanceStatus === "CANCELLED"
    ) {
      throw new ConvexError(
        `Cannot edit a settlement with status ${existing.clearanceStatus}.`,
      );
    }

    const { workspaceId, settlementId, ...rest } = args;
    const calc = await computeFnfPreviewHelper(ctx, workspaceId, rest);

    await ctx.db.patch(settlementId, {
      leavingDate: calc.leavingDate,
      settlementDate: calc.settlementDate,
      resignationSubmittedDate: calc.resignationSubmittedDate,
      separationMode: calc.separationMode,
      reasonForLeaving: calc.reasonForLeaving,
      serviceTenureYears: calc.serviceTenureYears,
      lastDrawnBasicSalary: calc.lastDrawnBasicSalary,
      exitMonthSalaryPayable: calc.exitMonthSalaryPayable,
      earnedLeaveDaysBalance: calc.earnedLeaveDaysBalance,
      leaveEncashmentAmount: calc.leaveEncashmentAmount,
      isGratuityEligible: calc.isGratuityEligible,
      gratuityAmount: calc.gratuityAmount,
      bonusOrExGratia: calc.bonusOrExGratia,
      grossPayable: calc.grossPayable,
      noticeRequired: calc.noticeRequired,
      contractualNoticeDays: calc.contractualNoticeDays,
      noticeDaysServed: calc.noticeDaysServed,
      noticeWaived: calc.noticeWaived,
      noticePeriodShortfallDays: calc.noticePeriodShortfallDays,
      noticePayDeduction: calc.noticePayDeduction,
      employerNoticeCompensation: calc.employerNoticeCompensation,
      totalDaysInPeriod: calc.totalDaysInPeriod,
      daysEmployed: calc.daysEmployed,
      daysWorked: calc.daysWorked,
      paidLeaveDays: calc.paidLeaveDays,
      lopDays: calc.lopDays,
      payableDays: calc.payableDays,
      fullMonthGrossSalary: calc.fullMonthGrossSalary,
      regularPayrollAlreadyPaidGross: calc.regularPayrollAlreadyPaidGross,
      regularPayrollAlreadyPaidNet: calc.regularPayrollAlreadyPaidNet,
      regularPayrollAlreadyPaidStatutory:
        calc.regularPayrollAlreadyPaidStatutory,
      approvedIncentivesAmount: calc.approvedIncentivesAmount,
      reimbursementsPayable: calc.reimbursementsPayable,
      otherPayableAmount: calc.otherPayableAmount,
      outstandingLoanRecovery: calc.outstandingLoanRecovery,
      statutoryDeductionsTotal: calc.statutoryDeductionsTotal,
      statutoryBreakdown: calc.statutoryBreakdown,
      otherDeductions: calc.otherDeductions,
      totalDeductions: calc.totalDeductions,
      netSettlementPayable: calc.netSettlementPayable,
      remarks: calc.remarks,
      warnings: calc.warnings,
      sourceIncentiveIds: calc.sourceIncentiveIds,
      sourceLoanIds: calc.sourceLoanIds,
      sourceReimbursementIds: calc.sourceReimbursementIds,
      updatedAt: Date.now(),
    });

    await audit(ctx, workspaceId, userId, "fnf.updated", {
      settlementId,
      employeeId: args.employeeId,
      netPayable: calc.netSettlementPayable,
    });

    return settlementId;
  },
});

export const listFnfSettlements = query({
  args: {
    workspaceId: v.id("workspaces"),
    employeeId: v.optional(v.id("employees")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    let settlements = await ctx.db
      .query("fnfSettlements")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .order("desc")
      .collect();

    if (args.employeeId) {
      settlements = settlements.filter((s) => s.employeeId === args.employeeId);
    }

    const employees = await ctx.db
      .query("employees")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", args.workspaceId))
      .collect();
    const empMap = new Map(employees.map((e) => [e._id, e]));

    return settlements.map((s) => {
      const emp = empMap.get(s.employeeId);
      return {
        ...s,
        employeeName: emp
          ? `${emp.firstName} ${emp.lastName}`
          : "Unknown Employee",
        employeeIdNumber:
          emp?.employeeIdNumber ??
          `EMP-${String(s.employeeId).slice(-4).toUpperCase()}`,
        department: emp?.department ?? "General",
        designation: emp?.designation ?? "Employee",
        joiningDate: emp?.joiningDate,
      };
    });
  },
});

export const getFnfSettlementStatement = query({
  args: {
    workspaceId: v.id("workspaces"),
    settlementId: v.id("fnfSettlements"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const settlement = await ctx.db.get(args.settlementId);
    if (!settlement || settlement.workspaceId !== args.workspaceId) {
      throw new ConvexError("Settlement record not found.");
    }
    const workspace = await ctx.db.get(args.workspaceId);
    const employee = await ctx.db.get(settlement.employeeId);

    return {
      workspaceName: workspace?.name ?? "IndiaPay Workspace",
      employeeName: employee
        ? `${employee.firstName} ${employee.lastName}`
        : "Unknown Employee",
      employeeIdNumber:
        employee?.employeeIdNumber ??
        `EMP-${String(settlement.employeeId).slice(-4).toUpperCase()}`,
      department: employee?.department ?? "General",
      designation: employee?.designation ?? "Employee",
      joiningDate: employee?.joiningDate,
      pan: employee?.pan,
      bankName: employee?.bankName,
      bankAccountNumber: employee?.bankAccountNumber,
      ifscCode: employee?.ifscCode,
      ...settlement,
    };
  },
});

export const getMyFnfSettlement = query({
  args: {
    workspaceId: v.id("workspaces"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireMember(ctx, userId, args.workspaceId);

    const me = await ctx.db
      .query("employees")
      .withIndex("by_workspace_user", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("userId", userId),
      )
      .first();
    if (!me) return null;

    const rows = await ctx.db
      .query("fnfSettlements")
      .withIndex("by_workspace_employee", (q) =>
        q.eq("workspaceId", args.workspaceId).eq("employeeId", me._id),
      )
      .order("desc")
      .collect();

    const visible = rows.find(
      (r) => r.clearanceStatus === "APPROVED" || r.clearanceStatus === "PAID",
    );
    if (!visible) return null;

    const workspace = await ctx.db.get(args.workspaceId);
    // Strip internal admin remarks before returning to employee ESS
    const { remarks: _internalRemarks, ...safeFields } = visible;
    return {
      ...safeFields,
      workspaceName: workspace?.name ?? "IndiaPay Workspace",
      employeeName: `${me.firstName} ${me.lastName}`,
      employeeIdNumber:
        me.employeeIdNumber ?? `EMP-${String(me._id).slice(-4).toUpperCase()}`,
      department: me.department ?? "General",
      designation: me.designation ?? "Employee",
      joiningDate: me.joiningDate,
    };
  },
});

export const approveFnfSettlement = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    settlementId: v.id("fnfSettlements"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const settlement = await ctx.db.get(args.settlementId);
    if (!settlement || settlement.workspaceId !== args.workspaceId) {
      throw new ConvexError("Settlement record not found.");
    }
    if (
      settlement.clearanceStatus !== "DRAFT" &&
      settlement.clearanceStatus !== "DEPT_CLEARANCE_PENDING"
    ) {
      throw new ConvexError(
        `Cannot approve settlement in ${settlement.clearanceStatus} status.`,
      );
    }

    const now = Date.now();
    await ctx.db.patch(args.settlementId, {
      clearanceStatus: "APPROVED",
      approvedBy: userId,
      approvedAt: now,
      updatedAt: now,
    });

    await audit(ctx, args.workspaceId, userId, "fnf.approved", {
      settlementId: args.settlementId,
      employeeId: settlement.employeeId,
      netPayable: settlement.netSettlementPayable,
    });

    return { success: true };
  },
});

export const recordFnfPayout = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    settlementId: v.id("fnfSettlements"),
    paymentMode: v.string(),
    paymentReference: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const settlement = await ctx.db.get(args.settlementId);
    if (!settlement || settlement.workspaceId !== args.workspaceId) {
      throw new ConvexError("Settlement record not found.");
    }
    if (settlement.clearanceStatus === "PAID") {
      throw new ConvexError("Settlement has already been paid.");
    }
    if (settlement.clearanceStatus !== "APPROVED") {
      throw new ConvexError(
        `Settlement must be APPROVED before payout (current status: ${settlement.clearanceStatus}).`,
      );
    }
    if (!args.paymentReference.trim()) {
      throw new ConvexError("Payment reference is required.");
    }

    const now = Date.now();
    await ctx.db.patch(args.settlementId, {
      clearanceStatus: "PAID",
      paidAt: now,
      paidBy: userId,
      paymentMode: args.paymentMode.trim(),
      paymentReference: args.paymentReference.trim(),
      isLocked: true,
      lockedBy: userId,
      lockedAt: now,
      updatedAt: now,
    });

    // Mark source incentives as paid
    for (const incId of settlement.sourceIncentiveIds ?? []) {
      const inc = await ctx.db.get(incId);
      if (inc && inc.status === "approved") {
        await ctx.db.patch(incId, { status: "paid" });
      }
    }

    // Mark source reimbursements as SETTLED
    for (const rId of settlement.sourceReimbursementIds ?? []) {
      const reimb = await ctx.db.get(rId);
      if (reimb && reimb.status === "APPROVED") {
        await ctx.db.patch(rId, { status: "SETTLED", updatedAt: now });
      }
    }

    // Close recovered active loans if full outstanding recovered
    if (settlement.outstandingLoanRecovery > 0) {
      let remainingRecovery = settlement.outstandingLoanRecovery;
      for (const loanId of settlement.sourceLoanIds ?? []) {
        const loan = await ctx.db.get(loanId);
        if (!loan || loan.status !== "ACTIVE" || remainingRecovery <= 0)
          continue;
        const applied = Math.min(loan.outstandingPrincipal, remainingRecovery);
        const newOutstanding = Math.max(0, loan.outstandingPrincipal - applied);
        remainingRecovery -= applied;
        await ctx.db.patch(loanId, {
          outstandingPrincipal: newOutstanding,
          totalRepaid: loan.totalRepaid + applied,
          ...(newOutstanding === 0
            ? {
                status: "CLOSED" as const,
                closedAt: now,
                closedBy: userId,
                closureReason: "Recovered via Full & Final Settlement",
              }
            : {}),
          updatedAt: now,
        });
      }
    }

    // Mark employee exited cleanly
    const emp = await ctx.db.get(settlement.employeeId);
    if (emp && emp.workspaceId === args.workspaceId) {
      await ctx.db.patch(emp._id, {
        hasLeftOrganization: true,
        status: "inactive",
        leavingDate: settlement.leavingDate,
        leavingReason: settlement.reasonForLeaving,
        updatedAt: now,
      });

      if (emp.userId) {
        const member = await ctx.db
          .query("members")
          .withIndex("by_user_workspace", (q) =>
            q.eq("userId", emp.userId!).eq("workspaceId", args.workspaceId),
          )
          .unique();
        if (member && member.status !== "suspended") {
          if (member.role === "admin" || member.role === "owner") {
            await assertAnotherUsableAdminExists(
              ctx,
              args.workspaceId,
              member._id,
              "Cannot offboard the last usable administrator of the workspace",
            );
          }
          const previousRole = member.role;
          const previousStatus = member.status ?? "active";
          await ctx.db.patch(member._id, {
            status: "suspended",
            role: "member",
          });
          await audit(ctx, args.workspaceId, userId, "fnf.access_revoked", {
            settlementId: args.settlementId,
            employeeId: settlement.employeeId,
            targetUserId: emp.userId,
            previousRole,
            previousStatus,
            newRole: "member",
            newStatus: "suspended",
            timestamp: now,
          });
        }
      }
    }

    await audit(ctx, args.workspaceId, userId, "fnf.paid", {
      settlementId: args.settlementId,
      employeeId: settlement.employeeId,
      amount: settlement.netSettlementPayable,
      paymentMode: args.paymentMode.trim(),
      paymentReference: args.paymentReference.trim(),
    });

    return { success: true };
  },
});

export const cancelFnfSettlement = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    settlementId: v.id("fnfSettlements"),
    cancellationReason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const settlement = await ctx.db.get(args.settlementId);
    if (!settlement || settlement.workspaceId !== args.workspaceId) {
      throw new ConvexError("Settlement record not found.");
    }
    if (settlement.clearanceStatus === "PAID") {
      throw new ConvexError("Cannot cancel a settlement that is already PAID.");
    }
    if (settlement.isLocked) {
      throw new ConvexError("Unlock settlement before cancelling.");
    }

    const now = Date.now();
    await ctx.db.patch(args.settlementId, {
      clearanceStatus: "CANCELLED",
      cancelledBy: userId,
      cancelledAt: now,
      cancellationReason: args.cancellationReason?.trim(),
      updatedAt: now,
    });

    await audit(ctx, args.workspaceId, userId, "fnf.cancelled", {
      settlementId: args.settlementId,
      employeeId: settlement.employeeId,
      reason: args.cancellationReason?.trim(),
    });

    return { success: true };
  },
});

export const toggleFnfLock = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    settlementId: v.id("fnfSettlements"),
    lock: v.boolean(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireRole(ctx, userId, args.workspaceId, ["admin"]);

    const settlement = await ctx.db.get(args.settlementId);
    if (!settlement || settlement.workspaceId !== args.workspaceId) {
      throw new ConvexError("Settlement record not found.");
    }
    if (!args.lock && settlement.clearanceStatus === "PAID") {
      throw new ConvexError("Paid settlements cannot be unlocked.");
    }

    const now = Date.now();
    await ctx.db.patch(args.settlementId, {
      isLocked: args.lock,
      lockedBy: args.lock ? userId : undefined,
      lockedAt: args.lock ? now : undefined,
      updatedAt: now,
    });

    await audit(
      ctx,
      args.workspaceId,
      userId,
      args.lock ? "fnf.locked" : "fnf.unlocked",
      {
        settlementId: args.settlementId,
        employeeId: settlement.employeeId,
      },
    );

    return { success: true, isLocked: args.lock };
  },
});
