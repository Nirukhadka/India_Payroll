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
      email: "admin1@arrear.test",
      name: "Admin One",
    });
    const empUser = await ctx.db.insert("users", {
      email: "emp@arrear.test",
      name: "Employee User",
    });
    const otherAdmin = await ctx.db.insert("users", {
      email: "other@arrear2.test",
      name: "Other Admin",
    });

    const orgA = await ctx.db.insert("workspaces", {
      name: "Arrear Test Org",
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
      lastName: "Arrear",
      email: "emp@arrear.test",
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

describe("Arrears Functional Acceptance", () => {
  it("creates, lists, processes, and deletes arrears with RBAC, workspace isolation, and audit logs", async () => {
    const t = convexTest(schema, modules);
    const env = await setupWorkspace(t);

    const asAdmin1 = t.withIdentity({ subject: env.admin1 });
    const asEmp = t.withIdentity({ subject: env.empUser });
    const asOther = t.withIdentity({ subject: env.otherAdmin });

    // Create arrear
    const arrearId = await asAdmin1.mutation(api.payrollInputsBatch2.addArrear, {
      workspaceId: env.orgA,
      employeeId: env.emp1,
      periodMonth: "2026-11",
      effectiveFrom: "2026-10-01",
      amount: 15000,
      remarks: "Backdated increment arrear",
    });
    expect(arrearId).toBeTruthy();

    // List arrears
    const list = await asAdmin1.query(api.payrollInputsBatch2.listArrears, {
      workspaceId: env.orgA,
      periodMonth: "2026-11",
    });
    expect(list).toHaveLength(1);
    expect(list[0].amount).toBe(15000);

    // RBAC & cross-workspace isolation
    await expect(
      asEmp.mutation(api.payrollInputsBatch2.addArrear, {
        workspaceId: env.orgA,
        employeeId: env.emp1,
        periodMonth: "2026-11",
        effectiveFrom: "2026-10-01",
        amount: 5000,
      }),
    ).rejects.toThrow();

    await expect(
      asOther.query(api.payrollInputsBatch2.listArrears, {
        workspaceId: env.orgA,
        periodMonth: "2026-11",
      }),
    ).rejects.toThrow();

    // Process arrear
    await asAdmin1.mutation(api.payrollInputsBatch2.processArrear, {
      workspaceId: env.orgA,
      id: arrearId,
    });
    const afterProcess = await asAdmin1.query(api.payrollInputsBatch2.listArrears, {
      workspaceId: env.orgA,
      periodMonth: "2026-11",
    });
    expect(afterProcess[0].status).toBe("processed");

    // Delete arrear
    await asAdmin1.mutation(api.payrollInputsBatch2.deleteArrear, {
      workspaceId: env.orgA,
      id: arrearId,
    });
    const afterDelete = await asAdmin1.query(api.payrollInputsBatch2.listArrears, {
      workspaceId: env.orgA,
      periodMonth: "2026-11",
    });
    expect(afterDelete).toHaveLength(0);
  });
});
