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
        "./payrollLifecycle.ts": () => import("./payrollLifecycle"),
        "./payroll.ts": () => import("./payroll"),
        "./payrollRevisionsHelper.ts": () => import("./payrollRevisionsHelper"),
        "./payrollLeaveCarryForward.ts": () =>
          import("./payrollLeaveCarryForward"),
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

type TestHarness = ReturnType<typeof convexTest>;

async function setupSyntheticWorkspace(t: TestHarness) {
  const now = Date.now();
  return t.run(async (ctx: MutationCtx) => {
    const adminUser = await ctx.db.insert("users", {
      name: "Synthetic Payroll Admin",
      email: "synth-admin@indiapay.test",
      emailVerificationTime: now,
    });
    sessionByUser.set(
      adminUser,
      await ctx.db.insert("authSessions", {
        userId: adminUser,
        expirationTime: now + 86400_000,
      }),
    );
    const empAUser = await ctx.db.insert("users", {
      name: "Aarav Revision",
      email: "aarav@indiapay.test",
      emailVerificationTime: now,
    });
    const empCUser = await ctx.db.insert("users", {
      name: "Charan NewJoiner",
      email: "charan@indiapay.test",
      emailVerificationTime: now,
    });
    const ws = await ctx.db.insert("workspaces", {
      name: "Synthetic Rollover Test Corp",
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
      userId: empAUser,
      role: "member",
      status: "active",
      createdAt: now,
    });
    await ctx.db.insert("members", {
      workspaceId: ws,
      userId: empCUser,
      role: "member",
      status: "active",
      createdAt: now,
    });

    // Emp A: Active in Nov & Dec, Nov salary ₹30,000, revised to ₹35,000 effective 2026-12-01
    const empA = await ctx.db.insert("employees", {
      workspaceId: ws,
      userId: empAUser,
      firstName: "Aarav",
      lastName: "Revision",
      email: "aarav@indiapay.test",
      department: "Engineering",
      designation: "Engineer",
      joiningDate: "2026-01-15",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
    await ctx.db.insert("salaries", {
      workspaceId: ws,
      employeeId: empA,
      basicSalary: 15000,
      grossSalary: 30000,
      allowances: [
        { name: "HRA", amount: 6000 },
        { name: "Special Allowance", amount: 9000 },
      ],
      deductions: [],
      effectiveDate: new Date("2026-01-15").getTime(),
      createdAt: now,
    });

    // Emp B: Separated before Dec eligibility (removed on 2026-11-25)
    const empB = await ctx.db.insert("employees", {
      workspaceId: ws,
      firstName: "Bhavna",
      lastName: "Separated",
      email: "bhavna@indiapay.test",
      department: "Operations",
      designation: "Analyst",
      joiningDate: "2026-02-01",
      status: "inactive",
      isRemoved: true,
      removedAt: new Date("2026-11-25").getTime(),
      createdAt: now,
      updatedAt: now,
    });

    // Emp C: Joining in December (2026-12-05)
    const empC = await ctx.db.insert("employees", {
      workspaceId: ws,
      userId: empCUser,
      firstName: "Charan",
      lastName: "NewJoiner",
      email: "charan@indiapay.test",
      department: "Product",
      designation: "PM",
      joiningDate: "2026-12-05",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
    await ctx.db.insert("salaries", {
      workspaceId: ws,
      employeeId: empC,
      basicSalary: 20000,
      grossSalary: 40000,
      allowances: [
        { name: "HRA", amount: 8000 },
        { name: "Special Allowance", amount: 12000 },
      ],
      deductions: [],
      effectiveDate: new Date("2026-12-05").getTime(),
      createdAt: now,
    });

    return { adminUser, empAUser, empCUser, ws, empA, empB, empC };
  });
}

describe("IndiaPay — Month-End Payroll Rollover Business Acceptance (Nov -> Dec 2026)", () => {
  test("Tests 1-4 & 6-8: Full Nov->Dec rollover, revisions, additions, exclusions, locking, and reconciliation", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, empAUser, empCUser, ws, empA, empC } =
      await setupSyntheticWorkspace(t);

    // 1. Create & Process November 2026 payroll run (Emp A @ ₹30,000; Emp C joins Dec so excluded)
    const novRunId = await t
      .withIdentity(as(adminUser))
      .mutation(api.payroll.createRun, {
        workspaceId: ws,
        periodMonth: "2026-11",
      });

    await t.run(async (ctx: MutationCtx) => {
      await ctx.db.patch(novRunId, { status: "processed" });
    });

    const novItemsBefore = await t.run(async (ctx: MutationCtx) => {
      return await ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", novRunId))
        .collect();
    });
    const novEmpA = novItemsBefore.find((i) => i.employeeId === empA);
    const novEmpC = novItemsBefore.find((i) => i.employeeId === empC);
    expect(novEmpA?.grossSalary).toBe(30000);
    expect(novEmpC).toBeUndefined(); // Dec joiner strictly excluded from Nov payroll

    // P0: Emp A can retrieve November payslip while status is "processed"
    const myPayslipsBeforeLock = await t
      .withIdentity(as(empAUser))
      .query(api.payroll.getMyPayslips, { workspaceId: ws });
    expect(myPayslipsBeforeLock.length).toBe(1);
    expect(myPayslipsBeforeLock[0]?.periodMonth).toBe("2026-11");
    expect(myPayslipsBeforeLock[0]?.grossSalary).toBe(30000);

    const payslipBeforeLock = await t
      .withIdentity(as(empAUser))
      .query(api.payroll.getPayslip, {
        workspaceId: ws,
        payrollRunId: novRunId,
        employeeId: empA,
      });
    expect(payslipBeforeLock?.grossSalary).toBe(30000);
    expect(payslipBeforeLock?.netSalary).toBe(novEmpA?.netSalary);

    // 2. Schedule Salary Revision for Emp A: ₹30,000 -> ₹35,000 effective 2026-12-01
    const revId = await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollRevisionsHelper.createSalaryRevision, {
        workspaceId: ws,
        employeeId: empA,
        revisedBasicSalary: 17500,
        revisedGrossSalary: 35000,
        allowances: [
          { name: "HRA", amount: 7000 },
          { name: "Special Allowance", amount: 10500 },
        ],
        deductions: [],
        effectiveDate: "2026-12-01",
        reason: "Annual appraisal effective Dec 1",
      });
    await t.run(async (ctx) => { await ctx.db.patch(ws, { allowSingleAdminSelfApproval: true }); });
    await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollRevisionsHelper.approveSalaryRevision, {
        workspaceId: ws,
        revisionId: revId,
      });

    // 3. Add Approved Incentive for Emp A effective 2026-12
    const incId = await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollRevisionsHelper.createIncentive, {
        workspaceId: ws,
        employeeId: empA,
        title: "December Performance Bonus",
        type: "one_time",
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

    // Also add a pending incentive and a rejected incentive in 2026-12 (both must be excluded)
    await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollRevisionsHelper.createIncentive, {
        workspaceId: ws,
        employeeId: empA,
        title: "Pending Bonus (Excluded)",
        type: "one_time",
        amount: 9000,
        periodMonth: "2026-12",
        isTaxable: true,
      });
    await t.run(async (ctx: MutationCtx) => {
      await ctx.db.insert("incentivesAndVariablePay", {
        workspaceId: ws,
        employeeId: empA,
        title: "Cancelled Bonus (Excluded)",
        type: "one_time",
        amount: 7500,
        periodMonth: "2026-12",
        isTaxable: true,
        status: "cancelled",
        createdAt: Date.now(),
      });
    });

    // 4. Verify Statutory Compliance Gate distinguishes status and blocks unverified rollover
    await expect(
      t
        .withIdentity(as(adminUser))
        .mutation(api.payrollLifecycle.lockPeriodAndRolloverToNextMonth, {
          workspaceId: ws,
          currentPeriod: "2026-11",
        }),
    ).rejects.toThrow(/Statutory compliance gate failed/);

    // Verify EPF, ESI, ECR as "verified" (not fabricating "filed" or "paid" without ref)
    for (const ft of ["epf", "esi", "ecr"] as const) {
      await t
        .withIdentity(as(adminUser))
        .mutation(api.payrollLifecycle.updateStatutoryFilingStatus, {
          workspaceId: ws,
          payrollRunId: novRunId,
          filingType: ft,
          status: "verified",
          referenceNumber: `VER-${ft.toUpperCase()}-202611`,
        });
    }

    // 5. Preview Next Month Rollover
    const preview = await t
      .withIdentity(as(adminUser))
      .query(api.payrollLifecycle.previewNextMonthRollover, {
        workspaceId: ws,
        currentPeriod: "2026-11",
      });
    expect(preview.nextMonthAdditionsCount).toBe(1); // Emp C
    expect(preview.separationsExcludedCount).toBe(1); // Emp B
    expect(preview.salaryRevisionsCount).toBe(1); // Emp A
    expect(preview.totalIncentivesAmount).toBe(5000);
    expect(preview.canRollover).toBe(true);

    // 6. Lock Nov 2026 and Rollover to Dec 2026
    const rollover = await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollLifecycle.lockPeriodAndRolloverToNextMonth, {
        workspaceId: ws,
        currentPeriod: "2026-11",
      });
    expect(rollover.success).toBe(true);
    expect(rollover.eligibleHeadcount).toBe(2); // Emp A + Emp C (Emp B excluded)

    // Repeat rollover -> idempotent (no duplicate Dec run)
    const retry = await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollLifecycle.lockPeriodAndRolloverToNextMonth, {
        workspaceId: ws,
        currentPeriod: "2026-11",
      });
    expect(retry.alreadyRolledOver).toBe(true);

    // Attempting to unlock Nov inputs throws error
    await expect(
      t
        .withIdentity(as(adminUser))
        .mutation(api.payrollLifecycle.updatePayrollControl, {
          workspaceId: ws,
          periodMonth: "2026-11",
          field: "payrollInputsLocked",
          value: false,
        }),
    ).rejects.toThrow(/Cannot unlock payroll inputs/);

    // P0: Emp A can STILL retrieve November payslip after lockPeriodAndRolloverToNextMonth (status: "locked")
    const myPayslipsAfterLock = await t
      .withIdentity(as(empAUser))
      .query(api.payroll.getMyPayslips, { workspaceId: ws });
    expect(myPayslipsAfterLock.length).toBe(1);
    expect(myPayslipsAfterLock[0]?.periodMonth).toBe("2026-11");
    expect(myPayslipsAfterLock[0]?.grossSalary).toBe(30000);
    expect(myPayslipsAfterLock[0]?.netSalary).toBe(novEmpA?.netSalary);

    const payslipAfterLock = await t
      .withIdentity(as(empAUser))
      .query(api.payroll.getPayslip, {
        workspaceId: ws,
        payrollRunId: novRunId,
        employeeId: empA,
      });
    expect(payslipAfterLock?.grossSalary).toBe(30000);
    expect(payslipAfterLock?.netSalary).toBe(novEmpA?.netSalary);
    expect(payslipAfterLock?.totalStatutoryDeductions).toBe(
      novEmpA?.totalStatutoryDeductions,
    );

    // P0: Another employee (Emp C) cannot access Emp A's payslip
    await expect(
      t.withIdentity(as(empCUser)).query(api.payroll.getPayslip, {
        workspaceId: ws,
        payrollRunId: novRunId,
        employeeId: empA,
      }),
    ).rejects.toThrow();

    // 7. Calculate December 2026 Preview & Verify Nov Immutability
    const decPreview = await t
      .withIdentity(as(adminUser))
      .query(api.payroll.calculatePreview, {
        workspaceId: ws,
        periodMonth: "2026-12",
      });

    const decEmpA = decPreview.items.find((i) => i.employeeId === empA);
    const decEmpC = decPreview.items.find((i) => i.employeeId === empC);
    expect(decEmpA?.grossSalary).toBe(40000); // ₹35,000 revised salary + ₹5,000 approved incentive (draft/cancelled excluded)
    expect(decEmpC).toBeDefined(); // Dec joiner included with mid-month proration (27/31 days)
    expect(decEmpC?.grossSalary).toBe(Math.round((40000 * 27) / 31));

    // Check historical Nov item remained ₹30,000
    const novItemsAfter = await t.run(async (ctx: MutationCtx) => {
      return await ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", novRunId))
        .collect();
    });
    const novEmpAAfter = novItemsAfter.find((i) => i.employeeId === empA);
    expect(novEmpAAfter?.grossSalary).toBe(30000);

    console.log(
      "RECONCILIATION_EVIDENCE:",
      JSON.stringify({
        novEmpA: {
          gross: novEmpAAfter?.grossSalary,
          pf: novEmpAAfter?.pfEmployee,
          pt: novEmpAAfter?.pt,
          net: novEmpAAfter?.netSalary,
        },
        decEmpA: {
          gross: decEmpA?.grossSalary,
          pf: decEmpA?.pfEmployee,
          pt: decEmpA?.pt,
          net: decEmpA?.netSalary,
        },
        decEmpC: { gross: decEmpC?.grossSalary, net: decEmpC?.netSalary },
        previewIncentivesTotal: preview.totalIncentivesAmount,
      }),
    );
  });

  test("Test 5: Leave carry-forward caps, casual/RH lapse, pending leaves, approved deductions, and duplicate prevention", async () => {
    const t = convexTest(schema, modules);
    const { ws, empA } = await setupSyntheticWorkspace(t);
    const { calculateEmployeeLeaveCarryForward, commitLeaveCarryForward } =
      await import("./payrollLeaveCarryForward");

    const now = Date.now();
    await t.run(async (ctx: MutationCtx) => {
      // Seed prior Oct->Nov carry-forward with Earned=29.5 (below 30 cap -> +1.5 = 31 -> capped at 30)
      await ctx.db.insert("leaveCarryForwardRecords", {
        workspaceId: ws,
        employeeId: empA,
        fromPeriod: "2026-10",
        toPeriod: "2026-11",
        leaveType: "earned",
        openingBalance: 28,
        accruedInPeriod: 1.5,
        consumedInPeriod: 0,
        closingBalance: 29.5,
        carriedForwardAmount: 29.5,
        lapsedAmount: 0,
        rolloverTimestamp: now,
      });
      // Seed 1 pending casual leave (should NOT be deducted) and 1 approved sick leave (1 day)
      await ctx.db.insert("leaveRequests", {
        workspaceId: ws,
        employeeId: empA,
        leaveType: "casual",
        startDate: "2026-11-10",
        endDate: "2026-11-10",
        daysCount: 1,
        reason: "Pending CL",
        status: "pending",
        createdAt: now,
        updatedAt: now,
      });
      await ctx.db.insert("leaveRequests", {
        workspaceId: ws,
        employeeId: empA,
        leaveType: "sick",
        startDate: "2026-11-12",
        endDate: "2026-11-12",
        daysCount: 1,
        reason: "Approved SL",
        status: "approved",
        createdAt: now,
        updatedAt: now,
      });
    });

    const calc = await t.run(async (ctx: MutationCtx) => {
      return await calculateEmployeeLeaveCarryForward(
        ctx,
        ws,
        empA,
        "2026-11",
        "2026-12",
        false,
      );
    });

    const earned = calc.find((r) => r.leaveType === "earned");
    const sick = calc.find((r) => r.leaveType === "sick");
    const casual = calc.find((r) => r.leaveType === "casual");
    const rh = calc.find((r) => r.leaveType === "restricted_holiday");

    expect(earned?.closingBalance).toBe(31);
    expect(earned?.carriedForwardAmount).toBe(30);
    expect(earned?.lapsedAmount).toBe(1);
    expect(sick?.consumedInPeriod).toBe(1);
    expect(casual?.consumedInPeriod).toBe(0); // Pending leave excluded
    expect(casual?.carriedForwardAmount).toBe(0); // Casual lapses
    expect(rh?.carriedForwardAmount).toBe(0); // RH lapses

    // Commit twice -> duplicate rollover prevented
    await t.run(async (ctx: MutationCtx) => {
      await commitLeaveCarryForward(ctx, ws, empA, "2026-11", "2026-12", now);
      await commitLeaveCarryForward(
        ctx,
        ws,
        empA,
        "2026-11",
        "2026-12",
        now + 1000,
      );
    });

    const saved = await t.run(async (ctx: MutationCtx) => {
      return await ctx.db
        .query("leaveCarryForwardRecords")
        .withIndex("by_employee_to_period", (q) =>
          q.eq("employeeId", empA).eq("toPeriod", "2026-12"),
        )
        .collect();
    });
    expect(saved.length).toBe(4); // 4 leave types, not 8
  });

  test("Test 6 (P1): Recurring incentive expiry (endPeriodMonth) and persisted createRun items", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, ws, empA } = await setupSyntheticWorkspace(t);

    // Approved recurring_monthly incentive for 2026-11 .. 2026-12
    const recId = await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollRevisionsHelper.createIncentive, {
        workspaceId: ws,
        employeeId: empA,
        title: "Q4 Retention Allowance",
        type: "recurring_monthly",
        amount: 2500,
        periodMonth: "2026-11",
        endPeriodMonth: "2026-12",
        isTaxable: true,
      });
    await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollRevisionsHelper.approveIncentive, {
        workspaceId: ws,
        incentiveId: recId,
      });

    // Draft & cancelled incentives for 2026-12 and 2027-01 (must be excluded)
    await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollRevisionsHelper.createIncentive, {
        workspaceId: ws,
        employeeId: empA,
        title: "Draft Recurring (Excluded)",
        type: "recurring_monthly",
        amount: 4000,
        periodMonth: "2026-12",
        endPeriodMonth: "2027-02",
        isTaxable: true,
      });
    await t.run(async (ctx: MutationCtx) => {
      await ctx.db.insert("incentivesAndVariablePay", {
        workspaceId: ws,
        employeeId: empA,
        title: "Cancelled Recurring (Excluded)",
        type: "recurring_monthly",
        amount: 6000,
        periodMonth: "2026-12",
        endPeriodMonth: "2027-02",
        isTaxable: true,
        status: "cancelled",
        createdAt: Date.now(),
      });
    });

    // Dec 2026 persisted run: includes 2500 exactly once
    const decRunId = await t
      .withIdentity(as(adminUser))
      .mutation(api.payroll.createRun, {
        workspaceId: ws,
        periodMonth: "2026-12",
      });
    const decItems = await t.run(async (ctx: MutationCtx) =>
      ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", decRunId))
        .collect(),
    );
    const decEmpA = decItems.find((i) => i.employeeId === empA);
    expect(decEmpA?.grossSalary).toBe(32500);
    expect(
      decEmpA?.allowances.filter((a) => a.name === "Q4 Retention Allowance")
        .length,
    ).toBe(1);

    // Jan 2027 persisted run: recurring incentive expired after 2026-12, so excluded
    const janRunId = await t
      .withIdentity(as(adminUser))
      .mutation(api.payroll.createRun, {
        workspaceId: ws,
        periodMonth: "2027-01",
      });
    const janItems = await t.run(async (ctx: MutationCtx) =>
      ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", janRunId))
        .collect(),
    );
    const janEmpA = janItems.find((i) => i.employeeId === empA);
    expect(janEmpA?.grossSalary).toBe(30000);
    expect(
      janEmpA?.allowances.some((a) => a.name === "Q4 Retention Allowance"),
    ).toBe(false);
  });

  test("Test 7 (P1): Statutory calculation order (ESI ₹21,000 threshold & EPF on Basic) in persisted createRun", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, ws } = await setupSyntheticWorkspace(t);

    const empEsi = await t.run(async (ctx: MutationCtx) => {
      const now = Date.now();
      await ctx.db.insert("workspaceCompliance", {
        workspaceId: ws,
        epfEnabled: true,
        epfWageCeiling: 15000,
        epfRestrictToCeiling: true,
        esiEnabled: true,
        esiWageCeiling: 21000,
        ptEnabled: true,
        ptState: "Karnataka",
        updatedAt: now,
      });

      const id = await ctx.db.insert("employees", {
        workspaceId: ws,
        firstName: "Diya",
        lastName: "Threshold",
        email: "diya@indiapay.test",
        department: "Support",
        designation: "Associate",
        joiningDate: "2026-03-01",
        status: "active",
        createdAt: now,
        updatedAt: now,
      });
      await ctx.db.insert("salaries", {
        workspaceId: ws,
        employeeId: id,
        basicSalary: 10000,
        grossSalary: 18000,
        allowances: [
          { name: "HRA", amount: 4000 },
          { name: "Special Allowance", amount: 4000 },
        ],
        deductions: [],
        effectiveDate: new Date("2026-03-01").getTime(),
        createdAt: now,
      });
      return id;
    });

    // Nov 2026: Gross ₹18,000 <= ₹21,000 -> ESI applies, EPF = 12% of ₹10,000 = ₹1,200
    const novRunId = await t
      .withIdentity(as(adminUser))
      .mutation(api.payroll.createRun, {
        workspaceId: ws,
        periodMonth: "2026-11",
      });
    const novItems = await t.run(async (ctx: MutationCtx) =>
      ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", novRunId))
        .collect(),
    );
    const novDiya = novItems.find((i) => i.employeeId === empEsi);
    expect(novDiya?.grossSalary).toBe(18000);
    const novEsi =
      novDiya?.statutoryDeductions.find((d) => d.name.startsWith("ESI ("))
        ?.amount ?? 0;
    const novPf =
      novDiya?.statutoryDeductions.find((d) => d.name.startsWith("PF ("))
        ?.amount ?? 0;
    expect(novEsi).toBeGreaterThan(0);
    expect(novPf).toBe(1200);

    // Add ₹5,000 approved incentive in Dec 2026 -> Gross ₹23,000 > ₹21,000 -> ESI becomes 0, EPF stays ₹1,200
    const incId = await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollRevisionsHelper.createIncentive, {
        workspaceId: ws,
        employeeId: empEsi,
        title: "December Target Bonus",
        type: "one_time",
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

    const decRunId = await t
      .withIdentity(as(adminUser))
      .mutation(api.payroll.createRun, {
        workspaceId: ws,
        periodMonth: "2026-12",
      });
    const decItems = await t.run(async (ctx: MutationCtx) =>
      ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", decRunId))
        .collect(),
    );
    const decDiya = decItems.find((i) => i.employeeId === empEsi);
    expect(decDiya?.grossSalary).toBe(23000);
    const decEsi =
      decDiya?.statutoryDeductions.find((d) => d.name.startsWith("ESI ("))
        ?.amount ?? 0;
    const decEsiEmployer =
      decDiya?.employerContributions.find((c) =>
        c.name.startsWith("Employer ESI"),
      )?.amount ?? 0;
    const decPf =
      decDiya?.statutoryDeductions.find((d) => d.name.startsWith("PF ("))
        ?.amount ?? 0;
    expect(decEsi).toBe(0);
    expect(decEsiEmployer).toBe(0);
    expect(decPf).toBe(1200);
  });

  test("Test 8 (P2): Mid-month proration boundary dates (1st, mid-month, last day) and rounding reconciliation", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, ws } = await setupSyntheticWorkspace(t);

    const { empFirst, empMid, empLast } = await t.run(
      async (ctx: MutationCtx) => {
        const now = Date.now();
        const firstId = await ctx.db.insert("employees", {
          workspaceId: ws,
          firstName: "First",
          lastName: "Day",
          email: "first@indiapay.test",
          department: "Sales",
          designation: "Rep",
          joiningDate: "2026-12-01",
          status: "active",
          createdAt: now,
          updatedAt: now,
        });
        await ctx.db.insert("salaries", {
          workspaceId: ws,
          employeeId: firstId,
          basicSalary: 15000,
          grossSalary: 30000,
          allowances: [
            { name: "HRA", amount: 6000 },
            { name: "Special Allowance", amount: 9000 },
          ],
          deductions: [],
          effectiveDate: new Date("2026-12-01").getTime(),
          createdAt: now,
        });

        const midId = await ctx.db.insert("employees", {
          workspaceId: ws,
          firstName: "Mid",
          lastName: "Odd",
          email: "mid@indiapay.test",
          department: "Sales",
          designation: "Rep",
          joiningDate: "2026-12-05",
          status: "active",
          createdAt: now,
          updatedAt: now,
        });
        await ctx.db.insert("salaries", {
          workspaceId: ws,
          employeeId: midId,
          basicSalary: 17501,
          grossSalary: 35001,
          allowances: [
            { name: "HRA", amount: 7000 },
            { name: "Special Allowance", amount: 10500 },
          ],
          deductions: [],
          effectiveDate: new Date("2026-12-05").getTime(),
          createdAt: now,
        });

        const lastId = await ctx.db.insert("employees", {
          workspaceId: ws,
          firstName: "Last",
          lastName: "Day",
          email: "last@indiapay.test",
          department: "Sales",
          designation: "Rep",
          joiningDate: "2026-12-31",
          status: "active",
          createdAt: now,
          updatedAt: now,
        });
        await ctx.db.insert("salaries", {
          workspaceId: ws,
          employeeId: lastId,
          basicSalary: 15000,
          grossSalary: 30000,
          allowances: [
            { name: "HRA", amount: 6000 },
            { name: "Special Allowance", amount: 9000 },
          ],
          deductions: [],
          effectiveDate: new Date("2026-12-31").getTime(),
          createdAt: now,
        });

        return { empFirst: firstId, empMid: midId, empLast: lastId };
      },
    );

    const decPreview = await t
      .withIdentity(as(adminUser))
      .query(api.payroll.calculatePreview, {
        workspaceId: ws,
        periodMonth: "2026-12",
      });

    for (const [id, expectedGross] of [
      [empFirst, 30000],
      [empMid, Math.round((35001 * 27) / 31)],
      [empLast, Math.round((30000 * 1) / 31)],
    ] as const) {
      const item = decPreview.items.find((i) => i.employeeId === id);
      expect(item).toBeDefined();
      expect(item?.grossSalary).toBe(expectedGross);
      const allowanceSum = (item?.allowances ?? []).reduce(
        (s, a) => s + a.amount,
        0,
      );
      expect((item?.basicSalary ?? 0) + allowanceSum).toBe(item?.grossSalary);
    }
  });

  test("Test 9: All four incentive types (one_time, recurring_monthly, bonus, variable), RBAC, isolation, audit, and statutory consistency", async () => {
    const t = convexTest(schema, modules);
    const { adminUser, empAUser, ws, empA } = await setupSyntheticWorkspace(t);

    // Enable EPF + PT + ESI compliance and create a locked Nov 2026 run
    const { foreignAdmin, foreignWs } = await t.run(
      async (ctx: MutationCtx) => {
        const now = Date.now();
        await ctx.db.insert("workspaceCompliance", {
          workspaceId: ws,
          epfEnabled: true,
          epfWageCeiling: 15000,
          epfRestrictToCeiling: true,
          esiEnabled: true,
          esiWageCeiling: 21000,
          ptEnabled: true,
          ptState: "Karnataka",
          updatedAt: now,
        });

        const fAdmin = await ctx.db.insert("users", {
          name: "Foreign Admin",
          email: "foreign@indiapay.test",
          emailVerificationTime: now,
        });
        const fWs = await ctx.db.insert("workspaces", {
          name: "Foreign Corp",
          ownerId: fAdmin,
          createdAt: now,
        });
        await ctx.db.insert("members", {
          workspaceId: fWs,
          userId: fAdmin,
          role: "admin",
          status: "active",
          createdAt: now,
        });
        return { foreignAdmin: fAdmin, foreignWs: fWs };
      },
    );

    const novRunId = await t
      .withIdentity(as(adminUser))
      .mutation(api.payroll.createRun, {
        workspaceId: ws,
        periodMonth: "2026-11",
      });
    await t.run(async (ctx: MutationCtx) => {
      await ctx.db.patch(novRunId, { status: "locked", isLocked: true });
    });

    // RBAC: regular member cannot create incentives
    await expect(
      t
        .withIdentity(as(empAUser))
        .mutation(api.payrollRevisionsHelper.createIncentive, {
          workspaceId: ws,
          employeeId: empA,
          title: "Unauthorized Bonus",
          type: "bonus",
          amount: 1000,
          periodMonth: "2026-12",
          isTaxable: true,
        }),
    ).rejects.toThrow(/Forbidden/);

    // Create & approve all 4 incentive types for 2026-12
    const approvedSpecs = [
      {
        title: "One-Time Spot Award",
        type: "one_time" as const,
        amount: 1000,
        periodMonth: "2026-12",
      },
      {
        title: "Recurring Mobility",
        type: "recurring_monthly" as const,
        amount: 1500,
        periodMonth: "2026-11",
        endPeriodMonth: "2026-12",
      },
      {
        title: "Annual Performance Bonus",
        type: "bonus" as const,
        amount: 3000,
        periodMonth: "2026-12",
      },
      {
        title: "Q4 Variable Pay",
        type: "variable" as const,
        amount: 2000,
        periodMonth: "2026-12",
      },
    ];

    const createdIds: Id<"incentivesAndVariablePay">[] = [];
    for (const spec of approvedSpecs) {
      const id = await t
        .withIdentity(as(adminUser))
        .mutation(api.payrollRevisionsHelper.createIncentive, {
          workspaceId: ws,
          employeeId: empA,
          ...spec,
          isTaxable: true,
        });
      createdIds.push(id);
    }

    // Foreign workspace admin cannot approve ws incentive
    await expect(
      t
        .withIdentity(as(foreignAdmin))
        .mutation(api.payrollRevisionsHelper.approveIncentive, {
          workspaceId: foreignWs,
          incentiveId: createdIds[0]!,
        }),
    ).rejects.toThrow(/Incentive record not found/);

    // Member cannot approve incentive
    await expect(
      t
        .withIdentity(as(empAUser))
        .mutation(api.payrollRevisionsHelper.approveIncentive, {
          workspaceId: ws,
          incentiveId: createdIds[0]!,
        }),
    ).rejects.toThrow(/Forbidden/);

    for (const id of createdIds) {
      await t
        .withIdentity(as(adminUser))
        .mutation(api.payrollRevisionsHelper.approveIncentive, {
          workspaceId: ws,
          incentiveId: id,
        });
    }

    // Add draft & cancelled bonus/variable incentives in 2026-12 (must be excluded)
    await t
      .withIdentity(as(adminUser))
      .mutation(api.payrollRevisionsHelper.createIncentive, {
        workspaceId: ws,
        employeeId: empA,
        title: "Draft Bonus (Excluded)",
        type: "bonus",
        amount: 5000,
        periodMonth: "2026-12",
        isTaxable: true,
      });
    await t.run(async (ctx: MutationCtx) => {
      await ctx.db.insert("incentivesAndVariablePay", {
        workspaceId: ws,
        employeeId: empA,
        title: "Cancelled Variable (Excluded)",
        type: "variable",
        amount: 4000,
        periodMonth: "2026-12",
        isTaxable: true,
        status: "cancelled",
        createdAt: Date.now(),
      });
    });

    // Foreign workspace incentive must not leak into ws
    await t
      .withIdentity(as(foreignAdmin))
      .mutation(api.payrollRevisionsHelper.createIncentive, {
        workspaceId: foreignWs,
        employeeId: empA,
        title: "Foreign Bonus",
        type: "bonus",
        amount: 9999,
        periodMonth: "2026-12",
        isTaxable: true,
      });

    // Preview vs persisted createRun consistency for 2026-12: ₹30,000 + ₹7,500 = ₹37,500
    const decPreview = await t
      .withIdentity(as(adminUser))
      .query(api.payroll.calculatePreview, {
        workspaceId: ws,
        periodMonth: "2026-12",
      });
    const previewEmpA = decPreview.items.find((i) => i.employeeId === empA);
    expect(previewEmpA?.grossSalary).toBe(37500);
    expect(previewEmpA?.basicSalary).toBe(15000);

    const decRunId = await t
      .withIdentity(as(adminUser))
      .mutation(api.payroll.createRun, {
        workspaceId: ws,
        periodMonth: "2026-12",
      });
    const decItems = await t.run(async (ctx: MutationCtx) =>
      ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", decRunId))
        .collect(),
    );
    const persistedEmpA = decItems.find((i) => i.employeeId === empA);
    expect(persistedEmpA?.grossSalary).toBe(37500);
    expect(persistedEmpA?.basicSalary).toBe(15000);
    expect(persistedEmpA?.netSalary).toBe(previewEmpA?.netSalary);
    expect(persistedEmpA?.totalStatutoryDeductions).toBe(
      previewEmpA?.totalStatutoryDeductions,
    );
    const epfDec =
      persistedEmpA?.statutoryDeductions.find((d) => d.name.startsWith("PF ("))
        ?.amount ?? 0;
    expect(epfDec).toBe(1800); // 12% of Basic ₹15,000 (not inflated by bonus/variable)
    for (const spec of approvedSpecs) {
      expect(
        persistedEmpA?.allowances.filter((a) => a.name === spec.title).length,
      ).toBe(1);
    }

    // 2027-01: all 4 incentives (single-period + expired recurring) are excluded
    const janRunId = await t
      .withIdentity(as(adminUser))
      .mutation(api.payroll.createRun, {
        workspaceId: ws,
        periodMonth: "2027-01",
      });
    const janItems = await t.run(async (ctx: MutationCtx) =>
      ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", janRunId))
        .collect(),
    );
    const janEmpA = janItems.find((i) => i.employeeId === empA);
    expect(janEmpA?.grossSalary).toBe(30000);

    // Historical locked Nov 2026 payroll remains immutable at ₹30,000
    const novItems = await t.run(async (ctx: MutationCtx) =>
      ctx.db
        .query("payrollItems")
        .withIndex("by_run", (q) => q.eq("payrollRunId", novRunId))
        .collect(),
    );
    const novEmpA = novItems.find((i) => i.employeeId === empA);
    expect(novEmpA?.grossSalary).toBe(30000);

    // Audit logs recorded incentive.create and incentive.approve
    const logs = await t.run(async (ctx: MutationCtx) =>
      ctx.db
        .query("auditLogs")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", ws))
        .collect(),
    );
    expect(logs.filter((l) => l.action === "incentive.create").length).toBe(5);
    expect(logs.filter((l) => l.action === "incentive.approve").length).toBe(4);
  });
});
