import { convexTest } from "convex-test";
import { describe, expect, test } from "bun:test";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = {
  "./fbp.ts": () => import("./fbp"),
  "./publishedInfo.ts": () => import("./publishedInfo"),
  "./orgs.ts": () => import("./orgs"),
  "./sessions.ts": () => import("./sessions"),
  "./auditLog.ts": () => import("./auditLog"),
  "./_generated/api.ts": () => import("./_generated/api"),
  "./_generated/server.ts": () => import("./_generated/server"),
};

async function setupFbpFixture() {
  const t = convexTest(schema, modules);
  const now = Date.now();

  const adminId = await t.run(async (ctx) =>
    ctx.db.insert("users", { email: "admin@fbp.test", name: "Admin" }),
  );
  const empUserId = await t.run(async (ctx) =>
    ctx.db.insert("users", { email: "emp@fbp.test", name: "Employee" }),
  );
  const otherUserId = await t.run(async (ctx) =>
    ctx.db.insert("users", { email: "other@fbp.test", name: "Other" }),
  );

  const { adminSess, empSess, otherSess } = await t.run(async (ctx) => {
    const adminSess = await ctx.db.insert("authSessions", {
      userId: adminId,
      expirationTime: now + 86_400_000,
    });
    const empSess = await ctx.db.insert("authSessions", {
      userId: empUserId,
      expirationTime: now + 86_400_000,
    });
    const otherSess = await ctx.db.insert("authSessions", {
      userId: otherUserId,
      expirationTime: now + 86_400_000,
    });
    for (const [userId, sessionId] of [
      [adminId, adminSess],
      [empUserId, empSess],
      [otherUserId, otherSess],
    ] as const) {
      await ctx.db.insert("userSessions", {
        userId,
        sessionId,
        status: "active",
        createdAt: now,
        lastSeenAt: now,
        expiresAt: now + 86_400_000,
      });
    }
    return { adminSess, empSess, otherSess };
  });

  const wsA = await t.run(async (ctx) => {
    const id = await ctx.db.insert("workspaces", {
      name: "FBP Workspace",
      ownerId: adminId,
      createdAt: now,
    });
    await ctx.db.insert("members", {
      workspaceId: id,
      userId: adminId,
      role: "admin",
      status: "active",
      createdAt: now,
    });
    await ctx.db.insert("members", {
      workspaceId: id,
      userId: empUserId,
      role: "member",
      status: "active",
      createdAt: now,
    });
    await ctx.db.insert("members", {
      workspaceId: id,
      userId: otherUserId,
      role: "member",
      status: "active",
      createdAt: now,
    });
    return id;
  });

  const empA = await t.run(async (ctx) =>
    ctx.db.insert("employees", {
      workspaceId: wsA,
      userId: empUserId,
      firstName: "Rohan",
      lastName: "Verma",
      email: "emp@fbp.test",
      status: "active",
      joiningDate: "2025-04-01",
      createdAt: now,
      updatedAt: now,
    }),
  );

  return { t, adminId, empUserId, otherUserId, adminSess, empSess, otherSess, wsA, empA };
}

describe("Phase 8F: Dedicated FBP Declaration Suite", () => {
  test("Admin configures FBP components and enforces limits on employee draft", async () => {
    const { t, adminId, empUserId, adminSess, empSess, wsA, empA } =
      await setupFbpFixture();
    const asAdmin = t.withIdentity({ subject: `${adminId}|${adminSess}` });
    const asEmp = t.withIdentity({ subject: `${empUserId}|${empSess}` });

    const mealId = await asAdmin.mutation(api.fbp.upsertComponent, {
      workspaceId: wsA,
      code: "MEAL_VOUCHER",
      name: "Meal Vouchers",
      maxAnnualLimit: 26400,
      maxMonthlyLimit: 2200,
      isActive: true,
    });

    await expect(
      asEmp.mutation(api.fbp.saveDraftFbpDeclaration, {
        workspaceId: wsA,
        employeeId: empA,
        financialYear: "2026 - 2027",
        items: [{ componentId: mealId, declaredAmount: 30000 }],
      }),
    ).rejects.toThrow("exceeds annual limit");

    const declId = await asEmp.mutation(api.fbp.saveDraftFbpDeclaration, {
      workspaceId: wsA,
      employeeId: empA,
      financialYear: "2026 - 2027",
      items: [{ componentId: mealId, declaredAmount: 24000 }],
    });
    expect(declId).toBeDefined();
  });

  test("Full FBP lifecycle: draft -> submit -> reject -> edit -> resubmit -> approve -> publishedInfo", async () => {
    const { t, adminId, empUserId, adminSess, empSess, wsA, empA } =
      await setupFbpFixture();
    const asAdmin = t.withIdentity({ subject: `${adminId}|${adminSess}` });
    const asEmp = t.withIdentity({ subject: `${empUserId}|${empSess}` });

    const ltaId = await asAdmin.mutation(api.fbp.upsertComponent, {
      workspaceId: wsA,
      code: "LTA",
      name: "Leave Travel Allowance",
      maxAnnualLimit: 50000,
      maxMonthlyLimit: 50000,
      isActive: true,
    });

    const declId = await asEmp.mutation(api.fbp.saveDraftFbpDeclaration, {
      workspaceId: wsA,
      employeeId: empA,
      financialYear: "2026 - 2027",
      items: [{ componentId: ltaId, declaredAmount: 40000 }],
    });

    await asEmp.mutation(api.fbp.submitFbpDeclaration, {
      workspaceId: wsA,
      declarationId: declId,
    });

    // Cannot edit while submitted
    await expect(
      asEmp.mutation(api.fbp.saveDraftFbpDeclaration, {
        workspaceId: wsA,
        employeeId: empA,
        financialYear: "2026 - 2027",
        items: [{ componentId: ltaId, declaredAmount: 35000 }],
      }),
    ).rejects.toThrow("Cannot edit a submitted or approved FBP declaration");

    // Admin rejects
    await asAdmin.mutation(api.fbp.reviewFbpDeclaration, {
      workspaceId: wsA,
      declarationId: declId,
      decision: "rejected",
      remarks: "Please reduce to 35000",
    });

    // Employee edits and resubmits
    await asEmp.mutation(api.fbp.saveDraftFbpDeclaration, {
      workspaceId: wsA,
      employeeId: empA,
      financialYear: "2026 - 2027",
      items: [{ componentId: ltaId, declaredAmount: 35000 }],
    });
    await asEmp.mutation(api.fbp.submitFbpDeclaration, {
      workspaceId: wsA,
      declarationId: declId,
    });

    // Admin approves
    await asAdmin.mutation(api.fbp.reviewFbpDeclaration, {
      workspaceId: wsA,
      declarationId: declId,
      decision: "approved",
      remarks: "Approved",
    });

    const pub = await asAdmin.query(api.publishedInfo.getPublishedInfoData, {
      workspaceId: wsA,
      employeeId: empA,
      periodMonth: "2026-06",
      financialYear: "2026 - 2027",
      mode: "fbp-declaration",
    });
    expect(pub.fbpDeclarations.length).toBe(1);
    expect(pub.fbpDeclarations[0]?.status).toBe("approved");
    expect(pub.fbpDeclarations[0]?.totalApproved).toBe(35000);
  });

  test("Authorization & IDOR: blocks another member from modifying or submitting FBP declaration", async () => {
    const { t, adminId, otherUserId, adminSess, otherSess, wsA, empA } =
      await setupFbpFixture();
    const asAdmin = t.withIdentity({ subject: `${adminId}|${adminSess}` });
    const asOther = t.withIdentity({ subject: `${otherUserId}|${otherSess}` });

    const fuelId = await asAdmin.mutation(api.fbp.upsertComponent, {
      workspaceId: wsA,
      code: "FUEL",
      name: "Fuel Allowance",
      maxAnnualLimit: 24000,
      maxMonthlyLimit: 2000,
      isActive: true,
    });

    await expect(
      asOther.mutation(api.fbp.saveDraftFbpDeclaration, {
        workspaceId: wsA,
        employeeId: empA,
        financialYear: "2026 - 2027",
        items: [{ componentId: fuelId, declaredAmount: 12000 }],
      }),
    ).rejects.toThrow("Forbidden");
  });
});
