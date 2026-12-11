import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules: Record<string, () => Promise<unknown>> = {
  "./lop.ts": () => import("./lop"),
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
      email: "admin1@lop.test",
      name: "Admin One",
    });
    const empUser = await ctx.db.insert("users", {
      email: "emp@lop.test",
      name: "Employee User",
    });
    const otherAdmin = await ctx.db.insert("users", {
      email: "other@lop2.test",
      name: "Other Admin",
    });

    const orgA = await ctx.db.insert("workspaces", {
      name: "LOP Test Org",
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
      lastName: "LOP",
      email: "emp@lop.test",
      department: "Operations",
      designation: "Associate",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("salaries", {
      workspaceId: orgA,
      employeeId: emp1,
      basicSalary: 18000,
      grossSalary: 30000,
      allowances: [{ name: "HRA", amount: 12000 }],
      deductions: [],
      effectiveDate: Date.UTC(2026, 0, 1),
      createdAt: now,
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

describe("Employee LOP Days Functional Acceptance", () => {
  it("adds, lists, deletes LOP entries by month, enforces RBAC & isolation, and calculates attendance LOP", async () => {
    const t = convexTest(schema, modules);
    const env = await setupWorkspace(t);

    const asAdmin1 = t.withIdentity({ subject: env.admin1 });
    const asEmp = t.withIdentity({ subject: env.empUser });
    const asOther = t.withIdentity({ subject: env.otherAdmin });

    // Add LOP entry
    const entryId = await asAdmin1.mutation(api.payrollInputsBatch2.addLopEntry, {
      workspaceId: env.orgA,
      employeeId: env.emp1,
      periodMonth: "2026-11",
      lopType: "lop",
      days: 2,
      remarks: "Unapproved absence",
    });
    expect(entryId).toBeTruthy();

    // List by month
    const entries = await asAdmin1.query(api.payrollInputsBatch2.listLopEntries, {
      workspaceId: env.orgA,
      periodMonth: "2026-11",
    });
    expect(entries).toHaveLength(1);
    expect(entries[0].days).toBe(2);

    // RBAC & cross-workspace isolation
    await expect(
      asEmp.mutation(api.payrollInputsBatch2.addLopEntry, {
        workspaceId: env.orgA,
        employeeId: env.emp1,
        periodMonth: "2026-11",
        lopType: "lop",
        days: 1,
      }),
    ).rejects.toThrow();

    await expect(
      asOther.query(api.payrollInputsBatch2.listLopEntries, {
        workspaceId: env.orgA,
        periodMonth: "2026-11",
      }),
    ).rejects.toThrow();

    // Delete LOP entry
    await asAdmin1.mutation(api.payrollInputsBatch2.deleteLopEntry, {
      workspaceId: env.orgA,
      id: entryId,
    });
    const afterDelete = await asAdmin1.query(api.payrollInputsBatch2.listLopEntries, {
      workspaceId: env.orgA,
      periodMonth: "2026-11",
    });
    expect(afterDelete).toHaveLength(0);

    // Attendance-based calculateLOP
    const lopCalc = await asAdmin1.query(api.lop.calculateLOP, {
      workspaceId: env.orgA,
      startDate: "2026-11-01",
      endDate: "2026-11-30",
      daysInPeriod: 30,
    });
    expect(lopCalc).toBeTruthy();
  });
});
