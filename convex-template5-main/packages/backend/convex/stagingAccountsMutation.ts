/**
 * Staging-only mutation for account provisioning (DEV_SEED=1 required).
 *
 * Runs in Convex V8 runtime.
 * Provisions ONLY admin@indiapaypayroll.com and user@indiapaypayroll.com in "IndiaPay Staging Workspace".
 */

import { ConvexError, v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { requireDevSeed } from "./devGuard";
import type { Id } from "./_generated/dataModel";

const STAGING_ADMIN_EMAIL = "admin@indiapaypayroll.com";
const STAGING_USER_EMAIL = "user@indiapaypayroll.com";
const STAGING_WORKSPACE_NAME = "IndiaPay Staging Workspace";
const PROVIDER = "password";

export const provisionStagingAccountsMutation = internalMutation({
  args: {
    adminHash: v.string(),
    userHash: v.string(),
  },
  handler: async (
    ctx,
    { adminHash, userHash }
  ): Promise<{
    adminCreated: boolean;
    userCreated: boolean;
    workspaceId: string;
    workspaceName: string;
    message: string;
  }> => {
    requireDevSeed();

    const now = Date.now();

    // ── 1. Upsert admin user + authAccount ──────────────────────────────
    let adminUserId: Id<"users">;
    let adminCreated = false;
    const existingAdmin = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", STAGING_ADMIN_EMAIL))
      .unique();

    if (existingAdmin) {
      adminUserId = existingAdmin._id;
      const patchObj: { emailVerificationTime?: number; username?: string; name?: string } = {};
      if (!existingAdmin.emailVerificationTime) {
        patchObj.emailVerificationTime = now;
      }
      if (!existingAdmin.username) {
        patchObj.username = "admin";
      }
      if (!existingAdmin.name) {
        patchObj.name = "Staging Admin";
      }
      if (Object.keys(patchObj).length > 0) {
        await ctx.db.patch(adminUserId, patchObj);
      }
    } else {
      adminUserId = await ctx.db.insert("users", {
        email: STAGING_ADMIN_EMAIL,
        name: "Staging Admin",
        username: "admin",
        emailVerificationTime: now,
      });
      adminCreated = true;
    }

    const existingAdminAccount = await ctx.db
      .query("authAccounts")
      .withIndex("providerAndAccountId", (q) =>
        q.eq("provider", PROVIDER).eq("providerAccountId", STAGING_ADMIN_EMAIL)
      )
      .unique();
    if (!existingAdminAccount) {
      await ctx.db.insert("authAccounts", {
        userId: adminUserId,
        provider: PROVIDER,
        providerAccountId: STAGING_ADMIN_EMAIL,
        secret: adminHash,
        emailVerified: STAGING_ADMIN_EMAIL,
      });
    } else {
      await ctx.db.patch(existingAdminAccount._id, {
        userId: adminUserId,
        secret: adminHash,
        emailVerified: STAGING_ADMIN_EMAIL,
      });
    }

    // ── 2. Upsert member user + authAccount ─────────────────────────────
    let userUserId: Id<"users">;
    let userCreated = false;
    const existingUser = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", STAGING_USER_EMAIL))
      .unique();

    if (existingUser) {
      userUserId = existingUser._id;
      const patchObj: { emailVerificationTime?: number; username?: string; name?: string } = {};
      if (!existingUser.emailVerificationTime) {
        patchObj.emailVerificationTime = now;
      }
      if (!existingUser.username) {
        patchObj.username = "user";
      }
      if (!existingUser.name) {
        patchObj.name = "Staging User";
      }
      if (Object.keys(patchObj).length > 0) {
        await ctx.db.patch(userUserId, patchObj);
      }
    } else {
      userUserId = await ctx.db.insert("users", {
        email: STAGING_USER_EMAIL,
        name: "Staging User",
        username: "user",
        emailVerificationTime: now,
      });
      userCreated = true;
    }

    const existingUserAccount = await ctx.db
      .query("authAccounts")
      .withIndex("providerAndAccountId", (q) =>
        q.eq("provider", PROVIDER).eq("providerAccountId", STAGING_USER_EMAIL)
      )
      .unique();
    if (!existingUserAccount) {
      await ctx.db.insert("authAccounts", {
        userId: userUserId,
        provider: PROVIDER,
        providerAccountId: STAGING_USER_EMAIL,
        secret: userHash,
        emailVerified: STAGING_USER_EMAIL,
      });
    } else {
      await ctx.db.patch(existingUserAccount._id, {
        userId: userUserId,
        secret: userHash,
        emailVerified: STAGING_USER_EMAIL,
      });
    }

    // ── 3. Upsert "IndiaPay Staging Workspace" ──────────────────────────
    let workspaceId: Id<"workspaces">;
    const existingWs = await ctx.db
      .query("workspaces")
      .filter((q) => q.eq(q.field("name"), STAGING_WORKSPACE_NAME))
      .first();

    if (existingWs) {
      workspaceId = existingWs._id;
    } else {
      workspaceId = await ctx.db.insert("workspaces", {
        name: STAGING_WORKSPACE_NAME,
        ownerId: adminUserId,
        createdAt: now,
      });
    }

    // ── 4. Set admin membership ─────────────────────────────────────────
    const existingAdminMembership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", adminUserId).eq("workspaceId", workspaceId)
      )
      .unique();

    if (!existingAdminMembership) {
      await ctx.db.insert("members", {
        workspaceId,
        userId: adminUserId,
        role: "admin",
        createdAt: now,
      });
    } else if (existingAdminMembership.role !== "admin") {
      await ctx.db.patch(existingAdminMembership._id, { role: "admin" });
    }

    // ── 5. Set member membership ────────────────────────────────────────
    const existingUserMembership = await ctx.db
      .query("members")
      .withIndex("by_user_workspace", (q) =>
        q.eq("userId", userUserId).eq("workspaceId", workspaceId)
      )
      .unique();

    if (!existingUserMembership) {
      await ctx.db.insert("members", {
        workspaceId,
        userId: userUserId,
        role: "member",
        createdAt: now,
      });
    } else if (existingUserMembership.role !== "member") {
      await ctx.db.patch(existingUserMembership._id, { role: "member" });
    }

    return {
      adminCreated,
      userCreated,
      workspaceId,
      workspaceName: STAGING_WORKSPACE_NAME,
      message: `Successfully provisioned ${STAGING_ADMIN_EMAIL} (admin) and ${STAGING_USER_EMAIL} (member) in ${STAGING_WORKSPACE_NAME}`,
    };
  },
});

export const verifyStagingAccounts = internalQuery({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    const workspaces = await ctx.db.query("workspaces").collect();
    const members = await ctx.db.query("members").collect();

    const userList = users.map((u) => ({
      id: u._id,
      email: u.email,
      name: u.name,
      username: u.username,
    }));

    const memberList = members.map((m) => {
      const user = users.find((u) => u._id === m.userId);
      const ws = workspaces.find((w) => w._id === m.workspaceId);
      return {
        email: user?.email,
        role: m.role,
        workspaceName: ws?.name,
      };
    });

    return {
      totalUsers: users.length,
      users: userList,
      totalWorkspaces: workspaces.length,
      workspaces: workspaces.map((w) => ({ id: w._id, name: w.name })),
      members: memberList,
    };
  },
});
