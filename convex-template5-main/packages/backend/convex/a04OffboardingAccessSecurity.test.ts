import { convexTest } from "convex-test";
import { expect, test, describe } from "bun:test";
import schema from "./schema";
import { api } from "./_generated/api";

const modules: Record<string, () => Promise<any>> = {
  "./offboarding.ts": () => import("./offboarding"),
  "./orgs.ts": () => import("./orgs"),
  "./sessions.ts": () => import("./sessions"),
  "./auditLog.ts": () => import("./auditLog"),
  "./counters.ts": () => import("./counters"),
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./_generated/server.js": () => import("./_generated/server.js"),
};

async function seedOffboardingFixture(t: any) {
  return await t.run(async (ctx: any) => {
    const adminId = await ctx.db.insert("users", {
      name: "Admin User",
      email: "admin@test.com",
    });
    const empUserId = await ctx.db.insert("users", {
      name: "Employee User",
      email: "emp@test.com",
    });
    const ws1 = await ctx.db.insert("workspaces", {
      name: "Primary Corp",
      ownerId: adminId,
      createdAt: Date.now(),
    });
    const ws2 = await ctx.db.insert("workspaces", {
      name: "Unrelated Corp",
      ownerId: empUserId,
      createdAt: Date.now(),
    });

    await ctx.db.insert("members", {
      workspaceId: ws1,
      userId: adminId,
      role: "admin",
      status: "active",
      createdAt: Date.now(),
    });
    const empMemberWs1 = await ctx.db.insert("members", {
      workspaceId: ws1,
      userId: empUserId,
      role: "admin",
      status: "active",
      createdAt: Date.now(),
    });
    const empMemberWs2 = await ctx.db.insert("members", {
      workspaceId: ws2,
      userId: empUserId,
      role: "admin",
      status: "active",
      createdAt: Date.now(),
    });

    const empId = await ctx.db.insert("employees", {
      workspaceId: ws1,
      userId: empUserId,
      firstName: "Employee",
      lastName: "User",
      email: "emp@test.com",
      status: "active",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    const clearanceId = await ctx.db.insert("offboardingClearances", {
      workspaceId: ws1,
      employeeId: empId,
      separationMode: "resigned",
      resignationDate: "2026-11-01",
      lastWorkingDay: "2026-11-30",
      noticePeriodDays: 30,
      noticeServed: true,
      stage: "post_clearance",
      departmentChecklist: [],
      activityHistory: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    const adminSession = await ctx.db.insert("authSessions", {
      userId: adminId,
      expirationTime: Date.now() + 3600_000,
    });
    const empSession = await ctx.db.insert("authSessions", {
      userId: empUserId,
      expirationTime: Date.now() + 3600_000,
    });

    return {
      adminId,
      empUserId,
      ws1,
      ws2,
      empMemberWs1,
      empMemberWs2,
      empId,
      clearanceId,
      adminSession,
      empSession,
    };
  });
}

describe("A-04 Live Convex Offboarding Access Revocation", () => {
  test("finalizeExitClosure revokes ws1 membership, preserves ws2, and writes audit log", async () => {
    const t = convexTest(schema, modules);
    const f = await seedOffboardingFixture(t);

    const asAdmin = t.withIdentity({
      subject: `${f.adminId}|${f.adminSession}`,
    });
    const asEmp = t.withIdentity({
      subject: `${f.empUserId}|${f.empSession}`,
    });

    // Before offboarding: employee can query ws1 members
    const beforeMembers = await asEmp.query(api.orgs.members, {
      workspaceId: f.ws1,
    });
    expect(beforeMembers.length).toBe(2);

    // Finalize exit closure
    const res = await asAdmin.mutation(api.offboarding.finalizeExitClosure, {
      workspaceId: f.ws1,
      clearanceId: f.clearanceId,
      fitForRehire: true,
      finalRemarks: "Clean exit",
    });
    expect(res.success).toBe(true);

    // After offboarding: employee loses ws1 tenant access (ordinary & admin)
    await expect(
      asEmp.query(api.orgs.members, { workspaceId: f.ws1 }),
    ).rejects.toThrow();

    // Unrelated workspace ws2 membership remains intact
    const ws2Members = await asEmp.query(api.orgs.members, {
      workspaceId: f.ws2,
    });
    expect(ws2Members.length).toBe(1);

    // Repeated offboarding is idempotent
    const repeatRes = await asAdmin.mutation(
      api.offboarding.finalizeExitClosure,
      {
        workspaceId: f.ws1,
        clearanceId: f.clearanceId,
        fitForRehire: true,
      },
    );
    expect(repeatRes.success).toBe(true);
    expect((repeatRes as any).alreadyFinalized).toBe(true);

    // Verify membership state and audit trail
    await t.run(async (ctx) => {
      const m1 = await ctx.db.get(f.empMemberWs1);
      expect(m1?.status).toBe("suspended");
      expect(m1?.role).toBe("member");

      const m2 = await ctx.db.get(f.empMemberWs2);
      expect(m2?.status).toBe("active");
      expect(m2?.role).toBe("admin");

      const audits = await ctx.db
        .query("auditLogs")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", f.ws1))
        .collect();
      const revokedAudit = audits.find(
        (a) => a.action === "offboarding.access_revoked",
      );
      expect(revokedAudit).toBeDefined();
      expect(revokedAudit?.meta?.targetUserId).toBe(f.empUserId);
      expect(revokedAudit?.meta?.newStatus).toBe("suspended");
    });
  });

  test("offboarding cannot revoke the last usable administrator of a workspace", async () => {
    const t = convexTest(schema, modules);
    const f = await seedOffboardingFixture(t);

    // Suspend adminId so empUserId is the only usable admin in ws1
    await t.run(async (ctx) => {
      const members = await ctx.db
        .query("members")
        .withIndex("by_user_workspace", (q) =>
          q.eq("userId", f.adminId).eq("workspaceId", f.ws1),
        )
        .unique();
      await ctx.db.patch(members!._id, { status: "suspended" });
    });

    // empUserId (who is an active admin) tries to offboard themselves -> must fail
    const asEmp = t.withIdentity({
      subject: `${f.empUserId}|${f.empSession}`,
    });
    await expect(
      asEmp.mutation(api.offboarding.finalizeExitClosure, {
        workspaceId: f.ws1,
        clearanceId: f.clearanceId,
        fitForRehire: true,
      }),
    ).rejects.toThrow(/last usable administrator/i);
  });
});
