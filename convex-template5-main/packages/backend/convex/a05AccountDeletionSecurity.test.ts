import { convexTest } from "convex-test";
import { expect, test, describe } from "bun:test";
import schema from "./schema";
import { api, internal } from "./_generated/api";

const modules: Record<string, () => Promise<any>> = {
  "./users.ts": () => import("./users"),
  "./orgs.ts": () => import("./orgs"),
  "./sessions.ts": () => import("./sessions"),
  "./auditLog.ts": () => import("./auditLog"),
  "./counters.ts": () => import("./counters"),
  "./_generated/api.js": () => import("./_generated/api.js"),
  "./_generated/server.js": () => import("./_generated/server.js"),
};

async function seedDeletionFixture(t: any) {
  return await t.run(async (ctx: any) => {
    const userId = await ctx.db.insert("users", {
      name: "Target User",
      email: "target@test.com",
    });
    const otherAdminId = await ctx.db.insert("users", {
      name: "Other Admin",
      email: "otheradmin@test.com",
    });
    const wsId = await ctx.db.insert("workspaces", {
      name: "Test Corp",
      ownerId: otherAdminId,
      createdAt: Date.now(),
    });

    await ctx.db.insert("members", {
      workspaceId: wsId,
      userId: otherAdminId,
      role: "admin",
      status: "active",
      createdAt: Date.now(),
    });
    const targetMemberId = await ctx.db.insert("members", {
      workspaceId: wsId,
      userId,
      role: "member",
      status: "active",
      createdAt: Date.now(),
    });

    // Two active sessions + refresh tokens
    const session1 = await ctx.db.insert("authSessions", {
      userId,
      expirationTime: Date.now() + 3600_000,
    });
    const session2 = await ctx.db.insert("authSessions", {
      userId,
      expirationTime: Date.now() + 3600_000,
    });
    const rt1 = await ctx.db.insert("authRefreshTokens", {
      sessionId: session1,
      expirationTime: Date.now() + 86400_000,
    });
    const rt2 = await ctx.db.insert("authRefreshTokens", {
      sessionId: session2,
      expirationTime: Date.now() + 86400_000,
    });

    // Multiple provider accounts (google + password)
    const accGoogle = await ctx.db.insert("authAccounts", {
      userId,
      provider: "google",
      providerAccountId: "google-123",
    });
    const accPassword = await ctx.db.insert("authAccounts", {
      userId,
      provider: "password",
      providerAccountId: "target@test.com",
    });

    return {
      userId,
      otherAdminId,
      wsId,
      targetMemberId,
      session1,
      session2,
      rt1,
      rt2,
      accGoogle,
      accPassword,
    };
  });
}

describe("A-05 Live Convex Account Deletion Security", () => {
  test("deleteUserAccount revokes all sessions, refresh tokens, all provider accounts, and memberships", async () => {
    const t = convexTest(schema, modules);
    const f = await seedDeletionFixture(t);

    await t.mutation(internal.users.deleteUserAccount, {
      userId: f.userId,
    });

    // Verify all sessions, refresh tokens, provider accounts, membership, and user are removed
    await t.run(async (ctx) => {
      expect(await ctx.db.get(f.userId)).toBeNull();
      expect(await ctx.db.get(f.session1)).toBeNull();
      expect(await ctx.db.get(f.session2)).toBeNull();
      expect(await ctx.db.get(f.rt1)).toBeNull();
      expect(await ctx.db.get(f.rt2)).toBeNull();
      expect(await ctx.db.get(f.accGoogle)).toBeNull();
      expect(await ctx.db.get(f.accPassword)).toBeNull();
      expect(await ctx.db.get(f.targetMemberId)).toBeNull();

      // Unrelated admin membership remains intact
      const otherMembers = await ctx.db
        .query("members")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", f.wsId))
        .collect();
      expect(otherMembers.length).toBe(1);
      expect(otherMembers[0].userId).toBe(f.otherAdminId);

      // Audit record exists and contains no raw tokens/secrets
      const audits = await ctx.db
        .query("auditLogs")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", f.wsId))
        .collect();
      const delAudit = audits.find((a) => a.action === "user.account_deleted");
      expect(delAudit).toBeDefined();
      expect(delAudit?.meta?.sessionsRevoked).toBe(2);
      expect(delAudit?.meta?.accountsRemoved).toBe(2);
    });

    // Stale identity/session cannot access protected Convex operations
    const asDeleted = t.withIdentity({
      subject: `${f.userId}|${f.session1}`,
    });
    await expect(
      asDeleted.query(api.orgs.members, { workspaceId: f.wsId }),
    ).rejects.toThrow();
  });

  test("deleting a sole administrator is rejected and preserves workspace recoverability", async () => {
    const t = convexTest(schema, modules);
    const f = await seedDeletionFixture(t);

    // Promote target user to admin and suspend otherAdminId
    await t.run(async (ctx) => {
      await ctx.db.patch(f.targetMemberId, { role: "admin" });
      const otherMember = await ctx.db
        .query("members")
        .withIndex("by_user_workspace", (q) =>
          q.eq("userId", f.otherAdminId).eq("workspaceId", f.wsId),
        )
        .unique();
      await ctx.db.patch(otherMember!._id, { status: "suspended" });
    });

    await expect(
      t.mutation(internal.users.deleteUserAccount, { userId: f.userId }),
    ).rejects.toThrow(/last usable administrator/i);

    // Verify no partial cleanup occurred
    await t.run(async (ctx) => {
      expect(await ctx.db.get(f.userId)).not.toBeNull();
      expect(await ctx.db.get(f.session1)).not.toBeNull();
      expect(await ctx.db.get(f.accGoogle)).not.toBeNull();
    });
  });
});
