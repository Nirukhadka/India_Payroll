import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules: Record<string, () => Promise<any>> =
  typeof (import.meta as any).glob === "function"
    ? (import.meta as any).glob(["./**/*.*s", "!./**/*.test.*"])
    : {
        "./dashboard.ts": () => import("./dashboard"),
        "./employees.ts": () => import("./employees"),
        "./leaves.ts": () => import("./leaves"),
        "./orgs.ts": () => import("./orgs"),
        "./schema.ts": () => import("./schema"),
        "./auditLog.ts": () => import("./auditLog"),
        "./audit.ts": () => import("./audit"),
        "./auth.config.ts": () => import("./auth.config"),
        "./auth.ts": () => import("./auth"),
        "./devAccounts.ts": () => import("./devAccounts"),
        "./devAccountsMutation.ts": () => import("./devAccountsMutation"),
        "./_generated/api.js": () => import("./_generated/api.js"),
        "./_generated/server.js": () => import("./_generated/server.js"),
      };

const as = (userId: Id<"users">) => ({
  subject: userId,
  issuer: "https://auth.indiapaypayroll.com",
});

describe("Admin Operations Dashboard Backend Unit Tests", () => {
  test("1. Enforces admin RBAC on adminOperations query", async () => {
    const t = convexTest(schema, modules);

    const now = Date.now();
    const { wsId, memberId } = await t.run(async (ctx) => {
      const u1 = await ctx.db.insert("users", {
        name: "Dev Owner",
        email: "owner@company.com",
      });
      const ws = await ctx.db.insert("workspaces", {
        name: "Test Workspace",
        ownerId: u1,
        createdAt: now,
      });
      const u2 = await ctx.db.insert("users", {
        name: "Dev Normal Employee",
        email: "employee@company.com",
      });
      await ctx.db.insert("members", {
        userId: u2,
        workspaceId: ws,
        role: "member",
        createdAt: now,
      });
      return { wsId: ws, memberId: u2 };
    });

    const asMember = t.withIdentity(as(memberId));
    await expect(
      asMember.query(api.dashboard.adminOperations, { workspaceId: wsId }),
    ).rejects.toThrow();
  });

  test("2. Calculates active headcount, today's attendance, pending approvals and audit logs accurately", async () => {
    const t = convexTest(schema, modules);

    const now = Date.now();
    const todayStr = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(now));

    const { wsId, adminId } = await t.run(async (ctx) => {
      const admin = await ctx.db.insert("users", {
        name: "Dev Admin",
        email: "admin@company.com",
      });
      const ws = await ctx.db.insert("workspaces", {
        name: "Operations Test Workspace",
        ownerId: admin,
        createdAt: now,
      });
      await ctx.db.insert("members", {
        userId: admin,
        workspaceId: ws,
        role: "admin",
        createdAt: now,
      });

      // Active employees
      const e1 = await ctx.db.insert("employees", {
        workspaceId: ws,
        firstName: "Aarav",
        lastName: "Sharma",
        email: "aarav@company.com",
        status: "active",
        createdAt: now,
        updatedAt: now,
      });
      const e2 = await ctx.db.insert("employees", {
        workspaceId: ws,
        firstName: "Diya",
        lastName: "Patel",
        email: "diya@company.com",
        status: "active",
        createdAt: now,
        updatedAt: now,
      });
      // Inactive employee (should not be counted in active headcount)
      await ctx.db.insert("employees", {
        workspaceId: ws,
        firstName: "Rohan",
        lastName: "Verma",
        email: "rohan@company.com",
        status: "inactive",
        createdAt: now,
        updatedAt: now,
      });

      // Attendance records for today
      // e1 is present
      await ctx.db.insert("attendance", {
        workspaceId: ws,
        employeeId: e1,
        date: todayStr,
        status: "present",
        createdAt: now,
        updatedAt: now,
      });
      // e2 is on paid_leave
      await ctx.db.insert("attendance", {
        workspaceId: ws,
        employeeId: e2,
        date: todayStr,
        status: "paid_leave",
        createdAt: now,
        updatedAt: now,
      });

      // Pending leave request for e1
      await ctx.db.insert("leaveRequests", {
        workspaceId: ws,
        employeeId: e1,
        leaveType: "casual",
        startDate: "2026-12-01",
        endDate: "2026-12-02",
        daysCount: 2,
        reason: "Personal travel",
        status: "pending",
        createdAt: now,
        updatedAt: now,
      });

      // Pending comp-off request for e2
      await ctx.db.insert("compOffRequests", {
        workspaceId: ws,
        employeeId: e2,
        workDate: "2026-11-20",
        daysCount: 1,
        reason: "Weekend deployment support",
        status: "pending",
        createdAt: now,
        updatedAt: now,
      });

      // Audit log entry
      await ctx.db.insert("auditLogs", {
        workspaceId: ws,
        userId: admin,
        action: "payroll.run_calculated",
        meta: { periodMonth: "2026-11" },
        at: now,
      });

      return { wsId: ws, adminId: admin };
    });

    const asAdmin = t.withIdentity(as(adminId));
    const res = await asAdmin.query(api.dashboard.adminOperations, {
      workspaceId: wsId,
    });

    expect(res).not.toBeNull();
    expect(res!.activeEmployeesCount).toBe(2);
    expect(res!.todayDate).toBe(todayStr);
    expect(res!.todayAttendance.present).toBe(1);
    expect(res!.todayAttendance.onLeave).toBe(1);
    expect(res!.todayAttendance.absent).toBe(0);
    expect(res!.pendingLeavesCount).toBe(1);
    expect(res!.pendingLeaves[0]!.employeeName).toBe("Aarav Sharma");
    expect(res!.pendingCompOffsCount).toBe(1);
    expect(res!.pendingCompOffs[0]!.employeeName).toBe("Diya Patel");
    expect(res!.totalPendingApprovals).toBe(2);
    expect(res!.recentActivity.length).toBe(1);
    expect(res!.recentActivity[0]!.action).toBe("payroll.run_calculated");
  });
});
