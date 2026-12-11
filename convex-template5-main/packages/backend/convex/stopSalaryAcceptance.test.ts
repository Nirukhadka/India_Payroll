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
      email: "admin1@stopsal.test",
      name: "Admin One",
    });
    const empUser = await ctx.db.insert("users", {
      email: "emp@stopsal.test",
      name: "Employee User",
    });
    const otherAdmin = await ctx.db.insert("users", {
      email: "other@stopsal2.test",
      name: "Other Admin",
    });

    const orgA = await ctx.db.insert("workspaces", {
      name: "StopSal Test Org",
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
      lastName: "Hold",
      email: "emp@stopsal.test",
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

describe("Stop Salary Processing Functional Acceptance", () => {
  it("stops and resumes salary processing, preserves active employment, and enforces RBAC, isolation & audit", async () => {
    const t = convexTest(schema, modules);
    const env = await setupWorkspace(t);

    const asAdmin1 = t.withIdentity({ subject: env.admin1 });
    const asEmp = t.withIdentity({ subject: env.empUser });
    const asOther = t.withIdentity({ subject: env.otherAdmin });

    // Stop salary
    const stopId = await asAdmin1.mutation(api.payrollInputsBatch2.addStopSalary, {
      workspaceId: env.orgA,
      employeeId: env.emp1,
      periodMonth: "2026-11",
      reason: "Notice period hold",
    });
    expect(stopId).toBeTruthy();

    // List stopped salaries
    const list = await asAdmin1.query(api.payrollInputsBatch2.listStopSalary, {
      workspaceId: env.orgA,
      periodMonth: "2026-11",
    });
    expect(list).toHaveLength(1);
    expect(list[0].reason).toBe("Notice period hold");

    // Employee remains active (not terminated)
    await t.run(async (ctx) => {
      const emp = await ctx.db.get(env.emp1);
      expect(emp?.status).toBe("active");
    });

    // RBAC & cross-workspace isolation
    await expect(
      asEmp.mutation(api.payrollInputsBatch2.addStopSalary, {
        workspaceId: env.orgA,
        employeeId: env.emp1,
        periodMonth: "2026-11",
        reason: "Unauthorized",
      }),
    ).rejects.toThrow();

    await expect(
      asOther.query(api.payrollInputsBatch2.listStopSalary, {
        workspaceId: env.orgA,
        periodMonth: "2026-11",
      }),
    ).rejects.toThrow();

    // Resume salary (delete stop entry)
    await asAdmin1.mutation(api.payrollInputsBatch2.deleteStopSalary, {
      workspaceId: env.orgA,
      id: stopId,
    });
    const afterResume = await asAdmin1.query(api.payrollInputsBatch2.listStopSalary, {
      workspaceId: env.orgA,
      periodMonth: "2026-11",
    });
    expect(afterResume).toHaveLength(0);

    // Audit logs
    await t.run(async (ctx) => {
      const audits = await ctx.db
        .query("auditLogs")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", env.orgA))
        .collect();
      expect(audits.some((a) => a.action === "payroll.stop_salary_added")).toBe(true);
      expect(audits.some((a) => a.action === "payroll.stop_salary_deleted")).toBe(true);
    });
  });
});
