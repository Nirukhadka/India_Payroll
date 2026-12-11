import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules: Record<string, () => Promise<unknown>> = {
  "./payrollInputsBatch2.ts": () => import("./payrollInputsBatch2"),
  "./orgs.ts": () => import("./orgs"),
  "./auditLog.ts": () => import("./auditLog"),
  "./sessions.ts": () => import("./sessions"),
  "./_generated/api.ts": () => import("./_generated/api"),
  "./_generated/server.ts": () => import("./_generated/server"),
};

async function setupWorkspace(t: ReturnType<typeof convexTest>) {
  return await t.run(async (ctx) => {
    const now = Date.now();
    const admin1 = await ctx.db.insert("users", {
      email: "admin1@resettle.test",
      name: "Admin One",
    });
    const empUser = await ctx.db.insert("users", {
      email: "emp@resettle.test",
      name: "Employee User",
    });
    const otherAdmin = await ctx.db.insert("users", {
      email: "other@resettle2.test",
      name: "Other Admin",
    });

    const orgA = await ctx.db.insert("workspaces", {
      name: "Resettle Test Org",
      ownerId: admin1,
      createdAt: now,
    });
    const orgB = await ctx.db.insert("workspaces", {
      name: "Other Org",
      ownerId: otherAdmin,
      createdAt: now,
    });

    await ctx.db.insert("members", {
      userId: admin1,
      workspaceId: orgA,
      role: "admin",
      status: "active",
      createdAt: now,
    });
    await ctx.db.insert("members", {
      userId: empUser,
      workspaceId: orgA,
      role: "employee",
      status: "active",
      createdAt: now,
    });
    await ctx.db.insert("members", {
      userId: otherAdmin,
      workspaceId: orgB,
      role: "admin",
      status: "active",
      createdAt: now,
    });

    const emp1 = await ctx.db.insert("employees", {
      workspaceId: orgA,
      userId: empUser,
      firstName: "Synthetic",
      lastName: "Resettle",
      email: "emp@resettle.test",
      department: "Engineering",
      designation: "Engineer",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });

    const sAdmin = await ctx.db.insert("authSessions", {
      userId: admin1,
      expirationTime: now + 86400_000,
    });
    const sEmp = await ctx.db.insert("authSessions", {
      userId: empUser,
      expirationTime: now + 86400_000,
    });
    const sOther = await ctx.db.insert("authSessions", {
      userId: otherAdmin,
      expirationTime: now + 86400_000,
    });

    return {
      admin1: `${admin1}|${sAdmin}`,
      empUser: `${empUser}|${sEmp}`,
      otherAdmin: `${otherAdmin}|${sOther}`,
      orgA,
      orgB,
      emp1,
    };
  });
}

describe("Resettlement Functional Acceptance", () => {
  it("validates reason/date, creates, lists, deletes resettlements with RBAC, isolation & audit", async () => {
    const t = convexTest(schema, modules);
    const env = await setupWorkspace(t);

    const asAdmin1 = t.withIdentity({ subject: env.admin1 });
    const asEmp = t.withIdentity({ subject: env.empUser });
    const asOther = t.withIdentity({ subject: env.otherAdmin });

    // Missing reason blocked
    await expect(
      asAdmin1.mutation(api.payrollInputsBatch2.addResettlement, {
        workspaceId: env.orgA,
        employeeId: env.emp1,
        payoutMonth: "2026-11",
        resettlementDate: "2026-11-30",
        reason: "   ",
      }),
    ).rejects.toThrow(/Resettlement Date and Reason are required/i);

    // Create resettlement
    const resId = await asAdmin1.mutation(api.payrollInputsBatch2.addResettlement, {
      workspaceId: env.orgA,
      employeeId: env.emp1,
      payoutMonth: "2026-11",
      resettlementDate: "2026-11-30",
      reason: "Post-exit leave encashment correction",
    });
    expect(resId).toBeTruthy();

    // List resettlements
    const list = await asAdmin1.query(api.payrollInputsBatch2.listResettlements, {
      workspaceId: env.orgA,
    });
    expect(list).toHaveLength(1);
    expect(list[0].reason).toBe("Post-exit leave encashment correction");

    // RBAC & cross-workspace isolation
    await expect(
      asEmp.mutation(api.payrollInputsBatch2.addResettlement, {
        workspaceId: env.orgA,
        employeeId: env.emp1,
        payoutMonth: "2026-11",
        resettlementDate: "2026-11-30",
        reason: "Unauthorized",
      }),
    ).rejects.toThrow();

    await expect(
      asOther.query(api.payrollInputsBatch2.listResettlements, {
        workspaceId: env.orgA,
      }),
    ).rejects.toThrow();

    // Delete resettlement
    await asAdmin1.mutation(api.payrollInputsBatch2.deleteResettlement, {
      workspaceId: env.orgA,
      id: resId,
    });
    const afterDelete = await asAdmin1.query(api.payrollInputsBatch2.listResettlements, {
      workspaceId: env.orgA,
    });
    expect(afterDelete).toHaveLength(0);

    await t.run(async (ctx) => {
      const audits = await ctx.db
        .query("auditLogs")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", env.orgA))
        .collect();
      expect(audits.some((a) => a.action === "payroll.resettlement_added")).toBe(true);
    });
  });
});
