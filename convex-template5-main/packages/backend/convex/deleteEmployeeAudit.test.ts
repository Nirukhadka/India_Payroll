/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules: Record<string, () => Promise<any>> =
  typeof (import.meta as any).glob === "function"
    ? (import.meta as any).glob(["./**/*.*s", "!./**/*.test.*"])
    : {
        "./audit.ts": () => import("./audit"),
        "./employees.ts": () => import("./employees"),
        "./orgs.ts": () => import("./orgs"),
        "./schema.ts": () => import("./schema"),
        "./attendance.ts": () => import("./attendance"),
        "./_generated/api.js": () => import("./_generated/api.js"),
        "./_generated/server.js": () => import("./_generated/server.js"),
      };

describe("Delete Employee — api.employees.remove Audit", () => {
  test("enforces auth, admin RBAC, cross-workspace isolation, idempotent soft-delete, history preservation, and audit logging", async () => {
    const t = convexTest(schema, modules);

    const adminId = await t.run(async (ctx) =>
      ctx.db.insert("users", { name: "Admin", email: "admin@test.com" }),
    );
    const memberId = await t.run(async (ctx) =>
      ctx.db.insert("users", { name: "Member", email: "member@test.com" }),
    );

    const wsA = await t.run(async (ctx) =>
      ctx.db.insert("workspaces", {
        name: "Workspace A",
        ownerId: adminId,
        createdAt: Date.now(),
      }),
    );
    const wsB = await t.run(async (ctx) =>
      ctx.db.insert("workspaces", {
        name: "Workspace B",
        ownerId: adminId,
        createdAt: Date.now(),
      }),
    );

    await t.run(async (ctx) => {
      await ctx.db.insert("members", {
        workspaceId: wsA,
        userId: adminId,
        role: "admin",
        status: "active",
        createdAt: Date.now(),
      });
      await ctx.db.insert("members", {
        workspaceId: wsA,
        userId: memberId,
        role: "member",
        status: "active",
        createdAt: Date.now(),
      });
      await ctx.db.insert("members", {
        workspaceId: wsB,
        userId: adminId,
        role: "admin",
        status: "active",
        createdAt: Date.now(),
      });
    });

    const empId = await t.run(async (ctx) =>
      ctx.db.insert("employees", {
        workspaceId: wsA,
        firstName: "Test",
        lastName: "Deletee",
        email: "deletee@test.com",
        status: "active",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }),
    );

    // Insert historical attendance record
    const attendanceId = await t.run(async (ctx) =>
      ctx.db.insert("attendance", {
        workspaceId: wsA,
        employeeId: empId,
        date: "2026-03-01",
        status: "present",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }),
    );

    // 1. Unauthenticated removal is rejected
    await expect(
      t.mutation(api.employees.remove, { workspaceId: wsA, employeeId: empId }),
    ).rejects.toThrow("Not authenticated");

    // 2. Non-admin member removal is rejected
    const asMember = t.withIdentity({ subject: memberId });
    await expect(
      asMember.mutation(api.employees.remove, { workspaceId: wsA, employeeId: empId }),
    ).rejects.toThrow();

    // 3. Cross-workspace employee removal is rejected
    const asAdmin = t.withIdentity({ subject: adminId });
    await expect(
      asAdmin.mutation(api.employees.remove, { workspaceId: wsB, employeeId: empId }),
    ).rejects.toThrow();

    // 4. Admin soft-deletes employee
    await asAdmin.mutation(api.employees.remove, { workspaceId: wsA, employeeId: empId });

    // 5. Duplicate removal is idempotent
    await asAdmin.mutation(api.employees.remove, { workspaceId: wsA, employeeId: empId });

    // 6. Active employee list excludes removed employee
    const activeList = await asAdmin.query(api.employees.list, { workspaceId: wsA });
    expect(activeList.find((e: any) => e._id === empId)).toBeUndefined();

    // 7. Soft-deleted record, attendance history, and audit log are preserved
    const softDeletedEmp = await t.run(async (ctx) => ctx.db.get(empId));
    expect(softDeletedEmp?.isRemoved).toBe(true);
    expect(softDeletedEmp?.status).toBe("inactive");
    expect(typeof softDeletedEmp?.removedAt).toBe("number");

    const preservedAttendance = await t.run(async (ctx) => ctx.db.get(attendanceId));
    expect(preservedAttendance).not.toBeNull();
    expect(preservedAttendance?.status).toBe("present");

    const logs = await t.run(async (ctx) => ctx.db.query("auditLogs").collect());
    expect(logs.some((l) => l.action === "employee.remove")).toBe(true);
  });
});
