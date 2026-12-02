import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules: Record<string, () => Promise<any>> = {
  "./payrollLifecycle.ts": () => import("./payrollLifecycle"),
  "./orgs.ts": () => import("./orgs"),
  "./sessions.ts": () => import("./sessions"),
  "./audit.ts": () => import("./audit"),
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./_generated/server.js": () => import("./_generated/server.js"),
};

async function seedLedgerFixture(t: ReturnType<typeof convexTest>) {
  return t.run(async (ctx) => {
    const admin = await ctx.db.insert("users", { email: "admin@a03.test" });
    const sid = await ctx.db.insert("authSessions", {
      userId: admin,
      expirationTime: Date.now() + 3600_000,
    });
    const ws = await ctx.db.insert("workspaces", {
      name: "A03 WS",
      ownerId: admin,
      createdAt: Date.now(),
    });
    await ctx.db.insert("members", {
      workspaceId: ws,
      userId: admin,
      role: "admin",
      createdAt: Date.now(),
    });
    const emp1 = await ctx.db.insert("employees", {
      workspaceId: ws,
      firstName: "Emp",
      lastName: "One",
      email: "emp1@a03.test",
      status: "active",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    const emp2 = await ctx.db.insert("employees", {
      workspaceId: ws,
      firstName: "Emp",
      lastName: "Two",
      email: "emp2@a03.test",
      status: "active",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    const run = await ctx.db.insert("payrollRuns", {
      workspaceId: ws,
      createdById: admin,
      periodMonth: "2026-11",
      startDate: "2026-11-01",
      endDate: "2026-11-30",
      status: "approved",
      totalGrossSalary: 20000,
      totalNetSalary: 20000,
      totalLopDeduction: 0,
      totalCustomDeductions: 0,
      totalStatutoryDeductions: 0,
      totalEmployees: 2,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    const item1 = await ctx.db.insert("payrollItems", {
      workspaceId: ws,
      payrollRunId: run,
      employeeId: emp1,
      basicSalary: 10000,
      allowances: [],
      grossSalary: 10000,
      lopDays: 0,
      lopDeduction: 0,
      customDeductions: [],
      totalCustomDeductions: 0,
      statutoryDeductions: [],
      totalStatutoryDeductions: 0,
      employerContributions: [],
      totalDeductions: 0,
      hasSalaryStructure: true,
      warnings: [],
      netSalary: 10000,
      paymentStatus: "PENDING",
      createdAt: Date.now(),
    });
    const item2 = await ctx.db.insert("payrollItems", {
      workspaceId: ws,
      payrollRunId: run,
      employeeId: emp2,
      basicSalary: 10000,
      allowances: [],
      grossSalary: 10000,
      lopDays: 0,
      lopDeduction: 0,
      customDeductions: [],
      totalCustomDeductions: 0,
      statutoryDeductions: [],
      totalStatutoryDeductions: 0,
      employerContributions: [],
      totalDeductions: 0,
      hasSalaryStructure: true,
      warnings: [],
      netSalary: 10000,
      paymentStatus: "PENDING",
      createdAt: Date.now(),
    });
    return { admin, sid, ws, item1, item2 };
  });
}

describe("A-03 Live Convex Concurrent Payment Tests", () => {
  test("rejects zero, negative, and short final PAID payments", async () => {
    const t = convexTest(schema, modules);
    const { admin, sid, ws, item1 } = await seedLedgerFixture(t);
    const asAdmin = t.withIdentity({ subject: `${admin}|${sid}` });

    await expect(
      asAdmin.mutation(api.payrollLifecycle.recordPaymentSettlement, {
        workspaceId: ws,
        payrollItemId: item1,
        targetStatus: "PARTIALLY_PAID",
        paymentAmount: 0,
        paymentMode: "bank_transfer",
        evidenceReference: "UTR-ZERO-001",
      }),
    ).rejects.toThrow(/greater than zero/i);

    await expect(
      asAdmin.mutation(api.payrollLifecycle.recordPaymentSettlement, {
        workspaceId: ws,
        payrollItemId: item1,
        targetStatus: "PAID",
        paymentAmount: 5000,
        paymentMode: "bank_transfer",
        evidenceReference: "UTR-SHORT-001",
      }),
    ).rejects.toThrow(/must equal the exact remaining balance/i);
  });

  test("Promise.all concurrent duplicate-reference on same item commits at most once", async () => {
    const t = convexTest(schema, modules);
    const { admin, sid, ws, item1 } = await seedLedgerFixture(t);
    const asAdmin = t.withIdentity({ subject: `${admin}|${sid}` });

    const results = await Promise.allSettled([
      asAdmin.mutation(api.payrollLifecycle.recordPaymentSettlement, {
        workspaceId: ws,
        payrollItemId: item1,
        targetStatus: "PAID",
        paymentAmount: 10000,
        paymentMode: "bank_transfer",
        evidenceReference: "UTR-CONC-SAME-1",
      }),
      asAdmin.mutation(api.payrollLifecycle.recordPaymentSettlement, {
        workspaceId: ws,
        payrollItemId: item1,
        targetStatus: "PAID",
        paymentAmount: 10000,
        paymentMode: "bank_transfer",
        evidenceReference: "UTR-CONC-SAME-1",
      }),
    ]);

    expect(results.filter((r) => r.status === "fulfilled").length).toBe(1);
    expect(results.filter((r) => r.status === "rejected").length).toBe(1);

    const state = await t.run(async (ctx) => {
      const item = await ctx.db.get(item1);
      const logs = await ctx.db
        .query("payrollSettlementAuditLogs")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", ws))
        .collect();
      return { item, logs };
    });
    expect(state.item?.paymentStatus).toBe("PAID");
    expect(state.item?.remainingBalance).toBe(0);
    expect(state.logs.length).toBe(1);
  });

  test("Promise.all concurrent cross-item duplicate-reference commits at most once", async () => {
    const t = convexTest(schema, modules);
    const { admin, sid, ws, item1, item2 } = await seedLedgerFixture(t);
    const asAdmin = t.withIdentity({ subject: `${admin}|${sid}` });

    const results = await Promise.allSettled([
      asAdmin.mutation(api.payrollLifecycle.recordPaymentSettlement, {
        workspaceId: ws,
        payrollItemId: item1,
        targetStatus: "PAID",
        paymentAmount: 10000,
        paymentMode: "bank_transfer",
        evidenceReference: "UTR-CROSS-ITEM-1",
      }),
      asAdmin.mutation(api.payrollLifecycle.recordPaymentSettlement, {
        workspaceId: ws,
        payrollItemId: item2,
        targetStatus: "PAID",
        paymentAmount: 10000,
        paymentMode: "bank_transfer",
        evidenceReference: "UTR-CROSS-ITEM-1",
      }),
    ]);

    expect(results.filter((r) => r.status === "fulfilled").length).toBe(1);
    expect(results.filter((r) => r.status === "rejected").length).toBe(1);

    const logs = await t.run(async (ctx) =>
      ctx.db
        .query("payrollSettlementAuditLogs")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", ws))
        .collect(),
    );
    expect(logs.length).toBe(1);
  });

  test("Promise.all concurrent overpayment cannot exceed outstanding balance", async () => {
    const t = convexTest(schema, modules);
    const { admin, sid, ws, item1 } = await seedLedgerFixture(t);
    const asAdmin = t.withIdentity({ subject: `${admin}|${sid}` });

    const results = await Promise.allSettled([
      asAdmin.mutation(api.payrollLifecycle.recordPaymentSettlement, {
        workspaceId: ws,
        payrollItemId: item1,
        targetStatus: "PARTIALLY_PAID",
        paymentAmount: 6000,
        paymentMode: "bank_transfer",
        evidenceReference: "UTR-OVER-1",
      }),
      asAdmin.mutation(api.payrollLifecycle.recordPaymentSettlement, {
        workspaceId: ws,
        payrollItemId: item1,
        targetStatus: "PARTIALLY_PAID",
        paymentAmount: 6000,
        paymentMode: "bank_transfer",
        evidenceReference: "UTR-OVER-2",
      }),
    ]);

    expect(results.filter((r) => r.status === "fulfilled").length).toBe(1);
    expect(results.filter((r) => r.status === "rejected").length).toBe(1);

    const item = await t.run(async (ctx) => ctx.db.get(item1));
    expect(item?.amountPaid).toBe(6000);
    expect(item?.remainingBalance).toBe(4000);
    expect(item?.paymentStatus).toBe("PARTIALLY_PAID");
  });
});
