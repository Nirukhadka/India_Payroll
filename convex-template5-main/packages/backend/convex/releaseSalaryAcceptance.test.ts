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
      email: "admin1@relsal.test",
      name: "Admin One",
    });
    const empUser = await ctx.db.insert("users", {
      email: "emp@relsal.test",
      name: "Employee User",
    });
    const otherAdmin = await ctx.db.insert("users", {
      email: "other@relsal2.test",
      name: "Other Admin",
    });

    const orgA = await ctx.db.insert("workspaces", {
      name: "RelSal Test Org",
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
      lastName: "Release",
      email: "emp@relsal.test",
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

describe("Release Salary Functional Acceptance", () => {
  it("releases held salary, enforces RBAC & workspace isolation, and writes audit log", async () => {
    const t = convexTest(schema, modules);
    const env = await setupWorkspace(t);

    const asAdmin1 = t.withIdentity({ subject: env.admin1 });
    const asEmp = t.withIdentity({ subject: env.empUser });
    const asOther = t.withIdentity({ subject: env.otherAdmin });

    const stopId = await asAdmin1.mutation(api.payrollInputsBatch2.addStopSalary, {
      workspaceId: env.orgA,
      employeeId: env.emp1,
      periodMonth: "2026-11",
      reason: "Pending clearance",
    });

    // Non-admin & cross-workspace blocked
    await expect(
      asEmp.mutation(api.payrollInputsBatch2.releaseStopSalary, {
        workspaceId: env.orgA,
        id: stopId,
        releasedMonth: "2026-11",
        releasedReason: "Unauthorized",
      }),
    ).rejects.toThrow();

    await expect(
      asOther.mutation(api.payrollInputsBatch2.releaseStopSalary, {
        workspaceId: env.orgB,
        id: stopId,
        releasedMonth: "2026-11",
        releasedReason: "Cross workspace",
      }),
    ).rejects.toThrow();

    // Release held salary
    await asAdmin1.mutation(api.payrollInputsBatch2.releaseStopSalary, {
      workspaceId: env.orgA,
      id: stopId,
      releasedMonth: "2026-11",
      releasedReason: "Clearance completed",
    });

    const list = await asAdmin1.query(api.payrollInputsBatch2.listStopSalary, {
      workspaceId: env.orgA,
      periodMonth: "2026-11",
    });
    expect(list[0].status).toBe("released");

    await t.run(async (ctx) => {
      const audits = await ctx.db
        .query("auditLogs")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", env.orgA))
        .collect();
      expect(audits.length).toBeGreaterThanOrEqual(2);
    });
  });
});
