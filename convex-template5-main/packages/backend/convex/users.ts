import { getAuthUserId, modifyAccountCredentials, retrieveAccount } from "@convex-dev/auth/server";
import { asyncMap } from "convex-helpers";
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { action, internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { audit } from "./auditLog";
import { bump } from "./counters";
import { assertAnotherUsableAdminExists } from "./orgs";
import { polar } from "./subscriptions";
import { username } from "./utils/validators";

export const getUser = query({
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }
    const user = await ctx.db.get(userId);
    if (!user) {
      return null;
    }
    const subscription = await polar.getCurrentSubscription(ctx, {
      userId: user._id,
    });
    return {
      ...user,
      name: user.username || user.name,
      subscription,
      avatarUrl: user.imageId
        ? await ctx.storage.getUrl(user.imageId)
        : undefined,
    };
  },
});

export const updateUsername = mutation({
  args: {
    username: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return;
    }
    const validatedUsername = username.safeParse(args.username);

    if (!validatedUsername.success) {
      throw new Error(validatedUsername.error.message);
    }
    await ctx.db.patch(userId, { username: validatedUsername.data });
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("User not found");
    }
    return await ctx.storage.generateUploadUrl();
  },
});

const ALLOWED_AVATAR_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

export const updateUserImage = mutation({
  args: {
    imageId: v.id("_storage"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("Not authenticated");
    }

    const storageMeta = await ctx.db.system.get(args.imageId);
    if (!storageMeta) {
      throw new ConvexError("Avatar storage object not found");
    }
    if (storageMeta.size > MAX_AVATAR_BYTES) {
      throw new ConvexError("Avatar file exceeds maximum allowed size");
    }

    // Prevent referencing another user's uploaded file or another user's avatar
    const fileRecord = await ctx.db
      .query("files")
      .filter((q) => q.eq(q.field("storageId"), args.imageId))
      .first();
    if (fileRecord && fileRecord.userId !== userId) {
      throw new ConvexError("Forbidden: Cannot use another user's file");
    }
    const effectiveContentType =
      storageMeta.contentType ?? fileRecord?.contentType;
    if (effectiveContentType && !ALLOWED_AVATAR_TYPES.has(effectiveContentType)) {
      throw new ConvexError("Invalid avatar file type");
    }

    const otherUserWithAvatar = await ctx.db
      .query("users")
      .filter((q) =>
        q.and(
          q.eq(q.field("imageId"), args.imageId),
          q.neq(q.field("_id"), userId),
        ),
      )
      .first();
    if (otherUserWithAvatar) {
      throw new ConvexError("Forbidden: Storage object belongs to another user");
    }

    await ctx.db.patch(userId, { imageId: args.imageId });
  },
});

export const removeUserImage = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return;
    }
    ctx.db.patch(userId, { imageId: undefined, image: undefined });
  },
});

export const deleteUserAccount = internalMutation({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) {
      return;
    }

    const now = Date.now();

    // A-06 / A-05: Prevent account deletion from leaving any workspace without a usable administrator
    const memberships = await ctx.db
      .query("members")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    for (const m of memberships) {
      if (
        m.status !== "suspended" &&
        (m.role === "admin" || m.role === "owner")
      ) {
        await assertAnotherUsableAdminExists(
          ctx,
          m.workspaceId,
          m._id,
          "Cannot delete account while serving as the last usable administrator of a workspace",
        );
      }
    }

    // 1. Revoke all active sessions and refresh tokens for this user
    const sessions = await ctx.db
      .query("authSessions")
      .withIndex("userId", (q) => q.eq("userId", args.userId))
      .collect();
    for (const s of sessions) {
      const refreshTokens = await ctx.db
        .query("authRefreshTokens")
        .withIndex("sessionId", (q) => q.eq("sessionId", s._id))
        .collect();
      for (const rt of refreshTokens) {
        await ctx.db.delete(rt._id);
      }
      await ctx.db.delete(s._id);
    }

    // 3. Remove all provider accounts (not only Google)
    const authAccounts = await ctx.db
      .query("authAccounts")
      .withIndex("userIdAndProvider", (q) => q.eq("userId", args.userId))
      .collect();
    for (const acc of authAccounts) {
      await ctx.db.delete(acc._id);
    }

    // 4. Clean up workspace memberships and record audit events (no raw tokens/secrets)
    for (const m of memberships) {
      await ctx.db.delete(m._id);
      await bump(ctx, m.workspaceId, "members", -1);
      await audit(ctx, m.workspaceId, args.userId, "user.account_deleted", {
        targetUserId: args.userId,
        memberId: m._id,
        sessionsRevoked: sessions.length,
        accountsRemoved: authAccounts.length,
        timestamp: now,
      });
    }

    // 5. Delete the user record
    await ctx.db.delete(args.userId);
  },
});

export const deleteCurrentUserAccount = action({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return;
    }
    const subscription = await polar.getCurrentSubscription(ctx as any, {
      userId,
    });
    if (!subscription) {
      console.error("No subscription found");
    } else {
      await polar.cancelSubscription(ctx as any, {
        revokeImmediately: true,
      });
    }
    await ctx.runMutation(internal.users.deleteUserAccount, {
      userId,
    });
  },
});

export const updateProfileInfo = mutation({
  args: {
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    timezone: v.optional(v.string()),
    biography: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthorized: Please sign in to update profile");
    }

    const currentUser = await ctx.db.get(userId);
    if (!currentUser) {
      throw new Error("User not found");
    }

    const updates: Record<string, string | number | undefined> = {};
    if (args.name !== undefined) {
      const trimmed = args.name.trim();
      if (!trimmed) {
        throw new Error("Name cannot be empty");
      }
      updates.name = trimmed;
      updates.username = trimmed;
    }
    if (args.email !== undefined) {
      const normalizedEmail = args.email.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(normalizedEmail)) {
        throw new Error("Invalid email address format");
      }
      const existingEmail = (currentUser.email ?? "").trim().toLowerCase();
      if (normalizedEmail !== existingEmail) {
        const collision = await ctx.db
          .query("users")
          .withIndex("email", (q) => q.eq("email", normalizedEmail))
          .first();
        if (collision && collision._id !== userId) {
          throw new Error("Email address is already in use");
        }
        updates.email = normalizedEmail;
        updates.emailVerificationTime = undefined;
      }
    }
    if (args.timezone !== undefined) {
      updates.timezone = args.timezone.trim();
    }
    if (args.biography !== undefined) {
      updates.biography = args.biography.trim();
    }

    await ctx.db.patch(userId, updates);
    return { success: true };
  },
});

export const getUserForPasswordChange = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.userId);
  },
});

export const recordPasswordChange = internalMutation({
  args: {
    userId: v.id("users"),
    ipAddress: v.optional(v.string()),
    email: v.optional(v.string()),
    userName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    await ctx.db.patch(args.userId, {
      lastPasswordChangedDate: now,
    });

    await ctx.db.insert("loginHistory", {
      userId: args.userId,
      userEmail: args.email || "unknown@domain.com",
      userName: args.userName,
      eventType: "password_changed",
      ipAddress: args.ipAddress || "127.0.0.1",
      timestamp: now,
    });
    return now;
  },
});

export const changeUserPassword = action({
  args: {
    currentPassword: v.string(),
    newPassword: v.string(),
    confirmPassword: v.string(),
    ipAddress: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<{ success: boolean }> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Unauthorized: Please sign in to change password");
    }

    if (args.newPassword !== args.confirmPassword) {
      throw new Error("New password and confirmation password do not match");
    }

    if (
      args.newPassword.length < 8 ||
      !/[a-z]/.test(args.newPassword) ||
      !/[A-Z]/.test(args.newPassword) ||
      !/\d/.test(args.newPassword)
    ) {
      throw new Error(
        "Password must be at least 8 characters and include upper, lower, and a number.",
      );
    }

    const user = await ctx.runQuery(internal.users.getUserForPasswordChange, {
      userId,
    });
    if (!user || !user.email) {
      throw new Error("Password account not found");
    }

    const accountId = user.email.trim().toLowerCase();

    try {
      await retrieveAccount(ctx, {
        provider: "password",
        account: { id: accountId, secret: args.currentPassword },
      });
    } catch {
      throw new Error("Current password is incorrect");
    }

    await modifyAccountCredentials(ctx, {
      provider: "password",
      account: { id: accountId, secret: args.newPassword },
    });

    await ctx.runMutation(internal.users.recordPasswordChange, {
      userId,
      ipAddress: args.ipAddress,
      email: accountId,
      userName: user.name || user.username,
    });

    return { success: true };
  },
});

export const recordLoginEvent = mutation({
  args: {
    workspaceId: v.optional(v.id("workspaces")),
    eventType: v.union(
      v.literal("login_success"),
      v.literal("login_failure"),
      v.literal("password_changed"),
    ),
    ipAddress: v.string(),
    userAgent: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return { success: false, reason: "Unauthenticated" };
    }
    const user = await ctx.db.get(userId);
    if (!user) return { success: false, reason: "User not found" };

    // Resolve and verify workspace membership without exposing other tenants
    let resolvedWorkspaceId = args.workspaceId;
    if (resolvedWorkspaceId) {
      const mem = await ctx.db
        .query("members")
        .withIndex("by_user_workspace", (q) =>
          q.eq("userId", userId).eq("workspaceId", resolvedWorkspaceId!),
        )
        .unique();
      if (!mem) resolvedWorkspaceId = undefined;
    }
    if (!resolvedWorkspaceId) {
      const firstMem = await ctx.db
        .query("members")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .first();
      resolvedWorkspaceId = firstMem?.workspaceId;
    }

    const now = Date.now();
    await ctx.db.insert("loginHistory", {
      workspaceId: resolvedWorkspaceId,
      userId,
      userEmail: user.email || "user@domain.com",
      userName: user.name || user.username,
      eventType: args.eventType,
      ipAddress: args.ipAddress,
      userAgent: args.userAgent,
      timestamp: now,
    });

    return { success: true };
  },
});

export const getLoginHistorySummary = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return {
        lastLoginDate: null,
        lastLoginFailureDate: null,
        passwordChangedDate: null,
      };
    }

    const user = await ctx.db.get(userId);

    const lastSuccess = await ctx.db
      .query("loginHistory")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("eventType"), "login_success"))
      .order("desc")
      .first();

    const lastFailure = await ctx.db
      .query("loginHistory")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("eventType"), "login_failure"))
      .order("desc")
      .first();

    const lastPwChange = await ctx.db
      .query("loginHistory")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("eventType"), "password_changed"))
      .order("desc")
      .first();

    return {
      lastLoginDate: lastSuccess ? lastSuccess.timestamp : null,
      lastLoginFailureDate: lastFailure ? lastFailure.timestamp : null,
      passwordChangedDate:
        lastPwChange?.timestamp || user?.lastPasswordChangedDate || null,
    };
  },
});

export const getLoginHistoryList = query({
  args: {
    searchTerm: v.optional(v.string()),
    sortOrder: v.optional(v.union(v.literal("asc"), v.literal("desc"))),
    startDate: v.optional(v.number()),
    endDate: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const records = await ctx.db
      .query("loginHistory")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    let filtered = records;

    if (args.startDate !== undefined) {
      filtered = filtered.filter((r) => r.timestamp >= args.startDate!);
    }
    if (args.endDate !== undefined) {
      filtered = filtered.filter((r) => r.timestamp <= args.endDate!);
    }

    if (args.searchTerm?.trim()) {
      const term = args.searchTerm.trim().toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.userEmail.toLowerCase().includes(term) ||
          r.userName?.toLowerCase().includes(term) ||
          r.employeeNo?.toLowerCase().includes(term) ||
          r.ipAddress.includes(term),
      );
    }

    filtered.sort((a, b) => {
      if (args.sortOrder === "asc") {
        return a.timestamp - b.timestamp;
      }
      return b.timestamp - a.timestamp;
    });

    return filtered.map((r) => ({
      _id: r._id,
      date: new Date(r.timestamp).toISOString(),
      timestamp: r.timestamp,
      ipAddress: r.ipAddress,
      eventType: r.eventType,
      userEmail: r.userEmail,
      userName: r.userName,
    }));
  },
});
