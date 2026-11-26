import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules: Record<string, () => Promise<unknown>> = {
  "./offboarding.ts": () => import("./offboarding"),
  "./fnfSettlement.ts": () => import("./fnfSettlement"),
  "./employees.ts": () => import("./employees"),
  "./resignation.ts": () => import("./resignation"),
  "./orgs.ts": () => import("./orgs"),
  "./schema.ts": () => import("./schema"),
  "./auditLog.ts": () => import("./auditLog"),
  "./audit.ts": () => import("./audit"),
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./_generated/server.js": () => import("./_generated/server.js"),
};

describe("Admin Phase 6: Employee Separation & Offboarding Clearance Suite", () => {
  it("enforces offboarding initiation, RBAC, stage validation, checklist updates, and audit logging", async () => {
    const t = convexTest(schema, modules);

    // 1. Setup Workspace & Admin User
    const now = Date.now();
    const adminUserId = await t.run(async (ctx) => {
      return await ctx.db.insert("users", {
        name: "HR Admin",
        email: "hr.admin@indiapay.test",
      });
    });
    const regularUserId = await t.run(async (ctx) => {
      return await ctx.db.insert("users", {
        name: "Regular User",
        email: "regular@indiapay.test",
      });
    });

    const workspaceAId = await t.run(async (ctx) => {
      return await ctx.db.insert("workspaces", {
        name: "IndiaPay Dev",
        ownerId: adminUserId,
        createdAt: now,
      });
    });
    const workspaceBId = await t.run(async (ctx) => {
      return await ctx.db.insert("workspaces", {
        name: "Other Org",
        ownerId: regularUserId,
        createdAt: now,
      });
    });

    // Memberships
    await t.run(async (ctx) => {
      await ctx.db.insert("members", {
        workspaceId: workspaceAId,
        userId: adminUserId,
        role: "admin",
        status: "active",
        createdAt: now,
      });
      await ctx.db.insert("members", {
        workspaceId: workspaceAId,
        userId: regularUserId,
        role: "member",
        status: "active",
        createdAt: now,
      });
    });

    // Create Employee in Workspace A
    const employeeId = await t.run(async (ctx) => {
      return await ctx.db.insert("employees", {
        workspaceId: workspaceAId,
        firstName: "Aarav",
        lastName: "Patel",
        email: "aarav.patel@indiapay.test",
        department: "Engineering",
        designation: "Senior Software Engineer",
        status: "active",
        joiningDate: "2024-01-15",
        employeeIdNumber: "EMP-00101",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    });

    // 2. Security Test: Non-Admin cannot initiate offboarding
    const regularCtx = t.withIdentity({ subject: regularUserId });
    await expect(
      regularCtx.mutation(api.offboarding.initiateOffboarding, {
        workspaceId: workspaceAId,
        employeeId,
        separationMode: "resigned",
        resignationDate: "2026-11-01",
        lastWorkingDay: "2026-11-30",
        noticePeriodDays: 30,
        noticeServed: true,
        exitReason: "Personal relocation",
      }),
    ).rejects.toThrow();

    // 3. Security Test: Cross-workspace access rejected
    const adminCtx = t.withIdentity({ subject: adminUserId });
    await expect(
      adminCtx.mutation(api.offboarding.initiateOffboarding, {
        workspaceId: workspaceBId, // Workspace B!
        employeeId,
        separationMode: "resigned",
        resignationDate: "2026-11-01",
        lastWorkingDay: "2026-11-30",
        noticePeriodDays: 30,
        noticeServed: true,
        exitReason: "Personal relocation",
      }),
    ).rejects.toThrow();

    // 4. Admin successfully initiates offboarding in Workspace A -> enters "pre_clearance"
    const clearanceId = await adminCtx.mutation(api.offboarding.initiateOffboarding, {
      workspaceId: workspaceAId,
      employeeId,
      separationMode: "resigned",
      resignationDate: "2026-11-01",
      lastWorkingDay: "2026-11-30",
      noticePeriodDays: 30,
      noticeServed: true,
      exitReason: "Personal relocation",
      remarks: "Voluntary resignation submitted and acknowledged.",
    });

    expect(clearanceId).toBeDefined();

    // Verify employee master record updated in sync
    const empRecord = await t.run(async (ctx) => ctx.db.get(employeeId));
    expect(empRecord?.separationMode).toBe("resigned");
    expect(empRecord?.leavingDate).toBe("2026-11-30");
    expect(empRecord?.clearanceCompleted).toBe(false);

    // Verify Kanban listing
    const kanbanList = await adminCtx.query(api.offboarding.listOffboardingKanban, {
      workspaceId: workspaceAId,
    });
    expect(kanbanList.length).toBe(1);
    expect(kanbanList[0].stage).toBe("pre_clearance");
    expect(kanbanList[0].employeeName).toBe("Aarav Patel");
    expect(kanbanList[0].clearanceProgress.total).toBe(5);
    expect(kanbanList[0].clearanceProgress.completed).toBe(0);

    // 5. Duplicate initiation prevented
    await expect(
      adminCtx.mutation(api.offboarding.initiateOffboarding, {
        workspaceId: workspaceAId,
        employeeId,
        separationMode: "resigned",
        resignationDate: "2026-11-01",
        lastWorkingDay: "2026-11-30",
        noticePeriodDays: 30,
        noticeServed: true,
      }),
    ).rejects.toThrow("An offboarding clearance record already exists for this employee.");

    // 6. Workflow Rule: Cannot skip stage from "pre_clearance" directly to "post_clearance"
    await expect(
      adminCtx.mutation(api.offboarding.transitionOffboardingStage, {
        workspaceId: workspaceAId,
        clearanceId,
        targetStage: "post_clearance",
        reason: "Attempting to skip clearance stage",
      }),
    ).rejects.toThrow("Cannot skip 'Clearance' stage");

    // 7. Workflow Transition: Pre Clearance -> Clearance
    const transResult = await adminCtx.mutation(api.offboarding.transitionOffboardingStage, {
      workspaceId: workspaceAId,
      clearanceId,
      targetStage: "clearance",
      reason: "Handover and departmental NOC started",
    });
    expect(transResult.success).toBe(true);
    expect(transResult.toStage).toBe("clearance");

    // 8. Workflow Rule: Duplicate transition rejected
    await expect(
      adminCtx.mutation(api.offboarding.transitionOffboardingStage, {
        workspaceId: workspaceAId,
        clearanceId,
        targetStage: "clearance",
        reason: "Transitioning to same stage",
      }),
    ).rejects.toThrow("Clearance is already in stage 'clearance'");

    // 9. Departmental Checklist Updates & Blocking Conditions
    // Attempt to move to post_clearance with pending items -> Must fail
    await expect(
      adminCtx.mutation(api.offboarding.transitionOffboardingStage, {
        workspaceId: workspaceAId,
        clearanceId,
        targetStage: "post_clearance",
        reason: "Trying to complete with pending items",
      }),
    ).rejects.toThrow("Pending departmental clearances remain");

    // Update 1 item to BLOCKED
    await adminCtx.mutation(api.offboarding.updateChecklistItem, {
      workspaceId: workspaceAId,
      clearanceId,
      departmentKey: "it_assets",
      status: "blocked",
      remarks: "Laptop and monitor not yet returned",
    });

    // Transition must fail due to blocked items
    await expect(
      adminCtx.mutation(api.offboarding.transitionOffboardingStage, {
        workspaceId: workspaceAId,
        clearanceId,
        targetStage: "post_clearance",
        reason: "Trying to complete with blocked item",
      }),
    ).rejects.toThrow("Blocked departmental items exist");

    // Mark all 5 departmental checklist items as completed
    const keys = ["it_assets", "finance_dues", "admin_access", "reporting_manager", "hr_formalities"];
    for (const key of keys) {
      await adminCtx.mutation(api.offboarding.updateChecklistItem, {
        workspaceId: workspaceAId,
        clearanceId,
        departmentKey: key,
        status: "completed",
        remarks: "Approved and signed off by department",
      });
    }

    // Verify progress in Kanban listing
    const kanbanUpdated = await adminCtx.query(api.offboarding.listOffboardingKanban, {
      workspaceId: workspaceAId,
    });
    expect(kanbanUpdated[0].clearanceProgress.completed).toBe(5);
    expect(kanbanUpdated[0].clearanceProgress.percent).toBe(100);

    // 10. Valid Transition: Clearance -> Post Clearance
    const postResult = await adminCtx.mutation(api.offboarding.transitionOffboardingStage, {
      workspaceId: workspaceAId,
      clearanceId,
      targetStage: "post_clearance",
      reason: "All 5 departmental NOCs completed successfully.",
    });
    expect(postResult.success).toBe(true);
    expect(postResult.toStage).toBe("post_clearance");

    // 11. Finalize Exit Closure: Employee status becomes "inactive"
    const finalResult = await adminCtx.mutation(api.offboarding.finalizeExitClosure, {
      workspaceId: workspaceAId,
      clearanceId,
      fitForRehire: true,
      finalRemarks: "Exit handover complete, eligible for rehire.",
    });
    expect(finalResult.success).toBe(true);

    const empAfterExit = await t.run(async (ctx) => ctx.db.get(employeeId));
    expect(empAfterExit?.status).toBe("inactive");
    expect(empAfterExit?.hasLeftOrganization).toBe(true);
    expect(empAfterExit?.fitForRehire).toBe(true);
    expect(empAfterExit?.clearanceCompleted).toBe(true);

    // 12. Verify Activity History and Audit Entries
    const details = await adminCtx.query(api.offboarding.getOffboardingDetails, {
      workspaceId: workspaceAId,
      clearanceId,
    });
    expect(details.activityHistory.length).toBeGreaterThanOrEqual(7);
    expect(details.exitFinalizedAt).toBeDefined();

    // 13. Security check: Regular member cannot retrieve offboarding details
    await expect(
      regularCtx.query(api.offboarding.getOffboardingDetails, {
        workspaceId: workspaceAId,
        clearanceId,
      }),
    ).rejects.toThrow();
  });
});
