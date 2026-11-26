import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules: Record<string, () => Promise<unknown>> = {
  "./attendance.ts": () => import("./attendance"),
  "./employees.ts": () => import("./employees"),
  "./orgs.ts": () => import("./orgs"),
  "./schema.ts": () => import("./schema"),
  "./auditLog.ts": () => import("./auditLog"),
  "./audit.ts": () => import("./audit"),
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./_generated/server.js": () => import("./_generated/server.js"),
};

describe("Admin Attendance Phase 4 Operations", () => {
  it("lists shift assignments and verifies assigned shifts", async () => {
    const t = convexTest(schema, modules);

    const userId = await t.run(async (ctx) => {
      return await ctx.db.insert("users", {
        name: "Admin User",
        email: "admin@indiapay.test",
      });
    });

    const workspaceId = await t.run(async (ctx) => {
      return await ctx.db.insert("workspaces", {
        name: "IndiaPay Dev",
        ownerId: userId,
        createdAt: Date.now(),
      });
    });

    await t.run(async (ctx) => {
      await ctx.db.insert("members", {
        workspaceId,
        userId,
        role: "admin",
        createdAt: Date.now(),
      });
    });

    const shiftId = await t.run(async (ctx) => {
      return await ctx.db.insert("shifts", {
        workspaceId,
        name: "Morning Shift",
        code: "MS",
        startTime: "06:00",
        endTime: "15:00",
        halfDayThresholdHours: 4,
        fullDayThresholdHours: 8,
        gracePeriodMinutes: 15,
        isOvernight: false,
        breakDeductionRule: "fixed_break",
        fixedBreakMinutes: 60,
        isDefault: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    });

    const empId = await t.run(async (ctx) => {
      return await ctx.db.insert("employees", {
        workspaceId,
        firstName: "Rohan",
        lastName: "Sharma",
        email: "rohan@indiapay.test",
        status: "active",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    });

    const asAdmin = t.withIdentity({ subject: userId });

    // Assign shift
    await asAdmin.mutation(api.attendance.assignShift, {
      workspaceId,
      employeeId: empId,
      shiftId,
      effectiveFrom: "2026-11-01",
      effectiveTo: "2026-11-30",
      createdById: userId,
    });

    // Query assignments
    const assignments = await asAdmin.query(api.attendance.listShiftAssignments, {
      workspaceId,
      month: "2026-11",
    });

    expect(assignments.length).toBeGreaterThan(0);
    expect(assignments[0].employeeId).toBe(empId);
    expect(assignments[0].shift?.code).toBe("MS");
  });

  it("lists exceptions and resolves missing punch via admin mutation", async () => {
    const t = convexTest(schema, modules);

    const userId = await t.run(async (ctx) => {
      return await ctx.db.insert("users", {
        name: "Admin User",
        email: "admin2@indiapay.test",
      });
    });

    const workspaceId = await t.run(async (ctx) => {
      return await ctx.db.insert("workspaces", {
        name: "IndiaPay Dev 2",
        ownerId: userId,
        createdAt: Date.now(),
      });
    });

    await t.run(async (ctx) => {
      await ctx.db.insert("members", {
        workspaceId,
        userId,
        role: "admin",
        createdAt: Date.now(),
      });
    });

    const empId = await t.run(async (ctx) => {
      return await ctx.db.insert("employees", {
        workspaceId,
        firstName: "Priya",
        lastName: "Verma",
        email: "priya@indiapay.test",
        status: "active",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    });

    const attId = await t.run(async (ctx) => {
      return await ctx.db.insert("attendance", {
        workspaceId,
        employeeId: empId,
        date: "2026-11-20",
        status: "absent",
        completionStatus: "missing_out",
        checkInTime: "09:05",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    });

    const asAdmin = t.withIdentity({ subject: userId });

    // List exceptions
    const exceptions = await asAdmin.query(api.attendance.listExceptionsAdmin, {
      workspaceId,
      startDate: "2026-11-01",
      endDate: "2026-11-30",
    });

    expect(exceptions.length).toBe(1);
    expect(exceptions[0].exceptionType).toBe("missing_out");
    expect(exceptions[0].status).toBe("unresolved");

    // Resolve exception
    const resolveRes = await asAdmin.mutation(api.attendance.resolveExceptionAdmin, {
      workspaceId,
      attendanceId: attId,
      correctedStatus: "present",
      resolutionReason: "Swipe out confirmed by floor supervisor",
    });

    expect(resolveRes.success).toBe(true);

    // Verify resolved in DB
    const patchedAtt = await t.run(async (ctx) => {
      return await ctx.db.get(attId);
    });

    expect(patchedAtt?.status).toBe("present");
    expect(patchedAtt?.completionStatus).toBe("complete");
    expect(patchedAtt?.remarks).toContain("Swipe out confirmed");
  });

  it("handles attendance processing overview and safe execution run", async () => {
    const t = convexTest(schema, modules);

    const userId = await t.run(async (ctx) => {
      return await ctx.db.insert("users", {
        name: "Admin User",
        email: "admin3@indiapay.test",
      });
    });

    const workspaceId = await t.run(async (ctx) => {
      return await ctx.db.insert("workspaces", {
        name: "IndiaPay Dev 3",
        ownerId: userId,
        createdAt: Date.now(),
      });
    });

    await t.run(async (ctx) => {
      await ctx.db.insert("members", {
        workspaceId,
        userId,
        role: "admin",
        createdAt: Date.now(),
      });
    });

    await t.run(async (ctx) => {
      await ctx.db.insert("employees", {
        workspaceId,
        firstName: "Amit",
        lastName: "Patel",
        email: "amit@indiapay.test",
        status: "active",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    });

    const asAdmin = t.withIdentity({ subject: userId });

    const overviewBefore = await asAdmin.query(api.attendance.getProcessingOverview, {
      workspaceId,
      periodMonth: "2026-11",
    });

    expect(overviewBefore.totalActiveEmployees).toBe(1);

    const execRes = await asAdmin.mutation(api.attendance.executeAttendanceProcessing, {
      workspaceId,
      periodMonth: "2026-11",
      notes: "Pre-payroll audit closure",
    });

    expect(execRes.status).toBe("completed");
    expect(execRes.totalEmployees).toBe(1);

    const overviewAfter = await asAdmin.query(api.attendance.getProcessingOverview, {
      workspaceId,
      periodMonth: "2026-11",
    });

    expect(overviewAfter.recentRuns.length).toBe(1);
    expect(overviewAfter.recentRuns[0].status).toBe("completed");
  });
});
