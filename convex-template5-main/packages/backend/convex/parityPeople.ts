// greytHR-parity people screens: admin edits of another workspace user's profile.
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { audit } from "./auditLog";
import { resolveAuthorizedWorkspace } from "./orgs";

async function adminOverMember(
  ctx: QueryCtx,
  workspaceId: Id<"workspaces">,
  targetId: Id<"users">,
) {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new ConvexError("Unauthorized");
  await resolveAuthorizedWorkspace(ctx, userId, workspaceId, ["admin"]);
  const member = await ctx.db
    .query("members")
    .withIndex("by_user_workspace", (q) =>
      q.eq("userId", targetId).eq("workspaceId", workspaceId),
    )
    .unique();
  if (!member) throw new ConvexError("User is not a member of this workspace");
  return userId;
}

export const getUserProfile = query({
  args: { workspaceId: v.id("workspaces"), userId: v.id("users") },
  handler: async (ctx, { workspaceId, userId }) => {
    await adminOverMember(ctx, workspaceId, userId);
    const u = await ctx.db.get(userId);
    return u
      ? { name: u.name ?? "", email: u.email ?? "", phone: u.phone ?? "", biography: u.biography ?? "" }
      : null;
  },
});

export const updateUserProfile = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    userId: v.id("users"),
    name: v.string(),
    phone: v.string(),
    biography: v.string(),
  },
  handler: async (ctx, { workspaceId, userId, name, phone, biography }) => {
    const actor = await adminOverMember(ctx, workspaceId, userId);
    const trimmed = name.trim();
    if (!trimmed) throw new ConvexError("Name cannot be empty");
    await ctx.db.patch(userId, {
      name: trimmed,
      phone: phone.trim() || undefined,
      biography: biography.trim(),
    });
    await audit(ctx, workspaceId, actor, "user.profile_update", { userId });
  },
});
