import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules: Record<string, () => Promise<unknown>> = {
  "./payroll.ts": () => import("./payroll"),
  "./payrollRevisionsHelper.ts": () => import("./payrollRevisionsHelper"),
  "./orgs.ts": () => import("./orgs"),
  "./auditLog.ts": () => import("./auditLog"),
  "./audit.ts": () => import("./audit"),
  "./notifications.ts": () => import("./notifications"),
  "./counters.ts": () => import("./counters"),
  "./schema.ts": () => import("./schema"),
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./_generated/server.js": () => import("./_generated/server.js"),
};

async function withSession(
  t: ReturnType<typeof convexTest>,
  userId: any,
) {
  const sessionId = await t.run(async (ctx) =>
    ctx.db.insert("authSessions", {
      userId,
      expirationTime: Date.now() + 86400_000,
    }),
  );
  return t.withIdentity({ subject: `${userId}|${sessionId}` });
}

describe("P2 Batch 1: Maker-Checker & Salary Validation (SEC-009 & NEW-011)", () => {
  it("SEC-009: enforces workspace-policy single-admin exception, strict multi-admin separation, and explicit historical reconciliation", async () => {
    const t = convexTest(schema, modules);
    const now = Date.now();

    const { admin1, admin2, empA, adminB, soloAdmin, orgA, soloOrg, runMultiId, runHistId, runSoloId } =
      await t.run(async (ctx) => {
        const a1 = await ctx.db.insert("users", { name: "Admin 1", email: "a1@orga.test" });
        const a2 = await ctx.db.insert("users", { name: "Admin 2", email: "a2@orga.test" });
        const eA = await ctx.db.insert("users", { name: "Emp A", email: "emp@orga.test" });
        const aB = await ctx.db.insert("users", { name: "Admin B", email: "ab@orgb.test" });
        const sA = await ctx.db.insert("users", { name: "Solo Admin", email: "solo@solo.test" });

        const wA = await ctx.db.insert("workspaces", { name: "Org A", ownerId: a1, createdAt: now });
        const wB = await ctx.db.insert("workspaces", { name: "Org B", ownerId: aB, createdAt: now });
        const wSolo = await ctx.db.insert("workspaces", { name: "Solo Org", ownerId: sA, createdAt: now });

        await ctx.db.insert("members", { workspaceId: wA, userId: a1, role: "admin", status: "active", createdAt: now });
        await ctx.db.insert("members", { workspaceId: wA, userId: a2, role: "admin", status: "active", createdAt: now });
        await ctx.db.insert("members", { workspaceId: wA, userId: eA, role: "member", status: "active", createdAt: now });
        await ctx.db.insert("members", { workspaceId: wB, userId: aB, role: "admin", status: "active", createdAt: now });
        await ctx.db.insert("members", { workspaceId: wSolo, userId: sA, role: "admin", status: "active", createdAt: now });

        const rMulti = await ctx.db.insert("payrollRuns", {
          workspaceId: wA,
          periodMonth: "2026-11",
          startDate: "2026-11-01",
          endDate: "2026-11-30",
          status: "pending_approval",
          submittedBy: a1,
          submittedAt: now,
          totalGrossSalary: 100000,
          totalNetSalary: 90000,
          totalLopDeduction: 0,
          totalCustomDeductions: 0,
          totalStatutoryDeductions: 10000,
          totalEmployees: 1,
          createdById: a1,
          createdAt: now,
          updatedAt: now,
        });

        const rHist = await ctx.db.insert("payrollRuns", {
          workspaceId: wA,
          periodMonth: "2026-10",
          startDate: "2026-10-01",
          endDate: "2026-10-31",
          status: "pending_approval",
          // Historical run without submittedBy
          totalGrossSalary: 100000,
          totalNetSalary: 90000,
          totalLopDeduction: 0,
          totalCustomDeductions: 0,
          totalStatutoryDeductions: 10000,
          totalEmployees: 1,
          createdById: a1,
          createdAt: now,
          updatedAt: now,
        });

        const rSolo = await ctx.db.insert("payrollRuns", {
          workspaceId: wSolo,
          periodMonth: "2026-11",
          startDate: "2026-11-01",
          endDate: "2026-11-30",
          status: "pending_approval",
          submittedBy: sA,
          submittedAt: now,
          totalGrossSalary: 50000,
          totalNetSalary: 45000,
          totalLopDeduction: 0,
          totalCustomDeductions: 0,
          totalStatutoryDeductions: 5000,
          totalEmployees: 1,
          createdById: sA,
          createdAt: now,
          updatedAt: now,
        });

        return {
          admin1: a1,
          admin2: a2,
          empA: eA,
          adminB: aB,
          soloAdmin: sA,
          orgA: wA,
          soloOrg: wSolo,
          runMultiId: rMulti,
          runHistId: rHist,
          runSoloId: rSolo,
        };
      });

    const asAdmin1 = await withSession(t, admin1);
    const asAdmin2 = await withSession(t, admin2);
    const asEmpA = await withSession(t, empA);
    const asAdminB = await withSession(t, adminB);
    const asSolo = await withSession(t, soloAdmin);

    // Negative: Employee & Cross-tenant Admin B cannot approve or change policy
    await expect(
      asEmpA.mutation(api.payroll.approveRun, { workspaceId: orgA, payrollRunId: runMultiId }),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      asAdminB.mutation(api.payroll.approveRun, { workspaceId: orgA, payrollRunId: runMultiId }),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      asEmpA.mutation(api.orgs.setSingleAdminSelfApprovalPolicy, { workspaceId: orgA, enabled: true }),
    ).rejects.toThrow(/Forbidden/);

    // Negative: Multi-admin self-approval is strictly blocked even if workspace policy is enabled
    await asAdmin1.mutation(api.orgs.setSingleAdminSelfApprovalPolicy, { workspaceId: orgA, enabled: true });
    await expect(
      asAdmin1.mutation(api.payroll.approveRun, { workspaceId: orgA, payrollRunId: runMultiId }),
    ).rejects.toThrow(/Maker-Checker violation/);

    // Positive: Second admin in Org A approves
    await asAdmin2.mutation(api.payroll.approveRun, { workspaceId: orgA, payrollRunId: runMultiId });
    const approvedRun = await t.run(async (ctx) => ctx.db.get(runMultiId));
    expect(approvedRun?.status).toBe("approved");
    expect(approvedRun?.approvedBy).toBe(admin2);

    // Historical run without submittedBy is REJECTED until explicitly reconciled
    await expect(
      asAdmin1.mutation(api.payroll.approveRun, { workspaceId: orgA, payrollRunId: runHistId }),
    ).rejects.toThrow(/missing submittedBy metadata/);

    // Reconcile historical submitter as admin1, then admin1 still cannot self-approve; admin2 approves
    await asAdmin2.mutation(api.payroll.reconcileHistoricalRunSubmitter, {
      workspaceId: orgA,
      payrollRunId: runHistId,
      submittedBy: admin1,
    });
    await expect(
      asAdmin1.mutation(api.payroll.approveRun, { workspaceId: orgA, payrollRunId: runHistId }),
    ).rejects.toThrow(/Maker-Checker violation/);
    await asAdmin2.mutation(api.payroll.approveRun, { workspaceId: orgA, payrollRunId: runHistId });

    // Single-admin workspace: blocked by default workspace policy, succeeds only after admin enables policy
    await expect(
      asSolo.mutation(api.payroll.approveRun, { workspaceId: soloOrg, payrollRunId: runSoloId }),
    ).rejects.toThrow(/disabled by workspace policy/);

    await asSolo.mutation(api.orgs.setSingleAdminSelfApprovalPolicy, { workspaceId: soloOrg, enabled: true });
    await asSolo.mutation(api.payroll.approveRun, { workspaceId: soloOrg, payrollRunId: runSoloId });

    const soloLogs = await t.run(async (ctx) =>
      ctx.db
        .query("auditLogs")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", soloOrg))
        .collect(),
    );
    expect(soloLogs.some((l) => l.action === "workspace.single_admin_self_approval_policy")).toBe(true);
    expect(soloLogs.some((l) => l.action === "payroll.approve" && l.meta?.singleAdminSelfApproval === true)).toBe(true);
  });

  it("NEW-011: validates salary components/reconciliation, enforces workspace-policy maker-checker, and requires historical reconciliation", async () => {
    const t = convexTest(schema, modules);
    const now = Date.now();

    const { admin1, admin2, adminB, soloAdmin, orgA, soloOrg, empAId, empSoloId, histRevId } =
      await t.run(async (ctx) => {
        const a1 = await ctx.db.insert("users", { name: "Admin 1", email: "a1@orga.test" });
        const a2 = await ctx.db.insert("users", { name: "Admin 2", email: "a2@orga.test" });
        const aB = await ctx.db.insert("users", { name: "Admin B", email: "ab@orgb.test" });
        const sA = await ctx.db.insert("users", { name: "Solo Admin", email: "solo@solo.test" });

        const wA = await ctx.db.insert("workspaces", { name: "Org A", ownerId: a1, createdAt: now });
        const wB = await ctx.db.insert("workspaces", { name: "Org B", ownerId: aB, createdAt: now });
        const wSolo = await ctx.db.insert("workspaces", { name: "Solo Org", ownerId: sA, createdAt: now });

        await ctx.db.insert("members", { workspaceId: wA, userId: a1, role: "admin", status: "active", createdAt: now });
        await ctx.db.insert("members", { workspaceId: wA, userId: a2, role: "admin", status: "active", createdAt: now });
        await ctx.db.insert("members", { workspaceId: wB, userId: aB, role: "admin", status: "active", createdAt: now });
        await ctx.db.insert("members", { workspaceId: wSolo, userId: sA, role: "admin", status: "active", createdAt: now });

        const eA = await ctx.db.insert("employees", {
          workspaceId: wA,
          firstName: "Ravi",
          lastName: "Kumar",
          email: "ravi@orga.test",
          joiningDate: "2026-01-01",
          status: "active",
          createdAt: now,
          updatedAt: now,
        });

        const eSolo = await ctx.db.insert("employees", {
          workspaceId: wSolo,
          firstName: "Sita",
          lastName: "Devi",
          email: "sita@solo.test",
          joiningDate: "2026-01-01",
          status: "active",
          createdAt: now,
          updatedAt: now,
        });

        const hRev = await ctx.db.insert("salaryRevisions", {
          workspaceId: wA,
          employeeId: eA,
          previousGrossSalary: 40000,
          revisedGrossSalary: 50000,
          previousBasicSalary: 20000,
          revisedBasicSalary: 25000,
          allowances: [{ name: "HRA", amount: 25000 }],
          deductions: [],
          effectiveDate: "2026-10-01",
          reason: "Historical revision",
          status: "pending_approval",
          createdAt: now,
        });

        return {
          admin1: a1,
          admin2: a2,
          adminB: aB,
          soloAdmin: sA,
          orgA: wA,
          soloOrg: wSolo,
          empAId: eA,
          empSoloId: eSolo,
          histRevId: hRev,
        };
      });

    const asAdmin1 = await withSession(t, admin1);
    const asAdmin2 = await withSession(t, admin2);
    const asAdminB = await withSession(t, adminB);
    const asSolo = await withSession(t, soloAdmin);

    // Negative: Invalid gross, negative basic, and reconciliation mismatch
    await expect(
      asAdmin1.mutation(api.payrollRevisionsHelper.createSalaryRevision, {
        workspaceId: orgA,
        employeeId: empAId,
        revisedGrossSalary: 0,
        revisedBasicSalary: 0,
        allowances: [],
        deductions: [],
        effectiveDate: "2026-12-01",
        reason: "Zero gross",
      }),
    ).rejects.toThrow(/greater than zero/);

    await expect(
      asAdmin1.mutation(api.payrollRevisionsHelper.createSalaryRevision, {
        workspaceId: orgA,
        employeeId: empAId,
        revisedGrossSalary: 50000,
        revisedBasicSalary: -1000,
        allowances: [{ name: "HRA", amount: 51000 }],
        deductions: [],
        effectiveDate: "2026-12-01",
        reason: "Negative basic",
      }),
    ).rejects.toThrow(/cannot be negative/);

    await expect(
      asAdmin1.mutation(api.payrollRevisionsHelper.createSalaryRevision, {
        workspaceId: orgA,
        employeeId: empAId,
        revisedGrossSalary: 50000,
        revisedBasicSalary: 25000,
        allowances: [{ name: "HRA", amount: 15000 }],
        deductions: [],
        effectiveDate: "2026-12-01",
        reason: "Mismatch",
      }),
    ).rejects.toThrow(/reconciliation failed/);

    // Historical revision missing createdById is REJECTED until reconciled
    await expect(
      asAdmin1.mutation(api.payrollRevisionsHelper.approveSalaryRevision, {
        workspaceId: orgA,
        revisionId: histRevId,
      }),
    ).rejects.toThrow(/missing createdById metadata/);

    await asAdmin2.mutation(api.payrollRevisionsHelper.reconcileHistoricalRevisionCreator, {
      workspaceId: orgA,
      revisionId: histRevId,
      createdById: admin1,
    });
    await asAdmin2.mutation(api.payrollRevisionsHelper.approveSalaryRevision, {
      workspaceId: orgA,
      revisionId: histRevId,
    });

    // Positive: Valid revision created by Admin 1
    const revId = await asAdmin1.mutation(api.payrollRevisionsHelper.createSalaryRevision, {
      workspaceId: orgA,
      employeeId: empAId,
      revisedGrossSalary: 60000,
      revisedBasicSalary: 30000,
      allowances: [{ name: "HRA", amount: 30000 }],
      deductions: [{ name: "PF", amount: 1800 }],
      effectiveDate: "2026-12-01",
      reason: "Annual increment",
    });

    // Negative: Cross-tenant Admin B cannot approve
    await expect(
      asAdminB.mutation(api.payrollRevisionsHelper.approveSalaryRevision, {
        workspaceId: orgA,
        revisionId: revId,
      }),
    ).rejects.toThrow(/Forbidden/);

    // Negative: Creator Admin 1 cannot self-approve in multi-admin Org A
    await expect(
      asAdmin1.mutation(api.payrollRevisionsHelper.approveSalaryRevision, {
        workspaceId: orgA,
        revisionId: revId,
      }),
    ).rejects.toThrow(/Maker-Checker violation/);

    // Positive: Admin 2 approves revision
    const res = await asAdmin2.mutation(api.payrollRevisionsHelper.approveSalaryRevision, {
      workspaceId: orgA,
      revisionId: revId,
    });
    expect(res.success).toBe(true);
    expect(res.salaryId).toBeDefined();

    // Single-admin workspace: blocked by default workspace policy, succeeds after policy enabled
    const soloRevId = await asSolo.mutation(api.payrollRevisionsHelper.createSalaryRevision, {
      workspaceId: soloOrg,
      employeeId: empSoloId,
      revisedGrossSalary: 40000,
      revisedBasicSalary: 20000,
      allowances: [{ name: "HRA", amount: 20000 }],
      deductions: [],
      effectiveDate: "2026-12-01",
      reason: "Solo increment",
    });

    await expect(
      asSolo.mutation(api.payrollRevisionsHelper.approveSalaryRevision, {
        workspaceId: soloOrg,
        revisionId: soloRevId,
      }),
    ).rejects.toThrow(/disabled by workspace policy/);

    await asSolo.mutation(api.orgs.setSingleAdminSelfApprovalPolicy, { workspaceId: soloOrg, enabled: true });
    const soloRes = await asSolo.mutation(api.payrollRevisionsHelper.approveSalaryRevision, {
      workspaceId: soloOrg,
      revisionId: soloRevId,
    });
    expect(soloRes.success).toBe(true);
  });
});
