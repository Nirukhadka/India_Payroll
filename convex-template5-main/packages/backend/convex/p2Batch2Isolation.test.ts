import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules: Record<string, () => Promise<unknown>> = {
  "./workflowOperations.ts": () => import("./workflowOperations"),
  "./delegates.ts": () => import("./delegates"),
  "./attendance.ts": () => import("./attendance"),
  "./orgs.ts": () => import("./orgs"),
  "./auditLog.ts": () => import("./auditLog"),
  "./audit.ts": () => import("./audit"),
  "./notifications.ts": () => import("./notifications"),
  "./counters.ts": () => import("./counters"),
  "./schema.ts": () => import("./schema"),
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./_generated/server.js": () => import("./_generated/server.js"),
};

describe("P2 Batch 2: Workflow RBAC, Delegate Isolation & Shift Privacy (WF-001, NEW-007, NEW-008)", () => {
  it("WF-001: enforces admin-only access on workflow admin queries and workspace-scopes onboarding tasks", async () => {
    const t = convexTest(schema, modules);
    const now = Date.now();

    const { adminA, empAUser, adminB, orgA, empBId } = await t.run(async (ctx) => {
      const aA = await ctx.db.insert("users", { name: "Admin A", email: "aa@orga.test" });
      const eA = await ctx.db.insert("users", { name: "Emp A", email: "ea@orga.test" });
      const aB = await ctx.db.insert("users", { name: "Admin B", email: "ab@orgb.test" });

      const wA = await ctx.db.insert("workspaces", { name: "Org A", ownerId: aA, createdAt: now });
      const wB = await ctx.db.insert("workspaces", { name: "Org B", ownerId: aB, createdAt: now });

      await ctx.db.insert("members", { workspaceId: wA, userId: aA, role: "admin", status: "active", createdAt: now });
      await ctx.db.insert("members", { workspaceId: wA, userId: eA, role: "member", status: "active", createdAt: now });
      await ctx.db.insert("members", { workspaceId: wB, userId: aB, role: "admin", status: "active", createdAt: now });

      const empB = await ctx.db.insert("employees", {
        workspaceId: wB,
        firstName: "Bob",
        lastName: "B",
        email: "bob@orgb.test",
        joiningDate: "2026-01-01",
        status: "active",
        createdAt: now,
        updatedAt: now,
      });

      await ctx.db.insert("onboardingTasks", {
        workspaceId: wB,
        employeeId: empB,
        taskName: "Org B Secret Onboarding",
        category: "IT",
        dueDate: "2026-02-01",
        status: "pending",
        createdAt: now,
        updatedAt: now,
      });

      return { adminA: aA, empAUser: eA, adminB: aB, orgA: wA, empBId: empB };
    });

    const asAdminA = t.withIdentity({ subject: adminA });
    const asEmpA = t.withIdentity({ subject: empAUser });
    const asAdminB = t.withIdentity({ subject: adminB });

    // Negative: Ordinary member rejected on all admin workflow queries
    await expect(asEmpA.query(api.workflowOperations.listLeaveCancelRequests, { workspaceId: orgA })).rejects.toThrow(/Forbidden/);
    await expect(asEmpA.query(api.workflowOperations.listHelpDeskTicketsAdmin, { workspaceId: orgA })).rejects.toThrow(/Forbidden/);
    await expect(asEmpA.query(api.workflowOperations.listOnboardingTasks, { workspaceId: orgA })).rejects.toThrow(/Forbidden/);
    await expect(asEmpA.query(api.workflowOperations.listConfirmations, { workspaceId: orgA })).rejects.toThrow(/Forbidden/);
    await expect(asEmpA.query(api.workflowOperations.listAllDelegatesAdmin, { workspaceId: orgA })).rejects.toThrow(/Forbidden/);

    // Negative: Cross-tenant Admin B rejected
    await expect(asAdminB.query(api.workflowOperations.listLeaveCancelRequests, { workspaceId: orgA })).rejects.toThrow(/Forbidden/);
    await expect(asAdminB.query(api.workflowOperations.listOnboardingTasks, { workspaceId: orgA })).rejects.toThrow(/Forbidden/);

    // Positive: Admin A succeeds
    const res = await asAdminA.query(api.workflowOperations.listLeaveCancelRequests, { workspaceId: orgA });
    expect(Array.isArray(res)).toBe(true);

    // Cross-tenant employeeId filter on listOnboardingTasks returns [] (never leaks Org B task)
    const tasks = await asAdminA.query(api.workflowOperations.listOnboardingTasks, {
      workspaceId: orgA,
      employeeId: empBId,
    });
    expect(tasks).toEqual([]);
  });

  it("NEW-007: blocks cross-tenant delegate assignment and allows same-workspace delegation", async () => {
    const t = convexTest(schema, modules);
    const now = Date.now();

    const { empA1User, orgA, empA2Id, empBId } = await t.run(async (ctx) => {
      const aA = await ctx.db.insert("users", { name: "Admin A", email: "aa@orga.test" });
      const uA1 = await ctx.db.insert("users", { name: "Emp A1", email: "ea1@orga.test" });
      const uA2 = await ctx.db.insert("users", { name: "Emp A2", email: "ea2@orga.test" });
      const aB = await ctx.db.insert("users", { name: "Admin B", email: "ab@orgb.test" });

      const wA = await ctx.db.insert("workspaces", { name: "Org A", ownerId: aA, createdAt: now });
      const wB = await ctx.db.insert("workspaces", { name: "Org B", ownerId: aB, createdAt: now });

      await ctx.db.insert("members", { workspaceId: wA, userId: uA1, role: "member", status: "active", createdAt: now });
      await ctx.db.insert("members", { workspaceId: wA, userId: uA2, role: "member", status: "active", createdAt: now });
      await ctx.db.insert("members", { workspaceId: wB, userId: aB, role: "admin", status: "active", createdAt: now });

      await ctx.db.insert("employees", {
        workspaceId: wA,
        userId: uA1,
        firstName: "A1",
        lastName: "User",
        email: "ea1@orga.test",
        joiningDate: "2026-01-01",
        status: "active",
        createdAt: now,
        updatedAt: now,
      });

      const eA2 = await ctx.db.insert("employees", {
        workspaceId: wA,
        userId: uA2,
        firstName: "A2",
        lastName: "User",
        email: "ea2@orga.test",
        joiningDate: "2026-01-01",
        status: "active",
        createdAt: now,
        updatedAt: now,
      });

      const eB = await ctx.db.insert("employees", {
        workspaceId: wB,
        firstName: "B",
        lastName: "User",
        email: "eb@orgb.test",
        joiningDate: "2026-01-01",
        status: "active",
        createdAt: now,
        updatedAt: now,
      });

      return { empA1User: uA1, orgA: wA, empA2Id: eA2, empBId: eB };
    });

    const asEmpA1 = t.withIdentity({ subject: empA1User });

    // Negative: Cross-tenant delegateEmployeeId rejected
    await expect(
      asEmpA1.mutation(api.delegates.setDelegate, {
        workspaceId: orgA,
        delegateEmployeeId: empBId,
        workflowType: "leave_approvals",
        startDate: "2026-12-01",
        endDate: "2026-12-10",
      }),
    ).rejects.toThrow(/Forbidden/);

    // Positive: Same-workspace delegateEmployeeId succeeds
    const delId = await asEmpA1.mutation(api.delegates.setDelegate, {
      workspaceId: orgA,
      delegateEmployeeId: empA2Id,
      workflowType: "leave_approvals",
      startDate: "2026-12-01",
      endDate: "2026-12-10",
    });
    expect(delId).toBeDefined();
  });

  it("NEW-008: restricts listShiftAssignments to employee's own records while preserving full admin visibility", async () => {
    const t = convexTest(schema, modules);
    const now = Date.now();

    const { adminA, empA1User, empBUser, orgA, empA1Id } = await t.run(async (ctx) => {
      const aA = await ctx.db.insert("users", { name: "Admin A", email: "aa@orga.test" });
      const uA1 = await ctx.db.insert("users", { name: "Emp A1", email: "ea1@orga.test" });
      const uA2 = await ctx.db.insert("users", { name: "Emp A2", email: "ea2@orga.test" });
      const uB = await ctx.db.insert("users", { name: "Emp B", email: "eb@orgb.test" });

      const wA = await ctx.db.insert("workspaces", { name: "Org A", ownerId: aA, createdAt: now });
      const wB = await ctx.db.insert("workspaces", { name: "Org B", ownerId: uB, createdAt: now });

      await ctx.db.insert("members", { workspaceId: wA, userId: aA, role: "admin", status: "active", createdAt: now });
      await ctx.db.insert("members", { workspaceId: wA, userId: uA1, role: "member", status: "active", createdAt: now });
      await ctx.db.insert("members", { workspaceId: wA, userId: uA2, role: "member", status: "active", createdAt: now });
      await ctx.db.insert("members", { workspaceId: wB, userId: uB, role: "admin", status: "active", createdAt: now });

      const eA1 = await ctx.db.insert("employees", {
        workspaceId: wA,
        userId: uA1,
        firstName: "A1",
        lastName: "User",
        email: "ea1@orga.test",
        joiningDate: "2026-01-01",
        status: "active",
        createdAt: now,
        updatedAt: now,
      });

      const eA2 = await ctx.db.insert("employees", {
        workspaceId: wA,
        userId: uA2,
        firstName: "A2",
        lastName: "User",
        email: "ea2@orga.test",
        joiningDate: "2026-01-01",
        status: "active",
        createdAt: now,
        updatedAt: now,
      });

      const shiftId = await ctx.db.insert("shifts", {
        workspaceId: wA,
        name: "General",
        code: "GEN",
        startTime: "09:00",
        endTime: "18:00",
        isOvernight: false,
        gracePeriodMinutes: 15,
        fullDayThresholdHours: 8,
        halfDayThresholdHours: 4,
        isDefault: true, fixedBreakMinutes: 0, updatedAt: now, breakDeductionRule: "none",
        createdAt: now,
      });

      await ctx.db.insert("shiftAssignments", {
        workspaceId: wA,
        employeeId: eA1,
        shiftId,
        createdById: aA, updatedAt: now, effectiveFrom: "2026-12-01",
        createdAt: now,
      });

      await ctx.db.insert("shiftAssignments", {
        workspaceId: wA,
        employeeId: eA2,
        shiftId,
        createdById: aA, updatedAt: now, effectiveFrom: "2026-12-01",
        createdAt: now,
      });

      return { adminA: aA, empA1User: uA1, empBUser: uB, orgA: wA, empA1Id: eA1 };
    });

    const asAdminA = t.withIdentity({ subject: adminA });
    const asEmpA1 = t.withIdentity({ subject: empA1User });
    const asEmpB = t.withIdentity({ subject: empBUser });

    // Employee A1 sees ONLY their own shift assignment
    const empShifts = await asEmpA1.query(api.attendance.listShiftAssignments, { workspaceId: orgA });
    expect(empShifts.length).toBe(1);
    expect(empShifts[0].employeeId).toBe(empA1Id);

    // Admin A sees all Org A shift assignments
    const adminShifts = await asAdminA.query(api.attendance.listShiftAssignments, { workspaceId: orgA });
    expect(adminShifts.length).toBe(2);

    // Cross-tenant Employee B is rejected
    await expect(asEmpB.query(api.attendance.listShiftAssignments, { workspaceId: orgA })).rejects.toThrow(/Forbidden/);
  });
});
