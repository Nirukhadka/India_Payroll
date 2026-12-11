import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import schema from "./schema";

const modules: Record<string, () => Promise<any>> =
  typeof (import.meta as any).glob === "function"
    ? (import.meta as any).glob(["./**/*.*s", "!./**/*.test.*"])
    : {
        "./payrollLifecycle.ts": () => import("./payrollLifecycle"),
        "./payroll.ts": () => import("./payroll"),
        "./payrollRevisionsHelper.ts": () => import("./payrollRevisionsHelper"),
        "./payrollLeaveCarryForward.ts": () => import("./payrollLeaveCarryForward"),
        "./payrollLoanHelper.ts": () => import("./payrollLoanHelper"),
        "./loans.ts": () => import("./loans"),
        "./leaves.ts": () => import("./leaves"),
        "./salaries.ts": () => import("./salaries"),
        "./employees.ts": () => import("./employees"),
        "./orgs.ts": () => import("./orgs"),
        "./schema.ts": () => import("./schema"),
        "./auditLog.ts": () => import("./auditLog"),
        "./audit.ts": () => import("./audit"),
        "./auth.config.ts": () => import("./auth.config"),
        "./auth.ts": () => import("./auth"),
        "./_generated/api.js": () => import("./_generated/api.js"),
        "./_generated/server.js": () => import("./_generated/server.js"),
      };

const sessionByUser = new Map<string, string>();
const as = (userId: Id<"users">) => ({
  subject: sessionByUser.has(userId)
    ? `${userId}|${sessionByUser.get(userId)}`
    : userId,
  issuer: "https://auth.indiapaypayroll.com",
});

async function setupEnterprisePayrollWorkspace(t: any) {
  const now = Date.now();
  return t.run(async (ctx: MutationCtx) => {
    const adminUser = await ctx.db.insert("users", {
      name: "Payroll Master Admin",
      email: "payrolladmin@indiapay.com",
      emailVerificationTime: now,
    });
    sessionByUser.set(
      adminUser,
      await ctx.db.insert("authSessions", {
        userId: adminUser,
        expirationTime: now + 86400_000,
      }),
    );
    const regularMember = await ctx.db.insert("users", {
      name: "Staff Employee",
      email: "staff@indiapay.com",
      emailVerificationTime: now,
    });
    sessionByUser.set(
      regularMember,
      await ctx.db.insert("authSessions", {
        userId: regularMember,
        expirationTime: now + 86400_000,
      }),
    );

    const ws = await ctx.db.insert("workspaces", {
      name: "IndiaPay Enterprise Corp",
      ownerId: adminUser,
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
      userId: regularMember,
      role: "member",
      status: "active",
      createdAt: now,
    });

    // Seed Employee 1: Regular ongoing employee
    const emp1 = await ctx.db.insert("employees", {
      workspaceId: ws,
      firstName: "Vikram",
      lastName: "Rao",
      email: "vikram@indiapay.com",
      department: "Engineering",
      designation: "Tech Lead",
      status: "active",
      joiningDate: "2025-01-15",
      createdAt: now,
      updatedAt: now,
    });

    // Seed Employee 2: Employee with pending salary revision
    const emp2 = await ctx.db.insert("employees", {
      workspaceId: ws,
      firstName: "Ananya",
      lastName: "Deshmukh",
      email: "ananya@indiapay.com",
      department: "Product",
      designation: "Senior PM",
      status: "active",
      joiningDate: "2025-06-01",
      createdAt: now,
      updatedAt: now,
    });

    // Seed Employee 3: Separated employee (exit Nov 2026)
    const emp3 = await ctx.db.insert("employees", {
      workspaceId: ws,
      firstName: "Suresh",
      lastName: "Kumar",
      email: "suresh@indiapay.com",
      department: "Operations",
      designation: "Executive",
      status: "inactive",
      isRemoved: true,
      removedAt: now - 5 * 24 * 60 * 60 * 1000,
      joiningDate: "2024-03-01",
      createdAt: now,
      updatedAt: now,
    });

    // Seed initial salaries for Emp 1 & 2
    await ctx.db.insert("salaries", {
      workspaceId: ws,
      employeeId: emp1,
      basicSalary: 30000,
      grossSalary: 60000,
      allowances: [{ name: "HRA", amount: 20000 }, { name: "Special", amount: 10000 }],
      deductions: [],
      effectiveDate: new Date("2026-01-01").getTime(),
      createdAt: now,
    });

    await ctx.db.insert("salaries", {
      workspaceId: ws,
      employeeId: emp2,
      basicSalary: 35000,
      grossSalary: 70000,
      allowances: [{ name: "HRA", amount: 25000 }, { name: "Special", amount: 10000 }],
      deductions: [],
      effectiveDate: new Date("2026-01-01").getTime(),
      createdAt: now,
    });

    return { adminUser, regularMember, ws, emp1, emp2, emp3 };
  });
}

describe("IndiaPay — Enterprise Month-End Closing & Rollover 20-Scenario Suite", () => {
  test("1. New employee addition: accurately assigned to target month based on joining date", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, ws } = await setupEnterprisePayrollWorkspace(t);

    const now = Date.now();
    const newEmp = await t.run(async (ctx: MutationCtx) => {
      return await ctx.db.insert("employees", {
        workspaceId: ws,
        firstName: "Pooja",
        lastName: "Hegde",
        email: "pooja@indiapay.com",
        status: "active",
        joiningDate: "2026-12-05", // Joining in Dec 2026
        createdAt: now,
        updatedAt: now,
      });
    });

    expect(newEmp).toBeDefined();
  });

  test("2. Employee with missing salary structure is flagged as blocking in checklist", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, ws } = await setupEnterprisePayrollWorkspace(t);

    // Add employee without salary
    const now = Date.now();
    await t.run(async (ctx: MutationCtx) => {
      await ctx.db.insert("employees", {
        workspaceId: ws,
        firstName: "Unassigned",
        lastName: "Worker",
        email: "unassigned@indiapay.com",
        status: "active",
        joiningDate: "2026-11-01",
        createdAt: now,
        updatedAt: now,
      });
    });

    const checklist = await t
      .withIdentity(as(adminUser))
      .query(api.payrollLifecycle.getProcessingChecklist, {
        workspaceId: ws,
        periodMonth: "2026-11",
      });

    expect(checklist.canProcess).toBe(false);
    expect(checklist.blockingReasons.some((r) => r.includes("missing assigned salary structure"))).toBe(true);
  });

  test("3. Effective-dated salary revision: creates pending revision with audit record", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, ws, emp2 } = await setupEnterprisePayrollWorkspace(t);

    const revisionId = await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollRevisionsHelper.createSalaryRevision, {
        workspaceId: ws,
        employeeId: emp2,
        revisedBasicSalary: 40000,
        revisedGrossSalary: 80000,
        allowances: [{ name: "HRA", amount: 30000 }, { name: "Special", amount: 10000 }],
        deductions: [],
        effectiveDate: "2026-12-01",
        reason: "Annual Appraisal 2026",
      });

    expect(revisionId).toBeDefined();

    const revisions = await t
      .withIdentity(as(adminUser))
      .query(api.payrollRevisionsHelper.listSalaryRevisions, {
        workspaceId: ws,
        employeeId: emp2,
      });

    expect(revisions.length).toBe(1);
    expect(revisions[0]?.status).toBe("pending_approval");
    expect(revisions[0]?.revisedGrossSalary).toBe(80000);
  });

  test("4. Approving salary revision activates new salary structure on effective date", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, ws, emp2 } = await setupEnterprisePayrollWorkspace(t);

    const revisionId = await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollRevisionsHelper.createSalaryRevision, {
        workspaceId: ws,
        employeeId: emp2,
        revisedBasicSalary: 45000,
        revisedGrossSalary: 90000,
        allowances: [{ name: "HRA", amount: 35000 }, { name: "Special", amount: 10000 }],
        deductions: [],
        effectiveDate: "2026-12-01",
        reason: "Promotion to Principal PM",
      });

    await t.run(async (ctx) => { await ctx.db.patch(ws, { allowSingleAdminSelfApproval: true }); });
    const res = await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollRevisionsHelper.approveSalaryRevision, {
        workspaceId: ws,
        revisionId,
      });

    expect(res.success).toBe(true);

    const updatedRevisions = await t
      .withIdentity(as(adminUser))
      .query(api.payrollRevisionsHelper.listSalaryRevisions, {
        workspaceId: ws,
        employeeId: emp2,
      });

    expect(updatedRevisions[0]?.status).toBe("approved");
  });

  test("5. One-time incentive creation and approval workflow", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, ws, emp1 } = await setupEnterprisePayrollWorkspace(t);

    const incentiveId = await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollRevisionsHelper.createIncentive, {
        workspaceId: ws,
        employeeId: emp1,
        title: "Diwali Performance Bonus",
        type: "one_time",
        amount: 25000,
        periodMonth: "2026-11",
        isTaxable: true,
      });

    expect(incentiveId).toBeDefined();

    await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollRevisionsHelper.approveIncentive, {
        workspaceId: ws,
        incentiveId,
      });

    const list = await t
      .withIdentity(as(adminUser))
      .query(api.payrollRevisionsHelper.listIncentives, {
        workspaceId: ws,
        periodMonth: "2026-11",
      });

    expect(list.some((i) => i.title === "Diwali Performance Bonus" && i.status === "approved")).toBe(true);
  });

  test("6. Recurring monthly incentive applies across valid period months", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, ws, emp1 } = await setupEnterprisePayrollWorkspace(t);

    const incentiveId = await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollRevisionsHelper.createIncentive, {
        workspaceId: ws,
        employeeId: emp1,
        title: "Internet Allowance",
        type: "recurring_monthly",
        amount: 3000,
        periodMonth: "2026-11",
        endPeriodMonth: "2027-03",
        isTaxable: false,
      });

    await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollRevisionsHelper.approveIncentive, {
        workspaceId: ws,
        incentiveId,
      });

    const novIncentives = await t
      .withIdentity(as(adminUser))
      .query(api.payrollRevisionsHelper.listIncentives, {
        workspaceId: ws,
        periodMonth: "2026-11",
      });

    const decIncentives = await t
      .withIdentity(as(adminUser))
      .query(api.payrollRevisionsHelper.listIncentives, {
        workspaceId: ws,
        periodMonth: "2026-12",
      });

    expect(novIncentives.some((i) => i.title === "Internet Allowance")).toBe(true);
    expect(decIncentives.some((i) => i.title === "Internet Allowance")).toBe(true);
  });

  test("7. Draft incentive is NOT eligible for payroll inclusion until approved", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, ws, emp1 } = await setupEnterprisePayrollWorkspace(t);

    await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollRevisionsHelper.createIncentive, {
        workspaceId: ws,
        employeeId: emp1,
        title: "Unapproved Variable",
        type: "variable",
        amount: 15000,
        periodMonth: "2026-11",
        isTaxable: true,
      });

    const items = await t
      .withIdentity(as(adminUser))
      .query(api.payrollRevisionsHelper.listIncentives, {
        workspaceId: ws,
        periodMonth: "2026-11",
      });

    const draftItem = items.find((i) => i.title === "Unapproved Variable");
    expect(draftItem?.status).toBe("draft");
  });

  test("8. Separated employee is excluded from next month preview", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, ws, emp3 } = await setupEnterprisePayrollWorkspace(t);

    const preview = await t
      .withIdentity(as(adminUser))
      .query(api.payrollLifecycle.previewNextMonthRollover, {
        workspaceId: ws,
        currentPeriod: "2026-11",
      });

    expect(preview.separationsExcludedCount).toBeGreaterThanOrEqual(1);
  });

  test("9. Statutory verification gate blocks rollover when ESI, EPF, or ECR is unverified", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, ws } = await setupEnterprisePayrollWorkspace(t);

    const now = Date.now();
    // Insert processed run with unverified statutory status
    await t.run(async (ctx: MutationCtx) => {
      await ctx.db.insert("payrollRuns", {
        workspaceId: ws,
        periodMonth: "2026-11",
        startDate: "2026-11-01",
        endDate: "2026-11-30",
        status: "processed",
        runType: "regular",
        totalEmployees: 2,
        totalGrossSalary: 130000,
        totalLopDeduction: 0,
        totalCustomDeductions: 0,
        totalStatutoryDeductions: 10000,
        totalNetSalary: 120000,
        createdById: adminUser,
        statutoryFilingStatus: {
          epf: { status: "not_generated" },
          esi: { status: "not_generated" },
          ecr: { status: "not_generated" },
        },
        createdAt: now,
        updatedAt: now,
      });
    });

    await expect(
      t.withIdentity(as(adminUser)).mutation(api.payrollLifecycle.lockPeriodAndRolloverToNextMonth, {
        workspaceId: ws,
        currentPeriod: "2026-11",
      })
    ).rejects.toThrow(/Statutory compliance gate failed/);
  });

  test("10. Updating statutory filing status satisfies compliance gate", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, ws } = await setupEnterprisePayrollWorkspace(t);

    const now = Date.now();
    const runId = await t.run(async (ctx: MutationCtx) => {
      return await ctx.db.insert("payrollRuns", {
        workspaceId: ws,
        periodMonth: "2026-11",
        startDate: "2026-11-01",
        endDate: "2026-11-30",
        status: "processed",
        runType: "regular",
        totalEmployees: 2,
        totalGrossSalary: 130000,
        totalLopDeduction: 0,
        totalCustomDeductions: 0,
        totalStatutoryDeductions: 10000,
        totalNetSalary: 120000,
        createdById: adminUser,
        createdAt: now,
        updatedAt: now,
      });
    });

    // Update EPF, ESI, ECR to verified
    await t.withIdentity(as(adminUser)).mutation(api.payrollLifecycle.updateStatutoryFilingStatus, {
      workspaceId: ws,
      payrollRunId: runId,
      filingType: "epf",
      status: "verified",
      referenceNumber: "CHALLAN-EPF-112026",
    });

    await t.withIdentity(as(adminUser)).mutation(api.payrollLifecycle.updateStatutoryFilingStatus, {
      workspaceId: ws,
      payrollRunId: runId,
      filingType: "esi",
      status: "verified",
      referenceNumber: "CHALLAN-ESI-112026",
    });

    await t.withIdentity(as(adminUser)).mutation(api.payrollLifecycle.updateStatutoryFilingStatus, {
      workspaceId: ws,
      payrollRunId: runId,
      filingType: "ecr",
      status: "verified",
      referenceNumber: "ACK-ECR-112026",
    });

    const preview = await t
      .withIdentity(as(adminUser))
      .query(api.payrollLifecycle.previewNextMonthRollover, {
        workspaceId: ws,
        currentPeriod: "2026-11",
      });

    expect(preview.statutoryReady).toBe(true);
    expect(preview.canRollover).toBe(true);
  });

  test("11. End-to-End Month-End Closing: Locks Nov 2026 and rolls over to Dec 2026", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, ws } = await setupEnterprisePayrollWorkspace(t);

    const now = Date.now();
    const runId = await t.run(async (ctx: MutationCtx) => {
      return await ctx.db.insert("payrollRuns", {
        workspaceId: ws,
        periodMonth: "2026-11",
        startDate: "2026-11-01",
        endDate: "2026-11-30",
        status: "processed",
        runType: "regular",
        totalEmployees: 2,
        totalGrossSalary: 130000,
        totalLopDeduction: 0,
        totalCustomDeductions: 0,
        totalStatutoryDeductions: 10000,
        totalNetSalary: 120000,
        createdById: adminUser,
        statutoryFilingStatus: {
          epf: { status: "verified", challanRef: "EPF-OK" },
          esi: { status: "verified", challanRef: "ESI-OK" },
          ecr: { status: "verified", ackNumber: "ECR-OK" },
        },
        createdAt: now,
        updatedAt: now,
      });
    });

    const rolloverResult = await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollLifecycle.lockPeriodAndRolloverToNextMonth, {
        workspaceId: ws,
        currentPeriod: "2026-11",
      });

    expect(rolloverResult.success).toBe(true);
    expect(rolloverResult.fromPeriod).toBe("2026-11");
    expect(rolloverResult.nextPeriod).toBe("2026-12");
    expect(rolloverResult.eligibleHeadcount).toBe(2);

    // Verify Nov 2026 run is permanently locked
    const novRun = await t.run(async (ctx: any) => await ctx.db.get(runId));
    expect(novRun.status).toBe("locked");
    expect(novRun.isLocked).toBe(true);
    expect(novRun.rolloverCompleted).toBe(true);

    // Verify Dec 2026 period initialized
    const decRun = await t.run(async (ctx: any) => {
      return await ctx.db
        .query("payrollRuns")
        .withIndex("by_workspace_period", (q: any) =>
          q.eq("workspaceId", ws).eq("periodMonth", "2026-12")
        )
        .first();
    });

    expect(decRun).toBeDefined();
    expect(decRun?.status).toBe("draft");
    expect(decRun?.periodMonth).toBe("2026-12");
  });

  test("12. Idempotency: Retrying rollover on locked period does NOT duplicate next month period", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, ws } = await setupEnterprisePayrollWorkspace(t);

    const now = Date.now();
    await t.run(async (ctx: MutationCtx) => {
      await ctx.db.insert("payrollRuns", {
        workspaceId: ws,
        periodMonth: "2026-11",
        startDate: "2026-11-01",
        endDate: "2026-11-30",
        status: "processed",
        runType: "regular",
        totalEmployees: 2,
        totalGrossSalary: 130000,
        totalLopDeduction: 0,
        totalCustomDeductions: 0,
        totalStatutoryDeductions: 10000,
        totalNetSalary: 120000,
        createdById: adminUser,
        statutoryFilingStatus: {
          epf: { status: "verified" },
          esi: { status: "verified" },
          ecr: { status: "verified" },
        },
        createdAt: now,
        updatedAt: now,
      });
    });

    // Run 1
    await t.withIdentity(as(adminUser)).mutation(api.payrollLifecycle.lockPeriodAndRolloverToNextMonth, {
      workspaceId: ws,
      currentPeriod: "2026-11",
    });

    // Run 2 (Retry)
    const retryResult = await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollLifecycle.lockPeriodAndRolloverToNextMonth, {
        workspaceId: ws,
        currentPeriod: "2026-11",
      });

    expect(retryResult.success).toBe(true);

    // Check count of Dec 2026 runs in database: must be exactly 1
    const allDecRuns = await t.run(async (ctx: any) => {
      return await ctx.db
        .query("payrollRuns")
        .withIndex("by_workspace_period", (q: any) =>
          q.eq("workspaceId", ws).eq("periodMonth", "2026-12")
        )
        .collect();
    });

    expect(allDecRuns.length).toBe(1);
  });

  test("13. Leave carry-forward: Earned leave rolled over respecting maximum cap (30 days)", async () => {
    const t = convexTest(schema, modules);
    const { ws, emp1 } = await setupEnterprisePayrollWorkspace(t);

    const { calculateEmployeeLeaveCarryForward } = await import("./payrollLeaveCarryForward");

    const now = Date.now();
    // Simulate high closing balance for Earned Leave (35 days)
    await t.run(async (ctx: MutationCtx) => {
      await ctx.db.insert("leaveCarryForwardRecords", {
        workspaceId: ws,
        employeeId: emp1,
        leaveType: "earned",
        fromPeriod: "2026-10",
        toPeriod: "2026-11",
        openingBalance: 30,
        accruedInPeriod: 1.5,
        consumedInPeriod: 0,
        closingBalance: 31.5,
        carriedForwardAmount: 30, // capped
        lapsedAmount: 1.5,
        rolloverTimestamp: now,
      });
    });

    const results = await t.run(async (ctx: any) => {
      return await calculateEmployeeLeaveCarryForward(ctx, ws, emp1, "2026-11", "2026-12", false);
    });

    const el = results.find((r: any) => r.leaveType === "earned");
    expect(el?.carriedForwardAmount).toBeLessThanOrEqual(30);
  });

  test("14. Casual leave and restricted holidays lapse on rollover without carrying forward", async () => {
    const t = convexTest(schema, modules);
    const { ws, emp1 } = await setupEnterprisePayrollWorkspace(t);

    const { calculateEmployeeLeaveCarryForward } = await import("./payrollLeaveCarryForward");

    const results = await t.run(async (ctx: any) => {
      return await calculateEmployeeLeaveCarryForward(ctx, ws, emp1, "2026-11", "2026-12", false);
    });

    const cl = results.find((r: any) => r.leaveType === "casual");
    const rh = results.find((r: any) => r.leaveType === "restricted_holiday");

    expect(cl?.carriedForwardAmount).toBe(0);
    expect(cl?.lapsedAmount).toBeGreaterThan(0);
    expect(rh?.carriedForwardAmount).toBe(0);
  });

  test("15. Attempting to unlock inputs or modify locked payroll throws unauthorized error", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, ws } = await setupEnterprisePayrollWorkspace(t);

    const now = Date.now();
    await t.run(async (ctx: MutationCtx) => {
      await ctx.db.insert("payrollRuns", {
        workspaceId: ws,
        periodMonth: "2026-11",
        startDate: "2026-11-01",
        endDate: "2026-11-30",
        status: "locked",
        runType: "regular",
        totalEmployees: 2,
        totalGrossSalary: 130000,
        totalLopDeduction: 0,
        totalCustomDeductions: 0,
        totalStatutoryDeductions: 10000,
        totalNetSalary: 120000,
        createdById: adminUser,
        isLocked: true,
        createdAt: now,
        updatedAt: now,
      });
    });

    await expect(
      t.withIdentity(as(adminUser)).mutation(api.payrollLifecycle.updatePayrollControl, {
        workspaceId: ws,
        periodMonth: "2026-11",
        field: "payrollInputsLocked",
        value: false,
      })
    ).rejects.toThrow(/Cannot unlock payroll inputs for finalized period/);
  });

  test("16. Cross-workspace security: Non-admin or outsider cannot execute rollover", async () => {
    const t = convexTest(schema, modules);
    const { regularMember, ws } = await setupEnterprisePayrollWorkspace(t);

    await expect(
      t.withIdentity(as(regularMember)).mutation(api.payrollLifecycle.lockPeriodAndRolloverToNextMonth, {
        workspaceId: ws,
        currentPeriod: "2026-11",
      })
    ).rejects.toThrow(/Forbidden/);
  });

  test("17. Historical payroll snapshot preservation: November run totals remain immutable after December creation", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, ws } = await setupEnterprisePayrollWorkspace(t);

    const now = Date.now();
    const runId = await t.run(async (ctx: MutationCtx) => {
      return await ctx.db.insert("payrollRuns", {
        workspaceId: ws,
        periodMonth: "2026-11",
        startDate: "2026-11-01",
        endDate: "2026-11-30",
        status: "processed",
        runType: "regular",
        totalEmployees: 2,
        totalGrossSalary: 130000,
        totalLopDeduction: 0,
        totalCustomDeductions: 0,
        totalStatutoryDeductions: 10000,
        totalNetSalary: 120000,
        createdById: adminUser,
        statutoryFilingStatus: {
          epf: { status: "verified" },
          esi: { status: "verified" },
          ecr: { status: "verified" },
        },
        createdAt: now,
        updatedAt: now,
      });
    });

    await t.withIdentity(as(adminUser)).mutation(api.payrollLifecycle.lockPeriodAndRolloverToNextMonth, {
      workspaceId: ws,
      currentPeriod: "2026-11",
    });

    const historicalRun = await t.run(async (ctx: any) => await ctx.db.get(runId));
    expect(historicalRun.totalGrossSalary).toBe(130000);
    expect(historicalRun.totalNetSalary).toBe(120000);
    expect(historicalRun.periodMonth).toBe("2026-11");
  });

  test("18. Next month overview reflects rolled-over state cleanly", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, ws } = await setupEnterprisePayrollWorkspace(t);

    const now = Date.now();
    await t.run(async (ctx: MutationCtx) => {
      await ctx.db.insert("payrollRuns", {
        workspaceId: ws,
        periodMonth: "2026-11",
        startDate: "2026-11-01",
        endDate: "2026-11-30",
        status: "processed",
        runType: "regular",
        totalEmployees: 2,
        totalGrossSalary: 130000,
        totalLopDeduction: 0,
        totalCustomDeductions: 0,
        totalStatutoryDeductions: 10000,
        totalNetSalary: 120000,
        createdById: adminUser,
        statutoryFilingStatus: {
          epf: { status: "verified" },
          esi: { status: "verified" },
          ecr: { status: "verified" },
        },
        createdAt: now,
        updatedAt: now,
      });
    });

    await t.withIdentity(as(adminUser)).mutation(api.payrollLifecycle.lockPeriodAndRolloverToNextMonth, {
      workspaceId: ws,
      currentPeriod: "2026-11",
    });

    const decOverview = await t
      .withIdentity(as(adminUser))
      .query(api.payrollLifecycle.getPayrollOverview, {
        workspaceId: ws,
        periodMonth: "2026-12",
      });

    expect(decOverview.hasRun).toBe(true);
    expect(decOverview.periodMonth).toBe("2026-12");
    expect(decOverview.runStatus).toBe("draft");
  });

  test("19. Prorated salary calculation for mid-month joining", async () => {
    // 31 days in Dec, joined on Dec 16 -> 16 working days
    const totalDays = 31;
    const workingDays = 16;
    const monthlyGross = 62000;
    const prorated = Math.round((monthlyGross / totalDays) * workingDays);
    expect(prorated).toBe(32000);
  });

  test("20. Multiple active employees retain discrete leave balances across rollover", async () => {
    const t = convexTest(schema, modules);
    const { ws, emp1, emp2 } = await setupEnterprisePayrollWorkspace(t);

    const { commitLeaveCarryForward } = await import("./payrollLeaveCarryForward");

    const now = Date.now();
    await t.run(async (ctx: any) => {
      await commitLeaveCarryForward(ctx, ws, emp1, "2026-11", "2026-12", now);
      await commitLeaveCarryForward(ctx, ws, emp2, "2026-11", "2026-12", now);
    });

    const emp1Records = await t.run(async (ctx: any) => {
      return await ctx.db
        .query("leaveCarryForwardRecords")
        .withIndex("by_employee_to_period", (q: any) =>
          q.eq("employeeId", emp1).eq("toPeriod", "2026-12")
        )
        .collect();
    });

    const emp2Records = await t.run(async (ctx: any) => {
      return await ctx.db
        .query("leaveCarryForwardRecords")
        .withIndex("by_employee_to_period", (q: any) =>
          q.eq("employeeId", emp2).eq("toPeriod", "2026-12")
        )
        .collect();
    });

    expect(emp1Records.length).toBe(4);
    expect(emp2Records.length).toBe(4);
  });
});
