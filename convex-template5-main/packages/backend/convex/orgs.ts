import { requireActiveSession } from "./sessions";
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { paginationOptsValidator } from "convex/server";
import { internalMutation, mutation, query } from "./_generated/server";
import { audit } from "./auditLog";
import { bump } from "./counters";
import { requireDevSeed } from "./devGuard";
import { notify } from "./notifications";

export type Role = "admin" | "member";

async function membership(
  ctx: QueryCtx,
  userId: Id<"users">,
  workspaceId: Id<"workspaces">,
) {
  return ctx.db
    .query("members")
    .withIndex("by_user_workspace", (q) =>
      q.eq("userId", userId).eq("workspaceId", workspaceId),
    )
    .unique();
}

export async function requireRole(
  ctx: QueryCtx,
  userId: Id<"users">,
  workspaceId: Id<"workspaces">,
  roles: (Role | "owner")[],
) {
  const m = await membership(ctx, userId, workspaceId);
  if (!m) throw new ConvexError("Forbidden");
  if (m.status === "suspended") {
    throw new ConvexError("Forbidden: Member is suspended in this workspace");
  }
  const user = (await ctx.db.get(userId)) as Record<string, unknown> | null;
  if (
    !user ||
    user.deletedAt ||
    user.status === "deleted" ||
    user.status === "disabled"
  ) {
    throw new ConvexError("Forbidden: Account is deleted or disabled");
  }
  const effectiveRole = m.role === "owner" ? "admin" : m.role;
  if (!roles.includes(effectiveRole as Role) && !roles.includes(m.role as any)) {
    throw new ConvexError("Forbidden");
  }
  return m;
}

export async function requireMember(
  ctx: QueryCtx,
  userId: Id<"users">,
  workspaceId: Id<"workspaces">,
) {
  return requireRole(ctx, userId, workspaceId, ["admin", "member"]);
}

/**
 * Resolves and authorizes a workspace from the authenticated user's actual
 * membership record rather than blindly trusting `workspaces.first()`.
 */
export async function resolveAuthorizedWorkspace(
  ctx: QueryCtx,
  userId: Id<"users">,
  requestedWorkspaceId?: Id<"workspaces">,
  roles: (Role | "owner")[] = ["admin"],
) {
  if (requestedWorkspaceId) {
    const member = await requireRole(ctx, userId, requestedWorkspaceId, roles);
    const workspace = await ctx.db.get(requestedWorkspaceId);
    if (!workspace) throw new ConvexError("Workspace not found");
    return { workspace, member };
  }

  const memberships = await ctx.db
    .query("members")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();

  const authorizedMembers = memberships.filter((m) => {
    if (m.status === "suspended") return false;
    const effectiveRole = m.role === "owner" ? "admin" : m.role;
    return roles.includes(effectiveRole as Role) || roles.includes(m.role as any);
  });

  if (authorizedMembers.length === 0) {
    throw new ConvexError("Forbidden");
  }
  if (authorizedMembers.length > 1) {
    throw new ConvexError(
      "Ambiguous workspace: explicit workspaceId is required",
    );
  }

  const authorizedMember = authorizedMembers[0]!;
  const workspace = await ctx.db.get(authorizedMember.workspaceId);
  if (!workspace) throw new ConvexError("Workspace not found");
  return { workspace, member: authorizedMember };
}

async function createWorkspaceImpl(
  ctx: MutationCtx,
  userId: Id<"users">,
  name: string,
) {
  const now = Date.now();
  const workspaceId = await ctx.db.insert("workspaces", {
    name,
    ownerId: userId,
    createdAt: now,
  });
  await ctx.db.insert("members", {
    workspaceId,
    userId,
    role: "admin",
    createdAt: now,
  });
  await audit(ctx, workspaceId, userId, "workspace.create", { name });
  await bump(ctx, workspaceId, "members", 1);
  return workspaceId;
}

export const createWorkspace = mutation({
  args: { name: v.string() },
  handler: async (ctx, { name }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    return createWorkspaceImpl(ctx, userId, name);
  },
});

export const createWorkspaceForUser = internalMutation({
  args: { userId: v.id("users"), name: v.string() },
  handler: async (ctx, { userId, name }) => {
    requireDevSeed();
    return createWorkspaceImpl(ctx, userId, name);
  },
});

export const ensureWorkspace = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const existing = await ctx.db
      .query("members")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    if (existing) return existing.workspaceId;
    return createWorkspaceImpl(ctx, userId, "Personal");
  },
});

export const myWorkspaces = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const mems = await ctx.db
      .query("members")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const out = [];
    for (const m of mems) {
      const ws = await ctx.db.get(m.workspaceId);
      if (ws) {
        out.push({
          ...ws,
          role: m.role,
          status: m.status ?? "active",
        });
      }
    }
    return out;
  },
});

/**
 * Resolves the authenticated user's active workspace and membership role.
 * Used for deterministic post-login routing and active session verification.
 */
export const resolveActiveWorkspace = query({
  args: {
    preferredWorkspaceId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const mems = await ctx.db
      .query("members")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    if (mems.length === 0) {
      return {
        hasWorkspace: false,
        activeWorkspace: null,
        role: null,
        status: null,
        isAuthorizedAdmin: false,
        defaultRedirect: "/",
      };
    }

    // Attempt to match preferred/cookie workspace ID
    const chosenMem =
      (args.preferredWorkspaceId
        ? mems.find((m) => m.workspaceId === args.preferredWorkspaceId)
        : null) ?? mems[0];

    if (!chosenMem) {
      return {
        hasWorkspace: false,
        activeWorkspace: null,
        role: null,
        status: null,
        isAuthorizedAdmin: false,
        defaultRedirect: "/",
      };
    }

    const ws = await ctx.db.get(chosenMem.workspaceId);
    if (!ws) {
      return {
        hasWorkspace: false,
        activeWorkspace: null,
        role: null,
        status: null,
        isAuthorizedAdmin: false,
        defaultRedirect: "/",
      };
    }

    const status = chosenMem.status ?? "active";
    const role = chosenMem.role;
    const isAuthorizedAdmin =
      status === "active" && (role === "admin" || role === "owner");

    return {
      hasWorkspace: true,
      activeWorkspace: {
        _id: ws._id,
        name: ws.name,
      },
      role,
      status,
      isAuthorizedAdmin,
      defaultRedirect: isAuthorizedAdmin ? "/admin" : "/",
    };
  },
});

export const members = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, { workspaceId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireMember(ctx, userId, workspaceId);
    const mems = await ctx.db
      .query("members")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .take(200);
    const out = [];
    for (const m of mems) {
      const u = await ctx.db.get(m.userId);
      out.push({
        _id: m._id,
        role: m.role,
        email: u?.email,
        name: u?.name ?? u?.username,
      });
    }
    return out;
  },
});

/**
 * Enterprise cursor-based paginated query for workspace members.
 * Supports workspaces with thousands of members without truncation or omission.
 */
export const membersPaged = query({
  args: {
    workspaceId: v.id("workspaces"),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, { workspaceId, paginationOpts }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return { page: [], isDone: true, continueCursor: "" };
    }
    await requireMember(ctx, userId, workspaceId);

    const paginated = await ctx.db
      .query("members")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .order("desc")
      .paginate(paginationOpts);

    const pageWithUsers = await Promise.all(
      paginated.page.map(async (m) => {
        const u = await ctx.db.get(m.userId);
        return {
          _id: m._id,
          userId: m.userId,
          role: m.role,
          status: m.status ?? "active",
          email: u?.email,
          name: u?.name ?? u?.username,
          createdAt: m.createdAt,
        };
      }),
    );

    return {
      ...paginated,
      page: pageWithUsers,
    };
  },
});

// --- Invites ---

export const invite = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    email: v.string(),
    role: v.string(),
  },
  handler: async (ctx, { workspaceId, email, role }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    await requireRole(ctx, userId, workspaceId, ["admin"]);
    if (!["admin", "member"].includes(role)) {
      throw new ConvexError("Invalid role. Role must be admin or member.");
    }
    const id = await ctx.db.insert("invites", {
      workspaceId,
      email: email.toLowerCase(),
      role,
      invitedBy: userId,
      accepted: false,
      createdAt: Date.now(),
    });
    await audit(ctx, workspaceId, userId, "member.invite", {
      email: email.toLowerCase(),
      role,
    });
    const invitee = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", email.toLowerCase()))
      .unique();
    if (invitee) {
      await notify(
        ctx,
        invitee._id,
        "invite",
        "Workspace invitation",
        `You were invited as ${role}`,
      );
    }
    return id;
  },
});

export const inviteForUser = internalMutation({
  args: {
    workspaceId: v.id("workspaces"),
    invitedBy: v.id("users"),
    email: v.string(),
    role: v.string(),
  },
  handler: async (ctx, a) => {
    requireDevSeed();
    return ctx.db.insert("invites", {
      workspaceId: a.workspaceId,
      email: a.email.toLowerCase(),
      role: a.role,
      invitedBy: a.invitedBy,
      accepted: false,
      createdAt: Date.now(),
    });
  },
});

/** Pending invites for a workspace (admin view). */
export const pendingInvites = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, { workspaceId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    await requireRole(ctx, userId, workspaceId, ["admin"]);
    return ctx.db
      .query("invites")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .filter((q) => q.eq(q.field("accepted"), false))
      .take(100);
  },
});

/** Paginated pending invites for high-volume enterprise organizations. */
export const pendingInvitesPaged = query({
  args: {
    workspaceId: v.id("workspaces"),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, { workspaceId, paginationOpts }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return { page: [], isDone: true, continueCursor: "" };
    }
    await requireRole(ctx, userId, workspaceId, ["admin"]);
    return ctx.db
      .query("invites")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .filter((q) => q.eq(q.field("accepted"), false))
      .order("desc")
      .paginate(paginationOpts);
  },
});

/** Pending invites addressed to the signed-in user's email. */
export const myInvites = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const u = await ctx.db.get(userId);
    if (!u?.email) return [];
    const invs = await ctx.db
      .query("invites")
      .withIndex("by_email", (q) =>
        q.eq("email", (u.email as string).toLowerCase()),
      )
      .filter((q) => q.eq(q.field("accepted"), false))
      .take(50);
    const out = [];
    for (const inv of invs) {
      const ws = await ctx.db.get(inv.workspaceId);
      out.push({
        _id: inv._id,
        role: inv.role,
        workspaceId: inv.workspaceId,
        workspaceName: ws?.name,
      });
    }
    return out;
  },
});

async function acceptInviteImpl(
  ctx: MutationCtx,
  userId: Id<"users">,
  inviteId: Id<"invites">,
) {
  const inv = await ctx.db.get(inviteId);
  if (!inv || inv.accepted) throw new Error("Invite not found");
  const existing = await membership(ctx, userId, inv.workspaceId);
  if (!existing) {
    await ctx.db.insert("members", {
      workspaceId: inv.workspaceId,
      userId,
      role: inv.role,
      createdAt: Date.now(),
    });
    await bump(ctx, inv.workspaceId, "members", 1);
  }
  await ctx.db.patch(inviteId, { accepted: true });
  await audit(ctx, inv.workspaceId, userId, "member.join", { role: inv.role });
  return inv.workspaceId;
}

export const acceptInvite = mutation({
  args: { inviteId: v.id("invites") },
  handler: async (ctx, { inviteId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    const inv = await ctx.db.get(inviteId);
    const u = await ctx.db.get(userId);
    if (!inv || inv.accepted) throw new ConvexError("Invite not found");
    if ((inv as any).expiresAt && (inv as any).expiresAt < Date.now()) {
      throw new ConvexError("Invite has expired");
    }
    if (!u?.email || !u?.emailVerificationTime) {
      throw new ConvexError(
        "Verified email identity is required to accept an invitation",
      );
    }
    if (!inv.email) {
      throw new ConvexError("Invitation recipient email is missing");
    }
    if (inv.email.trim().toLowerCase() !== u.email.trim().toLowerCase()) {
      throw new ConvexError("Invite not for you");
    }
    return acceptInviteImpl(ctx, userId, inviteId);
  },
});

export const acceptInviteForUser = internalMutation({
  args: { inviteId: v.id("invites"), userId: v.id("users") },
  handler: async (ctx, { inviteId, userId }) => {
    requireDevSeed();
    return acceptInviteImpl(ctx, userId, inviteId);
  },
});

export async function assertAnotherUsableAdminExists(
  ctx: { db: any },
  workspaceId: Id<"workspaces">,
  excludingMemberId: Id<"members">,
  actionErrorMessage: string,
) {
  const candidates = await ctx.db
    .query("members")
    .withIndex("by_workspace", (q: any) => q.eq("workspaceId", workspaceId))
    .filter((q: any) =>
      q.and(
        q.or(
          q.eq(q.field("role"), "admin"),
          q.eq(q.field("role"), "owner"),
        ),
        q.neq(q.field("_id"), excludingMemberId),
        q.neq(q.field("status"), "suspended"),
      ),
    )
    .collect();

  for (const candidate of candidates) {
    const user = await ctx.db.get(candidate.userId);
    if (!user) continue;
    if (
      user.deletedAt ||
      user.status === "deleted" ||
      user.status === "disabled" ||
      user.status === "inactive"
    ) {
      continue;
    }
    return;
  }

  throw new ConvexError(actionErrorMessage);
}

export const removeMember = mutation({
  args: { workspaceId: v.id("workspaces"), memberId: v.id("members") },
  handler: async (ctx, { workspaceId, memberId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, workspaceId, ["admin"]);
    const m = await ctx.db.get(memberId);
    if (!m || m.workspaceId !== workspaceId) throw new ConvexError("Not found");
    if (m.role === "admin" || m.role === "owner") {
      await assertAnotherUsableAdminExists(
        ctx,
        workspaceId,
        memberId,
        "Cannot remove the last administrator of the workspace",
      );
    }
    await ctx.db.delete(memberId);
    await bump(ctx, workspaceId, "members", -1);
    await audit(ctx, workspaceId, userId, "member.remove", {
      member: m.userId,
    });
  },
});

export const changeRole = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    memberId: v.id("members"),
    role: v.string(),
  },
  handler: async (ctx, { workspaceId, memberId, role }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, workspaceId, ["admin"]);
    if (!["admin", "member"].includes(role))
      throw new ConvexError("Invalid role");
    const m = await ctx.db.get(memberId);
    if (!m || m.workspaceId !== workspaceId) throw new ConvexError("Not found");
    if ((m.role === "admin" || m.role === "owner") && role !== "admin") {
      await assertAnotherUsableAdminExists(
        ctx,
        workspaceId,
        memberId,
        "Cannot demote the last administrator of the workspace",
      );
    }
    await ctx.db.patch(memberId, { role });
    await audit(ctx, workspaceId, userId, "member.role", {
      member: m.userId,
      role,
    });
  },
});

/**
 * Migration helper: Safely and auditably migrate any existing legacy "owner" member/invite records to "admin".
 */
export const migrateOwnerRolesToAdmin = mutation({
  args: { workspaceId: v.optional(v.id("workspaces")) },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");

    const { workspace } = await resolveAuthorizedWorkspace(
      ctx,
      userId,
      args.workspaceId,
      ["admin"],
    );
    const allMembers = await ctx.db
      .query("members")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspace._id))
      .collect();

    const ownerMembers = allMembers.filter((m) => m.role === "owner");
    for (const m of ownerMembers) {
      await ctx.db.patch(m._id, { role: "admin" });
      await audit(ctx, m.workspaceId, userId, "member.role_migration", {
        memberId: m._id,
        userId: m.userId,
        oldRole: "owner",
        newRole: "admin",
      });
    }

    const allInvites = await ctx.db
      .query("invites")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspace._id))
      .collect();
    const ownerInvites = allInvites.filter((i) => i.role === "owner");
    for (const i of ownerInvites) {
      await ctx.db.patch(i._id, { role: "admin" });
    }

    return {
      migratedMembersCount: ownerMembers.length,
      migratedInvitesCount: ownerInvites.length,
    };
  },
});


/**
 * Configures whether a single-admin workspace is permitted to self-approve
 * maker-checker workflows (payroll runs & salary revisions).
 * Multi-admin workspaces NEVER bypass maker-checker regardless of this setting.
 */
export const setSingleAdminSelfApprovalPolicy = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    enabled: v.boolean(),
  },
  handler: async (ctx, { workspaceId, enabled }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Not authenticated");
    await requireActiveSession(ctx);
    await requireRole(ctx, userId, workspaceId, ["admin"]);

    await ctx.db.patch(workspaceId, {
      allowSingleAdminSelfApproval: enabled,
    });

    await audit(ctx, workspaceId, userId, "workspace.single_admin_self_approval_policy", {
      enabled,
    });

    return { success: true, enabled };
  },
});
