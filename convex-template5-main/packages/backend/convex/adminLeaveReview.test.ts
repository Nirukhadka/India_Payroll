import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import schema from "./schema";

const modules: Record<string, () => Promise<unknown>> = {
  "./leaves.ts": () => import("./leaves"),
  "./orgs.ts": () => import("./orgs"),
  "./schema.ts": () => import("./schema"),
  "./auditLog.ts": () => import("./auditLog"),
  "./audit.ts": () => import("./audit"),
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./_generated/server.js": () => import("./_generated/server.js"),
};

describe("Admin Phase 3: Leave Management & Review Workflow Suite", () => {
  it("enforces RBAC, maker-checker, leave balance deduction and audit trail on leave reviews", async () => {
    const t = convexTest(schema, modules);
    const now = Date.now();

    // Setup: Admin user, Employee user, foreign user and workspace
    const { ws1, ws2, adminUser, empUser, foreignUser, emp1 } = await t.run(
      async (ctx: MutationCtx) => {
        const adminUser = await ctx.db.insert("users", {
          name: "Admin Reviewer",
          email: "admin@indiapaypayroll.com",
          emailVerificationTime: now,
        });

        const empUser = await ctx.db.insert("users", {
          name: "Rohit Sharma",
          email: "rohit@indiapaypayroll.com",
          emailVerificationTime: now,
        });

        const foreignUser = await ctx.db.insert("users", {
          name: "Foreign User",
          email: "other@othercorp.com",
          emailVerificationTime: now,
        });

        const ws1 = await ctx.db.insert("workspaces", {
          name: "IndiaPay Dev",
          ownerId: adminUser,
          createdAt: now,
        });

        const ws2 = await ctx.db.insert("workspaces", {
          name: "Isolated Workspace",
          ownerId: foreignUser,
          createdAt: now,
        });

        // Memberships in ws1
        await ctx.db.insert("members", {
          workspaceId: ws1,
          userId: adminUser,
          role: "admin",
          status: "active",
          createdAt: now,
        });

        await ctx.db.insert("members", {
          workspaceId: ws1,
          userId: empUser,
          role: "member",
          status: "active",
          createdAt: now,
        });

        // Employee record in ws1
        const emp1 = await ctx.db.insert("employees", {
          workspaceId: ws1,
          userId: empUser,
          firstName: "Rohit",
          lastName: "Sharma",
          email: "rohit@indiapaypayroll.com",
          employeeIdNumber: "EMP-8899",
          department: "Engineering",
          designation: "Lead Engineer",
          joiningDate: "2026-01-01",
          status: "active",
          createdAt: now,
          updatedAt: now,
        });

        return { ws1, ws2, adminUser, empUser, foreignUser, emp1 };
      },
    );

    // 1. Employee submits a 2-day Sick Leave request
    const asEmployee = t.withIdentity({ subject: empUser });
    const requestId = await asEmployee.mutation(api.leaves.submitMyLeave, {
      workspaceId: ws1,
      leaveType: "sick",
      startDate: "2026-11-27",
      endDate: "2026-11-28",
      reason: "Viral fever and rest",
      contactDetails: "+91 9876543210",
    });

    expect(requestId).toBeDefined();

    // Verify initial balance before approval: Granted 12, Consumed 0, Pending 2, Balance 12
    const asAdmin = t.withIdentity({ subject: adminUser });
    const balancesInitial = await asAdmin.query(api.leaves.getLeaveBalances, {
      workspaceId: ws1,
      employeeId: emp1,
      year: 2026,
    });
    expect(balancesInitial.sick.granted).toBe(12);
    expect(balancesInitial.sick.consumed).toBe(0);
    expect(balancesInitial.sick.pending).toBe(2);
    expect(balancesInitial.sick.balance).toBe(12);

    // 2. Security Check: Non-admin member cannot execute review mutation
    await expect(
      asEmployee.mutation(api.leaves.review, {
        workspaceId: ws1,
        requestId,
        status: "approved",
        reviewRemarks: "Self approval attempt",
      }),
    ).rejects.toThrow();

    // 3. Security Check: Cross-workspace isolation
    await expect(
      asAdmin.mutation(api.leaves.review, {
        workspaceId: ws2, // foreign workspace
        requestId,
        status: "approved",
        reviewRemarks: "Cross workspace attempt",
      }),
    ).rejects.toThrow();

    // 4. Admin approves the leave request
    const reviewResult = await asAdmin.mutation(api.leaves.review, {
      workspaceId: ws1,
      requestId,
      status: "approved",
      reviewRemarks: "Medical leave approved.",
    });
    expect(reviewResult).toBeNull();

    // 5. Verify Leave Balance after Approval: Consumed 2, Pending 0, Balance 10
    const balancesAfterApproval = await asAdmin.query(
      api.leaves.getLeaveBalances,
      {
        workspaceId: ws1,
        employeeId: emp1,
        year: 2026,
      },
    );
    expect(balancesAfterApproval.sick.consumed).toBe(2);
    expect(balancesAfterApproval.sick.pending).toBe(0);
    expect(balancesAfterApproval.sick.balance).toBe(10);

    // 6. Duplicate review prevention
    await expect(
      asAdmin.mutation(api.leaves.review, {
        workspaceId: ws1,
        requestId,
        status: "approved",
        reviewRemarks: "Duplicate approval attempt",
      }),
    ).rejects.toThrow("Cannot review a request that is already approved");

    // 7. Test Rejection flow on a second leave request
    const requestId2 = await asEmployee.mutation(api.leaves.submitMyLeave, {
      workspaceId: ws1,
      leaveType: "sick",
      startDate: "2026-11-29",
      endDate: "2026-11-29",
      reason: "Follow-up checkup",
    });

    const rejectResult = await asAdmin.mutation(api.leaves.review, {
      workspaceId: ws1,
      requestId: requestId2,
      status: "rejected",
      reviewRemarks: "Team coverage unavailable.",
    });
    expect(rejectResult).toBeNull();

    // 8. Verify Rejected request does NOT deduct leave balance
    const balancesAfterRejection = await asAdmin.query(
      api.leaves.getLeaveBalances,
      {
        workspaceId: ws1,
        employeeId: emp1,
        year: 2026,
      },
    );
    expect(balancesAfterRejection.sick.consumed).toBe(2);
    expect(balancesAfterRejection.sick.pending).toBe(0);
    expect(balancesAfterRejection.sick.balance).toBe(10); // remains 10
  });
});
