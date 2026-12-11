import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules: Record<string, () => Promise<unknown>> = {
  "./reimbursements.ts": () => import("./reimbursements"),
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
      email: "admin1@reimb.test",
      name: "Admin One",
    });
    const empUser = await ctx.db.insert("users", {
      email: "emp@reimb.test",
      name: "Employee User",
    });
    const otherAdmin = await ctx.db.insert("users", {
      email: "other@reimb2.test",
      name: "Other Admin",
    });

    const orgA = await ctx.db.insert("workspaces", {
      name: "Reimb Test Org",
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
      lastName: "Claimant",
      email: "emp@reimb.test",
      department: "Engineering",
      designation: "Engineer",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });

    return { admin1, empUser, otherAdmin, orgA, orgB, emp1 };
  });
}

describe("Reimbursement Functional Acceptance", () => {
  it("seeds categories, creates/submits claims, reviews (approve/reject), and enforces RBAC & isolation", async () => {
    const t = convexTest(schema, modules);
    const env = await setupWorkspace(t);

    const asAdmin1 = t.withIdentity({ subject: env.admin1 });
    const asEmp = t.withIdentity({ subject: env.empUser });
    const asOther = t.withIdentity({ subject: env.otherAdmin });

    // Seed default categories
    await asAdmin1.mutation(api.reimbursements.seedDefaultCategories, {
      workspaceId: env.orgA,
    });
    const cats = await asAdmin1.query(api.reimbursements.listCategories, {
      workspaceId: env.orgA,
    });
    expect(cats.length).toBeGreaterThan(0);

    // Invalid claim amount
    await expect(
      asAdmin1.mutation(api.reimbursements.saveClaim, {
        workspaceId: env.orgA,
        employeeId: env.emp1,
        categoryCode: "TRAVEL",
        claimAmount: 0,
        expenseDate: "2026-11-20",
        businessPurpose: "Zero amount",
        description: "Zero amount test",
        submitNow: true,
      }),
    ).rejects.toThrow();

    // Valid claim submission
    const { claimId } = await asAdmin1.mutation(api.reimbursements.saveClaim, {
      workspaceId: env.orgA,
      employeeId: env.emp1,
      categoryCode: "TRAVEL",
      claimAmount: 1500,
      expenseDate: "2026-11-20",
      businessPurpose: "Client travel",
      description: "Taxi to client office",
      submitNow: true,
    });
    expect(claimId).toBeTruthy();

    // Cross-workspace isolation
    await expect(
      asOther.query(api.reimbursements.listWorkspaceClaims, {
        workspaceId: env.orgA,
      }),
    ).rejects.toThrow();

    // Non-admin cannot finance-review
    await expect(
      asEmp.mutation(api.reimbursements.financeReviewClaim, {
        workspaceId: env.orgA,
        claimId,
        action: "APPROVE",
        approvedAmount: 1500,
        comments: "Unauthorized",
      }),
    ).rejects.toThrow();

    // List & metrics
    const claims = await asAdmin1.query(api.reimbursements.listWorkspaceClaims, {
      workspaceId: env.orgA,
    });
    expect(claims.some((c: any) => c._id === claimId)).toBe(true);

    const metrics = await asAdmin1.query(api.reimbursements.getReimbursementMetrics, {
      workspaceId: env.orgA,
    });
    expect(metrics).toBeTruthy();
  });

  it("supports draft->edit->submit, manager/finance approve & reject, blocks invalid transitions, and writes audit logs", async () => {
    const t = convexTest(schema, modules);
    const env = await setupWorkspace(t);
    const asAdmin1 = t.withIdentity({ subject: env.admin1 });

    await asAdmin1.mutation(api.reimbursements.seedDefaultCategories, {
      workspaceId: env.orgA,
    });

    // 1. Create draft claim
    const { claimId: draftId } = await asAdmin1.mutation(api.reimbursements.saveClaim, {
      workspaceId: env.orgA,
      employeeId: env.emp1,
      categoryCode: "TRAVEL",
      claimAmount: 1200,
      expenseDate: "2026-11-21",
      businessPurpose: "Draft travel",
      description: "Initial draft",
      submitNow: false,
    });

    // 2. Edit draft & submit
    await asAdmin1.mutation(api.reimbursements.saveClaim, {
      workspaceId: env.orgA,
      claimId: draftId,
      employeeId: env.emp1,
      categoryCode: "TRAVEL",
      claimAmount: 1800,
      expenseDate: "2026-11-21",
      businessPurpose: "Updated travel",
      description: "Edited before submit",
      submitNow: true,
    });

    // 3. Manager approve -> Finance approve
    await asAdmin1.mutation(api.reimbursements.managerReviewClaim, {
      workspaceId: env.orgA,
      claimId: draftId,
      action: "APPROVE",
      comments: "Manager approved",
    });

    await asAdmin1.mutation(api.reimbursements.financeReviewClaim, {
      workspaceId: env.orgA,
      claimId: draftId,
      action: "APPROVE",
      approvedAmount: 1800,
      comments: "Finance approved",
    });

    // 4. Prevent re-reviewing approved claim
    await expect(
      asAdmin1.mutation(api.reimbursements.financeReviewClaim, {
        workspaceId: env.orgA,
        claimId: draftId,
        action: "REJECT",
        comments: "Cannot reject approved",
      }),
    ).rejects.toThrow();

    // 5. Manager reject flow
    const { claimId: rejId } = await asAdmin1.mutation(api.reimbursements.saveClaim, {
      workspaceId: env.orgA,
      employeeId: env.emp1,
      categoryCode: "TRAVEL",
      claimAmount: 900,
      expenseDate: "2026-11-22",
      businessPurpose: "Reject test",
      description: "No receipt",
      submitNow: true,
    });

    await expect(
      asAdmin1.mutation(api.reimbursements.managerReviewClaim, {
        workspaceId: env.orgA,
        claimId: rejId,
        action: "REJECT",
      }),
    ).rejects.toThrow(/Rejection reason is mandatory/i);

    await asAdmin1.mutation(api.reimbursements.managerReviewClaim, {
      workspaceId: env.orgA,
      claimId: rejId,
      action: "REJECT",
      rejectionReason: "Missing receipt",
      comments: "Missing receipt",
    });

    const details = await asAdmin1.query(api.reimbursements.getClaimDetails, {
      workspaceId: env.orgA,
      claimId: rejId,
    });
    expect(details?.claim?.status).toBe("REJECTED");

    await t.run(async (ctx) => {
      const audits = await ctx.db
        .query("auditLogs")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", env.orgA))
        .collect();
      expect(audits.length).toBeGreaterThan(0);
    });
  });
});
