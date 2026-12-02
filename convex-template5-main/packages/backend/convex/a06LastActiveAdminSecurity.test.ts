import { convexTest } from "convex-test";
import { expect, test, describe } from "bun:test";
import schema from "./schema";
import { api } from "./_generated/api";

const modules: Record<string, () => Promise<any>> = {
  "./orgs.ts": () => import("./orgs"),
  "./userAdministration.ts": () => import("./userAdministration"),
  "./sessions.ts": () => import("./sessions"),
  "./auditLog.ts": () => import("./auditLog"),
  "./counters.ts": () => import("./counters"),
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./_generated/server.js": () => import("./_generated/server.js"),
};

async function seedAdminFixture(t: any) {
  return await t.run(async (ctx: any) => {
    const admin1 = await ctx.db.insert("users", {
      name: "Admin One",
      email: "admin1@test.com",
    });
    const admin2 = await ctx.db.insert("users", {
      name: "Admin Two",
      email: "admin2@test.com",
    });
    const wsId = await ctx.db.insert("workspaces", {
      name: "Admin Guard Corp",
      ownerId: admin1,
      createdAt: Date.now(),
    });

    const m1 = await ctx.db.insert("members", {
      workspaceId: wsId,
      userId: admin1,
      role: "admin",
      status: "active",
      createdAt: Date.now(),
    });
    const m2 = await ctx.db.insert("members", {
      workspaceId: wsId,
      userId: admin2,
      role: "admin",
      status: "active",
      createdAt: Date.now(),
    });

    const s1 = await ctx.db.insert("authSessions", {
      userId: admin1,
      expirationTime: Date.now() + 3600_000,
    });

    return { admin1, admin2, wsId, m1, m2, s1 };
  });
}

describe("A-06 Live Convex Last Active Administrator Invariant", () => {
  test("suspended or deleted second admin does not count as a valid replacement", async () => {
    const t = convexTest(schema, modules);
    const f = await seedAdminFixture(t);

    const asAdmin1 = t.withIdentity({ subject: `${f.admin1}|${f.s1}` });

    // Suspend admin2 -> succeeds because admin1 is active
    await asAdmin1.mutation(api.userAdministration.toggleUserStatus, {
      targetUserId: f.admin2,
      status: "suspended",
    });

    // Now admin1 is the ONLY usable admin (admin2 is suspended).
    // Attempting to remove, demote, or suspend admin1 must all be rejected.
    await expect(
      asAdmin1.mutation(api.orgs.removeMember, {
        workspaceId: f.wsId,
        memberId: f.m1,
      }),
    ).rejects.toThrow(/last (usable )?administrator/i);

    await expect(
      asAdmin1.mutation(api.orgs.changeRole, {
        workspaceId: f.wsId,
        memberId: f.m1,
        role: "member",
      }),
    ).rejects.toThrow(/last (usable )?administrator/i);

    await expect(
      asAdmin1.mutation(api.userAdministration.updateUserRole, {
        targetUserId: f.admin1,
        role: "member",
      }),
    ).rejects.toThrow(/last (usable )?administrator/i);

    await expect(
      asAdmin1.mutation(api.userAdministration.toggleUserStatus, {
        targetUserId: f.admin1,
        status: "suspended",
      }),
    ).rejects.toThrow(/last active administrator/i);

    // Also test deleted user as second admin: reactivate m2, delete admin2 user
    await t.run(async (ctx) => {
      await ctx.db.patch(f.m2, { status: "active" });
      await ctx.db.delete(f.admin2);
    });

    await expect(
      asAdmin1.mutation(api.orgs.removeMember, {
        workspaceId: f.wsId,
        memberId: f.m1,
      }),
    ).rejects.toThrow(/last (usable )?administrator/i);
  });

  test("Promise.all concurrent demotion/removal of both admins leaves at least one usable admin", async () => {
    const t = convexTest(schema, modules);
    const f = await seedAdminFixture(t);

    const asAdmin1 = t.withIdentity({ subject: `${f.admin1}|${f.s1}` });

    const results = await Promise.allSettled([
      asAdmin1.mutation(api.orgs.changeRole, {
        workspaceId: f.wsId,
        memberId: f.m1,
        role: "member",
      }),
      asAdmin1.mutation(api.orgs.removeMember, {
        workspaceId: f.wsId,
        memberId: f.m2,
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled.length).toBe(1);
    expect(rejected.length).toBe(1);

    await t.run(async (ctx) => {
      const members = await ctx.db
        .query("members")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", f.wsId))
        .collect();
      const usableAdmins = members.filter(
        (m) =>
          (m.role === "admin" || m.role === "owner") &&
          m.status !== "suspended",
      );
      expect(usableAdmins.length).toBeGreaterThanOrEqual(1);
    });
  });
});
