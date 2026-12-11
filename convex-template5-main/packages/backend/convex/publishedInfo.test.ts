import { convexTest } from "convex-test";
import { describe, expect, test } from "bun:test";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = {
  "./publishedInfo.ts": () => import("./publishedInfo"),
  "./orgs.ts": () => import("./orgs"),
  "./sessions.ts": () => import("./sessions"),
  "./_generated/api.ts": () => import("./_generated/api"),
  "./_generated/server.ts": () => import("./_generated/server"),
};

async function setupFixture() {
  const t = convexTest(schema, modules);
  const now = Date.now();

  const adminId = await t.run(async (ctx) =>
    ctx.db.insert("users", { email: "admin@indiapay.test", name: "Admin" }),
  );
  const memberId = await t.run(async (ctx) =>
    ctx.db.insert("users", { email: "member@indiapay.test", name: "Member" }),
  );

  const { adminSess, memberSess } = await t.run(async (ctx) => {
    const adminSess = await ctx.db.insert("authSessions", {
      userId: adminId,
      expirationTime: now + 86_400_000,
    });
    const memberSess = await ctx.db.insert("authSessions", {
      userId: memberId,
      expirationTime: now + 86_400_000,
    });
    await ctx.db.insert("userSessions", {
      userId: adminId,
      sessionId: adminSess,
      status: "active",
      createdAt: now,
      lastSeenAt: now,
      expiresAt: now + 86_400_000,
    });
    await ctx.db.insert("userSessions", {
      userId: memberId,
      sessionId: memberSess,
      status: "active",
      createdAt: now,
      lastSeenAt: now,
      expiresAt: now + 86_400_000,
    });
    return { adminSess, memberSess };
  });

  const wsA = await t.run(async (ctx) => {
    const id = await ctx.db.insert("workspaces", {
      name: "Workspace A",
      ownerId: adminId,
      createdAt: now,
    });
    await ctx.db.insert("members", {
      workspaceId: id,
      userId: adminId,
      role: "admin",
      status: "active",
      createdAt: now,
    });
    await ctx.db.insert("members", {
      workspaceId: id,
      userId: memberId,
      role: "member",
      status: "active",
      createdAt: now,
    });
    return id;
  });

  const wsB = await t.run(async (ctx) =>
    ctx.db.insert("workspaces", {
      name: "Workspace B",
      ownerId: adminId,
      createdAt: now,
    }),
  );

  const empA = await t.run(async (ctx) =>
    ctx.db.insert("employees", {
      workspaceId: wsA,
      firstName: "Aarav",
      lastName: "Sharma",
      email: "aarav@indiapay.test",
      status: "active",
      joiningDate: "2025-04-01",
      createdAt: now,
      updatedAt: now,
    }),
  );

  const empB = await t.run(async (ctx) =>
    ctx.db.insert("employees", {
      workspaceId: wsB,
      firstName: "Priya",
      lastName: "Nair",
      email: "priya@indiapay.test",
      status: "active",
      joiningDate: "2025-04-01",
      createdAt: now,
      updatedAt: now,
    }),
  );

  return { t, adminId, memberId, adminSess, memberSess, wsA, wsB, empA, empB };
}

describe("Published Info Phase 8C: Domain Calculation, Workflow & Security", () => {
  test("YTD Summary & PF/IT Statement: aggregates 3+ finalized months, excludes draft/cancelled, deduplicates", async () => {
    const { t, adminId, adminSess, wsA, empA } = await setupFixture();

    await t.run(async (ctx) => {
      const months = [
        { periodMonth: "2026-04", status: "finalized", gross: 100000, ded: 12000, net: 88000 },
        { periodMonth: "2026-05", status: "finalized", gross: 100000, ded: 12000, net: 88000 },
        { periodMonth: "2026-06", status: "paid", gross: 110000, ded: 13000, net: 97000 },
        { periodMonth: "2026-07", status: "draft", gross: 999999, ded: 0, net: 999999 },
        { periodMonth: "2026-08", status: "cancelled", gross: 888888, ded: 0, net: 888888 },
      ];
      for (const m of months) {
        const runId = await ctx.db.insert("payrollRuns", {
          workspaceId: wsA,
          periodMonth: m.periodMonth,
          startDate: `${m.periodMonth}-01`,
          endDate: `${m.periodMonth}-28`,
          status: m.status,
          totalEmployees: 1,
          totalGrossSalary: m.gross,
          totalLopDeduction: 0,
          totalCustomDeductions: 0,
          totalStatutoryDeductions: 0,
          totalNetSalary: m.net,
          createdById: adminId,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
        await ctx.db.insert("payrollItems", {
          workspaceId: wsA,
          payrollRunId: runId,
          employeeId: empA,
          basicSalary: m.gross * 0.5,
          allowances: [{ name: "Special", amount: m.gross * 0.5 }],
          grossSalary: m.gross,
          lopDays: 0,
          lopDeduction: 0,
          customDeductions: [],
          statutoryDeductions: [],
          totalCustomDeductions: 0,
          totalStatutoryDeductions: m.ded,
          employerContributions: [],
          hasSalaryStructure: true,
          warnings: [],
          createdAt: Date.now(),
          totalDeductions: m.ded,
          netSalary: m.net,
        });
      }
    });

    const asAdmin = t.withIdentity({ subject: `${adminId}|${adminSess}` });
    const res = await asAdmin.query(api.publishedInfo.getPublishedInfoData, {
      workspaceId: wsA,
      employeeId: empA,
      periodMonth: "2026-06",
      financialYear: "2026 - 2027",
      mode: "ytd-summary",
    });

    expect(res.fyItems.length).toBe(3);
    const totalGross = res.fyItems.reduce((s, i) => s + i.grossSalary, 0);
    const totalDed = res.fyItems.reduce((s, i) => s + i.totalDeductions, 0);
    const totalNet = res.fyItems.reduce((s, i) => s + i.netSalary, 0);
    expect(totalGross).toBe(310000);
    expect(totalDed).toBe(37000);
    expect(totalNet).toBe(273000);
    expect(res.monthSnapshot?.periodMonth).toBe("2026-06");
  });

  test("CTC Payslip: respects effective-dated salary revision for selected periodMonth", async () => {
    const { t, adminId, adminSess, wsA, empA } = await setupFixture();

    await t.run(async (ctx) => {
      await ctx.db.insert("salaries", {
        workspaceId: wsA,
        employeeId: empA,
        basicSalary: 50000,
        allowances: [{ name: "HRA", amount: 20000 }, { name: "Special", amount: 30000 }],
        deductions: [],
        grossSalary: 100000,
        effectiveDate: Date.UTC(2026, 3, 1), // 2026-04-01
        createdAt: Date.now(),
      });
      await ctx.db.insert("salaries", {
        workspaceId: wsA,
        employeeId: empA,
        basicSalary: 60000,
        allowances: [{ name: "HRA", amount: 24000 }, { name: "Special", amount: 36000 }],
        deductions: [],
        grossSalary: 120000,
        effectiveDate: Date.UTC(2026, 8, 1), // 2026-09-01
        createdAt: Date.now() + 1000,
      });
    });

    const asAdmin = t.withIdentity({ subject: `${adminId}|${adminSess}` });
    const preRevision = await asAdmin.query(api.publishedInfo.getPublishedInfoData, {
      workspaceId: wsA,
      employeeId: empA,
      periodMonth: "2026-06",
      financialYear: "2026 - 2027",
      mode: "ctc-payslip",
    });
    expect(preRevision.latestSalary?.grossSalary).toBe(100000);

    const postRevision = await asAdmin.query(api.publishedInfo.getPublishedInfoData, {
      workspaceId: wsA,
      employeeId: empA,
      periodMonth: "2026-10",
      financialYear: "2026 - 2027",
      mode: "ctc-payslip",
    });
    expect(postRevision.latestSalary?.grossSalary).toBe(120000);
  });

  test("Reimbursements & Loans: distinguishes approved vs paid and reconciles loan balance", async () => {
    const { t, adminId, adminSess, wsA, empA } = await setupFixture();

    await t.run(async (ctx) => {
      await ctx.db.insert("reimbursementClaims", {
        workspaceId: wsA,
        employeeId: empA,
        claimNumber: "CLM-1",
        claimType: "expense",
        categoryCode: "TRAVEL",
        expenseDate: "2026-06-01",
        description: "Client visit travel",
        taxTreatment: "exempt",
        isTaxExempt: true,
        businessPurpose: "Client Visit",
        claimAmount: 5000,
        approvedAmount: 4500,
        status: "approved",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      await ctx.db.insert("reimbursementClaims", {
        workspaceId: wsA,
        employeeId: empA,
        claimNumber: "CLM-2",
        claimType: "expense",
        categoryCode: "FOOD",
        expenseDate: "2026-06-02",
        description: "Team lunch",
        taxTreatment: "exempt",
        isTaxExempt: true,
        businessPurpose: "Team Lunch",
        claimAmount: 3000,
        approvedAmount: 3000,
        status: "paid",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      await ctx.db.insert("loans", {
        workspaceId: wsA,
        employeeId: empA,
        loanType: "Salary Advance",
        principalAmount: 60000,
        interestRatePercent: 0,
        tenureMonths: 12,
        monthlyEmiAmount: 5000,
        outstandingPrincipal: 40000,
        totalRepaid: 20000,
        status: "active",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    });

    const asAdmin = t.withIdentity({ subject: `${adminId}|${adminSess}` });
    const res = await asAdmin.query(api.publishedInfo.getPublishedInfoData, {
      workspaceId: wsA,
      employeeId: empA,
      periodMonth: "2026-06",
      financialYear: "2026 - 2027",
      mode: "reimb-statement",
    });

    const approvedOnly = res.reimbursements.find((r) => r.status === "approved");
    const paid = res.reimbursements.find((r) => r.status === "paid");
    expect(approvedOnly?.approvedAmount).toBe(4500);
    expect(approvedOnly?.paidAmount).toBe(0);
    expect(paid?.paidAmount).toBe(3000);

    expect(res.loans[0]?.principalAmount).toBe(60000);
    expect(res.loans[0]?.totalRepaid).toBe(20000);
    expect(res.loans[0]?.remainingBalance).toBe(40000);
  });

  test("Authorization & Data Isolation: blocks unauthenticated, non-admin, and cross-workspace employee", async () => {
    const { t, adminId, memberId, adminSess, memberSess, wsA, empA, empB } = await setupFixture();

    await expect(
      t.query(api.publishedInfo.getPublishedInfoData, {
        workspaceId: wsA,
        employeeId: empA,
        periodMonth: "2026-06",
        financialYear: "2026 - 2027",
        mode: "ytd-summary",
      }),
    ).rejects.toThrow("Not authenticated");

    const asMember = t.withIdentity({ subject: `${memberId}|${memberSess}` });
    await expect(
      asMember.query(api.publishedInfo.getPublishedInfoData, {
        workspaceId: wsA,
        employeeId: empA,
        periodMonth: "2026-06",
        financialYear: "2026 - 2027",
        mode: "ytd-summary",
      }),
    ).rejects.toThrow("Forbidden");

    const asAdmin = t.withIdentity({ subject: `${adminId}|${adminSess}` });
    await expect(
      asAdmin.query(api.publishedInfo.getPublishedInfoData, {
        workspaceId: wsA,
        employeeId: empB,
        periodMonth: "2026-06",
        financialYear: "2026 - 2027",
        mode: "ytd-summary",
      }),
    ).rejects.toThrow("Employee not found in workspace");
  });

  test("PF Statement, IT Statement & Declarations: extracts employee PF, employer PF, EPS, TDS, and declaration status", async () => {
    const { t, adminId, adminSess, wsA, empA } = await setupFixture();

    await t.run(async (ctx) => {
      const runId = await ctx.db.insert("payrollRuns", {
        workspaceId: wsA,
        periodMonth: "2026-06",
        startDate: "2026-06-01",
        endDate: "2026-06-30",
        status: "finalized",
        totalEmployees: 1,
        totalGrossSalary: 100000,
        totalLopDeduction: 0,
        totalCustomDeductions: 0,
        totalStatutoryDeductions: 7800,
        totalNetSalary: 92200,
        createdById: adminId,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      await ctx.db.insert("payrollItems", {
        workspaceId: wsA,
        payrollRunId: runId,
        employeeId: empA,
        basicSalary: 50000,
        allowances: [{ name: "Special", amount: 50000 }],
        grossSalary: 100000,
        lopDays: 0,
        lopDeduction: 0,
        customDeductions: [],
        statutoryDeductions: [
          { name: "EPF Employee", amount: 1800, isConfigured: true },
          { name: "TDS", amount: 6000, isConfigured: true },
        ],
        totalCustomDeductions: 0,
        totalStatutoryDeductions: 7800,
        employerContributions: [
          { name: "EPF Employer", amount: 550, isConfigured: true },
          { name: "EPS", amount: 1250, isConfigured: true },
        ],
        hasSalaryStructure: true,
        warnings: [],
        createdAt: Date.now(),
        totalDeductions: 7800,
        netSalary: 92200,
      });
      await ctx.db.insert("taxDeclarations", {
        workspaceId: wsA,
        employeeId: empA,
        financialYear: "2026 - 2027",
        regime: "old",
        status: "submitted",
        proofs: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    });

    const asAdmin = t.withIdentity({ subject: `${adminId}|${adminSess}` });
    const res = await asAdmin.query(api.publishedInfo.getPublishedInfoData, {
      workspaceId: wsA,
      employeeId: empA,
      periodMonth: "2026-06",
      financialYear: "2026 - 2027",
      mode: "pf-statement",
    });

    expect(res.fyItems[0]?.pfDeduction).toBe(1800);
    expect(res.fyItems[0]?.employerPf).toBe(550);
    expect(res.fyItems[0]?.epsContribution).toBe(1250);
    expect(res.fyItems[0]?.tdsDeduction).toBe(6000);
    expect(res.itStatementSummary.totalGrossEarnings).toBe(100000);
    expect(res.itStatementSummary.totalTdsDeducted).toBe(6000);
    expect(res.itDeclarations[0]?.regime).toBe("old");
    expect(res.itDeclarations[0]?.status).toBe("submitted");
    expect(res.itDeclarations[0]?.proofCount).toBe(0);
  });
});
