import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import schema from "./schema";

type ModuleLoader = Record<string, () => Promise<unknown>>;
const metaWithGlob = import.meta as unknown as {
  glob?: (patterns: string[]) => ModuleLoader;
};

const modules: ModuleLoader =
  typeof metaWithGlob.glob === "function"
    ? metaWithGlob.glob(["./**/*.*s", "!./**/*.test.*"])
    : {
        "./fnfSettlement.ts": () => import("./fnfSettlement"),
        "./secureBackendFoundation.ts": () =>
          import("./secureBackendFoundation"),
        "./resignation.ts": () => import("./resignation"),
        "./payroll.ts": () => import("./payroll"),
        "./payrollLifecycle.ts": () => import("./payrollLifecycle"),
        "./payrollRevisionsHelper.ts": () => import("./payrollRevisionsHelper"),
        "./payrollLeaveCarryForward.ts": () =>
          import("./payrollLeaveCarryForward"),
        "./payrollLoanHelper.ts": () => import("./payrollLoanHelper"),
        "./payrollReimbursementHelper.ts": () =>
          import("./payrollReimbursementHelper"),
        "./loans.ts": () => import("./loans"),
        "./leaves.ts": () => import("./leaves"),
        "./salaries.ts": () => import("./salaries"),
        "./employees.ts": () => import("./employees"),
        "./orgs.ts": () => import("./orgs"),
        "./schema.ts": () => import("./schema"),
        "./auditLog.ts": () => import("./auditLog"),
        "./audit.ts": () => import("./audit"),
        "./statutory.ts": () => import("./statutory"),
        "./statutoryReports.ts": () => import("./statutoryReports"),
        "./auth.config.ts": () => import("./auth.config"),
        "./auth.ts": () => import("./auth"),
        "./_generated/api.js": () => import("./_generated/api.js"),
        "./_generated/server.js": () => import("./_generated/server.js"),
      };

const as = (userId: Id<"users">) => ({
  subject: userId,
  issuer: "https://auth.indiapaypayroll.com",
});

async function setupWorkspace(t: ReturnType<typeof convexTest>) {
  const now = Date.now();
  return t.run(async (ctx: MutationCtx) => {
    const adminUser = await ctx.db.insert("users", {
      name: "F&F Admin",
      email: "fnf-admin@indiapay.test",
      emailVerificationTime: now,
    });
    const empUser = await ctx.db.insert("users", {
      name: "Rohan Exit",
      email: "rohan@indiapay.test",
      emailVerificationTime: now,
    });
    const otherEmpUser = await ctx.db.insert("users", {
      name: "Other Employee",
      email: "other@indiapay.test",
      emailVerificationTime: now,
    });
    const foreignAdmin = await ctx.db.insert("users", {
      name: "Foreign Admin",
      email: "foreign@indiapay.test",
      emailVerificationTime: now,
    });

    const ws = await ctx.db.insert("workspaces", {
      name: "IndiaPay F&F Corp",
      ownerId: adminUser,
      createdAt: now,
    });
    const foreignWs = await ctx.db.insert("workspaces", {
      name: "Foreign Corp",
      ownerId: foreignAdmin,
      createdAt: now,
    });

    await ctx.db.insert("members", {
      workspaceId: ws,
      userId: adminUser,
      role: "admin",
      status: "active",
      createdAt: now,
    });
    await ctx.db.insert("members", {
      workspaceId: ws,
      userId: empUser,
      role: "member",
      status: "active",
      createdAt: now,
    });
    await ctx.db.insert("members", {
      workspaceId: ws,
      userId: otherEmpUser,
      role: "member",
      status: "active",
      createdAt: now,
    });
    await ctx.db.insert("members", {
      workspaceId: foreignWs,
      userId: foreignAdmin,
      role: "admin",
      status: "active",
      createdAt: now,
    });

    const emp = await ctx.db.insert("employees", {
      workspaceId: ws,
      userId: empUser,
      employeeIdNumber: "EMP-101",
      firstName: "Rohan",
      lastName: "Exit",
      email: "rohan@indiapay.test",
      department: "Engineering",
      designation: "SDE",
      joiningDate: "2020-01-10",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });

    const otherEmp = await ctx.db.insert("employees", {
      workspaceId: ws,
      userId: otherEmpUser,
      employeeIdNumber: "EMP-102",
      firstName: "Other",
      lastName: "Peer",
      email: "other@indiapay.test",
      department: "Sales",
      designation: "Rep",
      joiningDate: "2025-01-10",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });

    return {
      adminUser,
      empUser,
      otherEmpUser,
      foreignAdmin,
      ws,
      foreignWs,
      emp,
      otherEmp,
    };
  });
}

describe("IndiaPay — Enterprise F&F Settlement End-to-End Suite", () => {
  test("1. Mid-month exit, multiple salary revisions, LOP, leave encashment, gratuity, loans, incentives, preview parity & ESS", async () => {
    const t = convexTest(schema, modules);
    const {
      adminUser,
      empUser,
      otherEmpUser,
      foreignAdmin,
      ws,
      foreignWs,
      emp,
    } = await setupWorkspace(t);

    const loanId = await t.run(async (ctx: MutationCtx) => {
      const now = Date.now();
      // Older salary revision (₹15,000 basic) + Newer salary revision (₹30,000 basic / ₹60,000 gross)
      await ctx.db.insert("salaries", {
        workspaceId: ws,
        employeeId: emp,
        basicSalary: 15000,
        grossSalary: 30000,
        allowances: [{ name: "HRA", amount: 15000 }],
        deductions: [],
        effectiveDate: new Date("2020-01-10").getTime(),
        createdAt: now - 10000,
      });
      await ctx.db.insert("salaries", {
        workspaceId: ws,
        employeeId: emp,
        basicSalary: 30000,
        grossSalary: 60000,
        allowances: [
          { name: "HRA", amount: 15000 },
          { name: "Special Allowance", amount: 15000 },
        ],
        deductions: [],
        effectiveDate: new Date("2026-04-01").getTime(),
        createdAt: now,
      });

      // Leave settings (encashment enabled) + 10 carried-forward earned days
      await ctx.db.insert("systemLeavePreferences", {
        workspaceId: ws,
        leaveYearStartMonth: 1,
        enableCarryForward: true,
        maxCarryForwardDays: 30,
        enableEncashment: true,
        probationLeaveAllowed: true,
        negativeBalanceAllowed: false,
        updatedAt: now,
      });
      await ctx.db.insert("leaveCarryForwardRecords", {
        workspaceId: ws,
        employeeId: emp,
        leaveType: "earned",
        fromPeriod: "2026-10",
        toPeriod: "2026-11",
        openingBalance: 9,
        accruedInPeriod: 1,
        consumedInPeriod: 0,
        closingBalance: 10,
        carriedForwardAmount: 10,
        lapsedAmount: 0,
        rolloverTimestamp: now,
      });

      // 1 LOP day in Dec 2026 before 2026-12-15
      await ctx.db.insert("attendance", {
        workspaceId: ws,
        employeeId: emp,
        date: "2026-12-05",
        status: "absent",
        createdAt: now,
        updatedAt: now,
      });

      // Active loan ₹10,000
      return await ctx.db.insert("loans", {
        workspaceId: ws,
        employeeId: emp,
        loanType: "SALARY_ADVANCE",
        principalAmount: 10000,
        interestRatePercent: 0,
        tenureMonths: 2,
        monthlyEmiAmount: 5000,
        outstandingPrincipal: 10000,
        totalRepaid: 0,
        status: "ACTIVE",
        createdAt: now,
        updatedAt: now,
      });
    });

    // Approved unpaid bonus ₹5,000 + cancelled bonus ₹4,000 (excluded)
    const incId = await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollRevisionsHelper.createIncentive, {
        workspaceId: ws,
        employeeId: emp,
        title: "Exit Bonus",
        type: "bonus",
        amount: 5000,
        periodMonth: "2026-12",
        isTaxable: true,
      });
    await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollRevisionsHelper.approveIncentive, {
        workspaceId: ws,
        incentiveId: incId,
      });
    await t.run(async (ctx: MutationCtx) => {
      await ctx.db.insert("incentivesAndVariablePay", {
        workspaceId: ws,
        employeeId: emp,
        title: "Cancelled Bonus",
        type: "bonus",
        amount: 4000,
        periodMonth: "2026-12",
        isTaxable: true,
        status: "cancelled",
        createdAt: Date.now(),
      });
    });

    const fnfArgs = {
      workspaceId: ws,
      employeeId: emp,
      leavingDate: "2026-12-15",
      reasonForLeaving: "Resignation",
      noticeRequired: true,
      contractualNoticeDays: 30,
      noticeDaysServed: 25,
      employerNoticeDays: 2,
      remarks: "Internal HR note: good standing",
    };

    const preview = await t
      .withIdentity(as(adminUser))
      .query(api.fnfSettlement.previewFnfSettlement, fnfArgs);

    expect(preview.lastDrawnBasicSalary).toBe(30000);
    expect(preview.daysEmployed).toBe(15);
    expect(preview.lopDays).toBe(1);
    expect(preview.payableDays).toBe(14);
    expect(preview.exitMonthSalaryPayable).toBe(Math.round((60000 * 14) / 31));
    expect(preview.earnedLeaveDaysBalance).toBe(10);
    expect(preview.leaveEncashmentAmount).toBe(10000); // 10 * 30000/30
    expect(preview.isGratuityEligible).toBe(true); // 2020-01-10 -> 2026-12-15 >= 5 yrs
    expect(preview.gratuityAmount).toBe(Math.round((15 * 30000 * 6) / 26));
    expect(preview.approvedIncentivesAmount).toBe(5000);
    expect(preview.noticePayDeduction).toBe(5000); // 5 shortfall days * 1000
    expect(preview.employerNoticeCompensation).toBe(2000); // 2 days * 1000
    expect(preview.outstandingLoanRecovery).toBe(10000);

    // Create settlement & verify preview parity
    const settlementId = await t
      .withIdentity(as(adminUser))
      .mutation(api.fnfSettlement.calculateFnfSettlement, fnfArgs);

    const statement = await t
      .withIdentity(as(adminUser))
      .query(api.fnfSettlement.getFnfSettlementStatement, {
        workspaceId: ws,
        settlementId,
      });
    expect(statement.grossPayable).toBe(preview.grossPayable);
    expect(statement.totalDeductions).toBe(preview.totalDeductions);
    expect(statement.netSettlementPayable).toBe(preview.netSettlementPayable);

    // Duplicate settlement prevented
    await expect(
      t
        .withIdentity(as(adminUser))
        .mutation(api.fnfSettlement.calculateFnfSettlement, fnfArgs),
    ).rejects.toThrow(/already exists/);

    // ESS hides DRAFT settlement
    expect(
      await t
        .withIdentity(as(empUser))
        .query(api.fnfSettlement.getMyFnfSettlement, { workspaceId: ws }),
    ).toBeNull();

    // Cannot pay before approval
    await expect(
      t
        .withIdentity(as(adminUser))
        .mutation(api.fnfSettlement.recordFnfPayout, {
          workspaceId: ws,
          settlementId,
          paymentMode: "NEFT",
          paymentReference: "UTR-001",
        }),
    ).rejects.toThrow(/must be APPROVED/);

    // Lock & unlock before approval
    await t
      .withIdentity(as(adminUser))
      .mutation(api.fnfSettlement.toggleFnfLock, {
        workspaceId: ws,
        settlementId,
        lock: true,
      });
    await expect(
      t
        .withIdentity(as(adminUser))
        .mutation(api.fnfSettlement.updateFnfSettlement, {
          settlementId,
          ...fnfArgs,
        }),
    ).rejects.toThrow(/locked/);
    await t
      .withIdentity(as(adminUser))
      .mutation(api.fnfSettlement.toggleFnfLock, {
        workspaceId: ws,
        settlementId,
        lock: false,
      });

    // Approve -> visible in ESS without internal remarks
    await t
      .withIdentity(as(adminUser))
      .mutation(api.fnfSettlement.approveFnfSettlement, {
        workspaceId: ws,
        settlementId,
      });
    const essApproved = await t
      .withIdentity(as(empUser))
      .query(api.fnfSettlement.getMyFnfSettlement, { workspaceId: ws });
    expect(essApproved?.netSettlementPayable).toBe(
      preview.netSettlementPayable,
    );
    expect(
      (essApproved as { remarks?: string } | null)?.remarks,
    ).toBeUndefined();

    // Other employee & foreign admin cannot view
    expect(
      await t
        .withIdentity(as(otherEmpUser))
        .query(api.fnfSettlement.getMyFnfSettlement, { workspaceId: ws }),
    ).toBeNull();
    await expect(
      t
        .withIdentity(as(foreignAdmin))
        .query(api.fnfSettlement.getFnfSettlementStatement, {
          workspaceId: foreignWs,
          settlementId,
        }),
    ).rejects.toThrow(/not found/);

    // Record payout -> closes loan, marks incentive paid, locks settlement, marks employee inactive
    await t
      .withIdentity(as(adminUser))
      .mutation(api.fnfSettlement.recordFnfPayout, {
        workspaceId: ws,
        settlementId,
        paymentMode: "NEFT",
        paymentReference: "UTR-202612-001",
      });

    // Duplicate payout prevented & unlock prevented
    await expect(
      t
        .withIdentity(as(adminUser))
        .mutation(api.fnfSettlement.recordFnfPayout, {
          workspaceId: ws,
          settlementId,
          paymentMode: "NEFT",
          paymentReference: "UTR-202612-002",
        }),
    ).rejects.toThrow(/already been paid/);
    await expect(
      t.withIdentity(as(adminUser)).mutation(api.fnfSettlement.toggleFnfLock, {
        workspaceId: ws,
        settlementId,
        lock: false,
      }),
    ).rejects.toThrow(/cannot be unlocked/);

    const loanAfter = await t.run(async (ctx: MutationCtx) =>
      ctx.db.get(loanId),
    );
    const incAfter = await t.run(async (ctx: MutationCtx) => ctx.db.get(incId));
    expect(loanAfter?.status).toBe("CLOSED");
    expect(loanAfter?.outstandingPrincipal).toBe(0);
    expect(incAfter?.status).toBe("paid");

    // Audit trail completeness
    const logs = await t.run(async (ctx: MutationCtx) =>
      ctx.db
        .query("auditLogs")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", ws))
        .collect(),
    );
    for (const act of [
      "fnf.calculated",
      "fnf.locked",
      "fnf.unlocked",
      "fnf.approved",
      "fnf.paid",
    ]) {
      expect(logs.some((l) => l.action === act)).toBe(true);
    }
  });

  test("2. Missing salary structure, disabled leave encashment, last-day exit, and cancellation", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, ws, otherEmp } = await setupWorkspace(t);

    await t.run(async (ctx: MutationCtx) => {
      await ctx.db.insert("systemLeavePreferences", {
        workspaceId: ws,
        leaveYearStartMonth: 1,
        enableCarryForward: true,
        maxCarryForwardDays: 30,
        enableEncashment: false,
        probationLeaveAllowed: true,
        negativeBalanceAllowed: false,
        updatedAt: Date.now(),
      });
    });

    // No salary structure -> never invents fallback, warns & returns 0
    const missingSalPreview = await t
      .withIdentity(as(adminUser))
      .query(api.fnfSettlement.previewFnfSettlement, {
        workspaceId: ws,
        employeeId: otherEmp,
        leavingDate: "2026-12-31",
        encashLeaveDays: 5,
      });
    expect(missingSalPreview.hasSalaryStructure).toBe(false);
    expect(missingSalPreview.lastDrawnBasicSalary).toBe(0);
    expect(missingSalPreview.leaveEncashmentAmount).toBe(0);
    expect(missingSalPreview.warnings.length).toBeGreaterThanOrEqual(2);

    const id = await t
      .withIdentity(as(adminUser))
      .mutation(api.fnfSettlement.calculateFnfSettlement, {
        workspaceId: ws,
        employeeId: otherEmp,
        leavingDate: "2026-12-31",
      });
    await t
      .withIdentity(as(adminUser))
      .mutation(api.fnfSettlement.cancelFnfSettlement, {
        workspaceId: ws,
        settlementId: id,
        cancellationReason: "Retracted resignation",
      });

    // After cancellation, a new settlement can be created
    const id2 = await t
      .withIdentity(as(adminUser))
      .mutation(api.fnfSettlement.calculateFnfSettlement, {
        workspaceId: ws,
        employeeId: otherEmp,
        leavingDate: "2026-12-31",
      });
    expect(id2).not.toBe(id);
  });

  test("3. Regular payroll & F&F reconciliation prevents double-payment", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, empUser, ws, emp } = await setupWorkspace(t);

    await t.run(async (ctx: MutationCtx) => {
      await ctx.db.insert("salaries", {
        workspaceId: ws,
        employeeId: emp,
        basicSalary: 15500,
        grossSalary: 31000,
        allowances: [{ name: "HRA", amount: 15500 }],
        deductions: [],
        effectiveDate: new Date("2020-01-10").getTime(),
        createdAt: Date.now(),
      });
    });

    // Employee resigns with LWD 2026-12-15; resignation approved (does not deactivate yet)
    const resId = await t
      .withIdentity(as(empUser))
      .mutation(api.resignation.submitResignation, {
        workspaceId: ws,
        proposedResignationDate: "2026-11-15",
        noticePeriodDays: 30,
      });
    await t
      .withIdentity(as(adminUser))
      .mutation(api.resignation.reviewResignationAdmin, {
        workspaceId: ws,
        resignationId: resId,
        status: "approved",
        approvedLastWorkingDay: "2026-12-15",
      });

    // Regular payroll runs for Dec 2026 -> prorated to 15/31 days = ₹15,000
    const decRunId = await t
      .withIdentity(as(adminUser))
      .mutation(api.payroll.createRun, {
        workspaceId: ws,
        periodMonth: "2026-12",
      });
    await t.run(async (ctx: MutationCtx) => {
      await ctx.db.patch(decRunId, { status: "processed" });
    });

    const decItems = await t.run(async (ctx: MutationCtx) =>
      ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", decRunId))
        .collect(),
    );
    const paidInRegular =
      decItems.find((i) => i.employeeId === emp)?.grossSalary ?? 0;
    expect(paidInRegular).toBe(15000);

    // F&F preview reconciles already-paid ₹15,000 -> exitMonthSalaryPayable = 0
    const fnfPreview = await t
      .withIdentity(as(adminUser))
      .query(api.fnfSettlement.previewFnfSettlement, {
        workspaceId: ws,
        employeeId: emp,
        leavingDate: "2026-12-15",
      });
    expect(fnfPreview.regularPayrollAlreadyPaidGross).toBe(15000);
    expect(fnfPreview.exitMonthSalaryPayable).toBe(0);
    expect(paidInRegular + fnfPreview.exitMonthSalaryPayable).toBe(
      fnfPreview.proratedGrossEntitlement,
    );
  });
});
